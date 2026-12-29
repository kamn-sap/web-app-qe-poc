# AWS 連携仕様 v1.0

- バージョン: 1.0
- 改訂: CR-003
- 状態: 下書き（DynamoDB Local、AWS Emulator の S3/SQS、および CR-003 の redrive を検証済み）
- 要件: REQ-005〜REQ-009
- 機能: FUNC-009、FUNC-010
- アーキテクチャ: [architecture-v1.0.md](./architecture-v1.0.md)
- DB 設計: [database-design-v1.0.md](./database-design-v1.0.md)
- API: [api-specification-v1.0.yaml](./api-specification-v1.0.yaml)
- テスト設計: [TD-002](../test-design/v1.0-test-design.md)、[TD-003](../test-design/aws-emulator-f009-f010-test-design.md)
- CR-002 の分析・設計: [CR-002](../requirements/change-analysis-cr-002.md)、[TD-006](../test-design/cr-002-test-design.md)
- CR-003 の分析・設計: [CR-003](../requirements/change-analysis-cr-003.md)、[TD-007](../test-design/cr-003-test-design.md)

## 改訂履歴

| 改訂 | 日付 | 変更内容 |
| --- | --- | --- |
| CR-002 | 2026-12-28 | S3 新規添付の上限を5 MiBとし、multipart Content-Type を指定4種に制限。 |
| CR-003 | 2026-12-29 | SQS の retry を3回、visibility timeout を10秒とし、task-created-events-dlq へ redrive。eventId による冪等性と状態遷移を追加。 |

## サービスと論理リソース

