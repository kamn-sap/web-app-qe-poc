# AWS 連携仕様 v1.0

- Version: 1.0
- Status: Draft（DynamoDB Local 確定、S3/SQS エミュレーター未決定）
- 要件: REQ-005〜REQ-009
- 機能: FUNC-009、FUNC-010
- アーキテクチャ: [architecture-v1.0.md](./architecture-v1.0.md)
- DB 設計: [database-design-v1.0.md](./database-design-v1.0.md)
- API: [api-specification-v1.0.yaml](./api-specification-v1.0.yaml)
- Test design: [TD-002](../test-design/v1.0-test-design.md)

## サービスと論理リソース

| AWS 互換サービス | 実装/エミュレーター | 論理名 | 永続化 | 状態 |
| --- | --- | --- | --- | --- |
| DynamoDB | AWS 公式 DynamoDB Local | Table `TaskApp` | Compose volume `dynamodb-data` | 採用。AWS 開発者ガイドにダウンロード可能版・Docker イメージの記載あり。 |
| S3 | AWS 公式ローカルエミュレーター | Bucket `task-attachments` | 未定 | 公式サービス/エミュレーターの存在と Docker Compose 利用可否を確認できていない。バケット名は予定論理名のみ。 |
| SQS | AWS 公式ローカルエミュレーター | Queue `task-created-events` | 未定 | 公式サービス/エミュレーターの存在と Docker Compose 利用可否を確認できていない。キュー名は予定論理名のみ。 |

DynamoDB Local の公式資料: [AWS DynamoDB Local developer guide](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html)。同資料は DynamoDB のローカル実行を説明するが、本確認では AWS 公式の S3/SQS ローカルエミュレーターを特定できなかった。これは不存在の断定ではなく、未確認として扱う。

## 接続契約

- AWS SDK v3 を用いる。
- DynamoDB endpoint は Compose 内 `http://dynamodb-local:8000`。
- S3/SQS endpoint と AWS 互換実装は未定。設定されていない場合、該当操作は明示的な依存サービスエラーとし、成功応答を返さない。
- ローカル開発用 access key/secret はダミー値であり、本番 AWS 認証情報と共有しない。
- DynamoDB テーブル名は `TaskApp`。S3 bucket `task-attachments` と SQS queue `task-created-events` はサービスが決定されるまで作成・プロビジョニングしない。

## 処理フロー

### F009 添付

1. API はログイン利用者のタスク所有権と10 MiB上限を検証する。
2. S3 互換ストレージへの upload/download/delete を行い、DynamoDB にメタデータを保持する。
3. 未構成・障害は `503` で明示し、成功形の metadata/URL を返さない。
4. S3 emulator 決定後に、オブジェクトと DynamoDB metadata の補償順序・孤立 object 回収方針を確定する必要がある。

### F010 イベント

1. タスク登録時に `task-created-events` へ `taskId` と `ownerId` を含むイベントを送る。
2. Worker はキューからイベントを受信し、対象タスクの `eventStatus` を `processed` にしてメッセージを削除する。
3. API は `eventStatus` を返す。受信・処理の確認は固定 sleep でなく bounded polling とする。
4. SQS emulator 決定後に、再試行、DLQ、可視性 timeout、重複イベントの冪等性、送信とDB保存の部分失敗時の回復を確定する必要がある。

## エラー挙動

| エラー | 外部挙動 | ログ/状態 |
| --- | --- | --- |
| DynamoDB 未接続 | API は `503`、Worker はエラーを標準エラーへ出力し、再試行は bounded に制御する。 | 認証情報・ファイル内容は出力しない。 |
| S3 未設定/通信失敗 | 添付 API は `503`。成功レスポンスを返さない。 | 具体的な S3 emulator が未決定。 |
| SQS 未設定/送受信失敗 | タスク作成は継続し、`eventStatus=failed` を API 応答と一覧に示す。失敗ログを記録する。タスク保存/状態記録自体が失敗した場合は `503`。 | キュー側で受理後に応答が失われた場合の重複イベント/部分成功の保証は未決定。 |
| Worker 処理失敗 | イベントを成功扱いしない。再試行/DLQ は emulator 決定後に仕様化する。 | ログに `taskId` 等の識別子を含め、資格情報を含めない。 |

## 未決定事項

1. AWS 公式 S3 互換ローカルエミュレーターと、その bucket provisioning 手順。
2. AWS 公式 SQS 互換ローカルエミュレーターと、その queue provisioning 手順。
3. 上記がない場合の代替選定、または F009/F010 を保留するか。
4. S3/SQS 障害時の部分成功、補償、再試行、DLQ、重複イベントの受入基準。