| AWS 互換サービス | 実装/エミュレーター | 論理名 | 永続化 | 状態 |
| --- | --- | --- | --- | --- |
| DynamoDB | AWS 公式 DynamoDB Local | Table `TaskApp` | bind mount `.local/dynamodb/` | 採用。AWS 開発者ガイドにダウンロード可能版・Docker イメージの記載あり。 |
| S3 | AWS 公式 [AWS Emulator](https://github.com/aws/aws-emulator) の Compose service `aws-emulator` | Bucket `task-attachments` | Emulator プロセスのメモリ | 採用。起動後 `aws-emulator-init` が bucket の有無を確認し、必要に応じて作成する。 |
| SQS | AWS 公式 [AWS Emulator](https://github.com/aws/aws-emulator) の Compose service `aws-emulator` | Queue `task-created-events` | Emulator プロセスのメモリ | `VisibilityTimeout=10` 秒、`maxReceiveCount=3` の redrive policy。返却 URL は Compose volume `aws-emulator-state` に保存する。 |
| SQS | 同上 | DLQ `task-created-events-dlq` | Emulator プロセスのメモリ | `MessageRetentionPeriod=1209600` 秒（14日）。main queue の redrive 先。 |

AWS Emulator の[公式 README](https://github.com/aws/aws-emulator) と [User Guide](https://docs.aws.amazon.com/emulator/latest/userguide/what-is-service.html) では、AWS Emulator は AWS API のローカル emulator と説明されている。[Docker guide](https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html) に従い、AWS が公開する Amazon Linux package からイメージを build する（prebuilt image は公開されていない）。今回の検証 package は version `1.0.1405`、commit `b312b609ac38acca148809c90535b4408e5b9e99`（2026-12-27）。Dockerfile は公式 guide の `LTS/latest` を使用するため、将来の build で version を固定する方針は未決定。

AWS Emulator のリソースはメモリ上に保持され、プロセス停止で消える。Telemetry は既定で有効なため Compose では無効化する。[Fidelity guide](https://docs.aws.amazon.com/emulator/latest/userguide/fidelity.html) に記載のとおり、未実装 API は `501 NotImplemented` となり、AWS Emulator はセキュリティテストや本番環境での利用を目的としていない。

## 接続契約

- AWS SDK v3 を用いる。
- DynamoDB の endpoint は Compose 内 `http://dynamodb-local:8000`。
- S3/SQS の endpoint は Compose 内 `https://aws-emulator:9297`。既存の `S3_ENDPOINT` / `SQS_ENDPOINT` 注入と SDK 接続方式を使用する。S3 は path-style addressing を使う。
- Emulator は実行ごとに SigV4 credential と `ca.pem` を生成する。Compose wrapper は credential file から AWS SDK が使用する環境変数を設定し、`NODE_EXTRA_CA_CERTS` で CA を信頼する。公式証明書の SAN は `localhost`/loopback のため、Compose の `AWS_EMULATOR_TLS_SERVERNAME=localhost` によりホスト名を検証する。証明書・SigV4 検証は無効化しない。
- `aws-emulator-init` は S3 `HeadBucket` の後、bucket が存在しない場合だけ `CreateBucket` を実行する。SQS は先に `task-created-events-dlq` を `MessageRetentionPeriod=1209600` で作成し、その `QueueArn` を取得する。次に `task-created-events` を `VisibilityTimeout=10`、`RedrivePolicy={"deadLetterTargetArn":"<DLQ QueueArn>","maxReceiveCount":"3"}` で作成し、main queue URL を `aws-emulator-state` volume に保存する。Backend/Worker wrapper はその URL を `SQS_QUEUE_URL` として渡す。`docker compose up` は health check 完了後に初期化し、正常終了後に backend/worker を開始する。
- DynamoDB table 名は `TaskApp`。開発用 seed 認証情報と Emulator の一時 credential は本番 AWS 認証情報と共有しない。

## 処理フロー

### F009 添付

1. API はログイン利用者のタスク所有権、新規アップロードの5 MiB上限、multipart part で申告された Content-Type が `image/png`、`image/jpeg`、`application/pdf`、`text/plain` のいずれかであることを検証する。検証エラーは `400` とし、S3 への upload と DynamoDB metadata 登録を行わない。
2. 検証後に S3 互換ストレージへ upload し、DynamoDB にメタデータを保持する。download/delete では所有権を検証し、既存 object/metadata を扱う。
3. 未構成・障害は `503` で明示し、成功形の metadata/URL を返さない。
4. S3 object 操作と DynamoDB metadata 操作の間で部分失敗した場合の補償順序・孤立 object 回収方針は未決定。
5. ファイル内容のシグネチャ検証は行わない。Content-Type 偽装検証の範囲と、既存の5 MiB超/許可対象外 Content-Type の添付を今後どう扱うかは未決定。今回の変更では既存 object/metadata を変更せず、新規 upload の検証を既存 download/delete に遡及適用しない。

### F010 イベント

1. タスク登録時に一意な `eventId`、`taskId`、`ownerId` を持つ message body を `task-created-events` へ送る。
2. Worker は `ApproximateReceiveCount` system attribute を取得する。成功時は DynamoDB task item の `processedEventIds` に、条件付き更新で `eventId` を一度だけ追加し、`eventStatus=processed` にしてから message を削除する。
3. 1回目または2回目の処理失敗では `eventStatus=retrying` に更新して message を削除せず、10秒の visibility timeout 後に SQS から再配信させる。`maxReceiveCount=3` は初回配信を含む合計試行数であり、段階的 backoff は使わない。
4. 3回目の処理失敗では、先に `eventStatus=dlq` を更新し、message を削除せず失敗を返す。SQS redrive policy により message は `task-created-events-dlq` へ自動移動する。DLQ に consumer は設けない。
5. 同一 `eventId` の再配信では条件付き更新が処理済み ID を検知し、状態を変更せず message を削除する。`eventStatus=processed` / `dlq` は終端状態とする。`failed` は enqueue 自体の失敗だけに使用する。
6. API は `pending` / `retrying` / `processed` / `dlq` / `failed` を返す。非同期結果は期限付きポーリングで確認し、固定 sleep を成功条件にしない。
7. task 保存と enqueue の原子性、および送信受理後に応答が失われた場合の回復は未決定。3回目に DynamoDB の `dlq` 更新が失敗すると、SQS redrive 後も API status が `retrying` のまま残る可能性がある。補正 consumer は本変更では追加しない。

状態遷移:

```mermaid
stateDiagram-v2
    [*] --> pending: task保存・enqueue成功
    pending --> processed: 初回成功
    pending --> retrying: 1回目失敗
    retrying --> processed: retry中に成功（2・3回目）
    retrying --> retrying: 2回目失敗
    retrying --> dlq: 3回目失敗・redrive待ち
    pending --> failed: enqueue失敗
    processed --> processed: 重複eventIdを無変更でack
```

## エラー挙動

| エラー | 外部挙動 | ログ/状態 |
| --- | --- | --- |
| DynamoDB 未接続 | API は `503`、Worker はエラーを標準エラーへ出力し、再試行回数を上限付きで制御する。 | 認証情報・ファイル内容は出力しない。 |
| S3 未設定/通信失敗 | 添付 API は `503`。成功レスポンスを返さない。 | S3 SDK の失敗を依存サービスエラーへ変換する。停止中の実 emulator で smoke 検証済み。 |
| SQS 未設定/送受信失敗 | タスク作成は継続し、`eventStatus=failed` を API 応答と一覧に示す。失敗ログを記録する。タスク保存/状態記録自体が失敗した場合は `503`。 | キュー側で受理後に応答が失われた場合の重複イベント/部分成功の保証は未決定。 |
| Worker 処理失敗 | 初回・2回目は `retrying`、3回目は `dlq` を記録し、message を ack しない。SQS visibility timeout/redrive を使用する。 | taskId/eventId を識別に使い、資格情報・message body は出力しない。終端状態の更新自体が失敗するリスクは残る。 |

## 初期化・再起動

- `docker compose up --build -d` は emulator の health check を待ち、`aws-emulator-init` を一度実行して bucket、main queue、DLQ、redrive policy を準備する。
- AWS Emulator はリソース状態を永続化しない。停止・再作成すると object と queue message は失われる。再起動後の `docker compose up --build -d --force-recreate` は実行ごとの credential/CA を更新し、リソース初期化と backend/worker の credential 再読み込みを行う。
- Emulator の port `9297` は Compose network 内のみで公開し、host には port publish しない。Backend は既存の API port `3000` を公開する。

## 検証状態と未決定事項

- F009/F010 の S3/SQS 実連携は [TD-003](../test-design/aws-emulator-f009-f010-test-design.md) / [TR-003](../operations/aws-emulator-f009-f010-test-results.md) に記録する。正常系、Emulator 停止時の外部挙動、Compose 初期化を確認済み。
- CR-002 の新規添付サイズ・Content-Type 検証は [TD-006](../test-design/cr-002-test-design.md) / [TR-006](../operations/cr-002-test-results.md) に記録する。既存添付の将来方針とシグネチャ検証の要否は未決定。
- CR-003 の retry/DLQ/idempotency/state transition は [TD-007](../test-design/cr-003-test-design.md) / [TR-007](../operations/cr-003-test-results.md) に記録する。AWS Emulator が redrive policy をサポートすることを実際に確認し、未対応の場合は代替 emulator を使わず制約を報告する。
- 将来の再現性向上に向けた AWS Emulator package の正確なリリース固定方法。現状は公式 Docker guide の `LTS/latest` に準拠する。
- S3 と DynamoDB metadata の部分失敗時の補償・孤立 object の回収基準。
- SQS の送信受理後に応答が失われた場合の重複/部分成功保証。CR-003 のDLQ状態書き込み失敗時の補正/replay。
- Emulator は IAM policy の忠実度確認や security testing を提供しない。今回の検証結果を AWS の security/fidelity 全般の保証として扱わない。
