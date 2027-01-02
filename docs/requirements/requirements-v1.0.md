# タスク管理 Web アプリ 要件定義書

- バージョン: 1.0
- 改訂: CR-003
- 状態: 下書き（人間レビュー・承認前）
- レビュー日: 2026-12-29
- 変更分析: [Phase 1 変更分析](./change-analysis-phase1-v1.0.md)
- CR-001 変更分析: [タスク優先度](./change-analysis-cr-001.md)
- CR-002 変更分析: [添付ファイル制限](./change-analysis-cr-002.md)
- CR-003 変更分析: [SQS イベント処理の信頼性改善](./change-analysis-cr-003.md)
- 機能仕様: [機能仕様書 v1.0](../specifications/functional-specifications-v1.0.md)
- テスト設計: [TD-002](../test-design/v1.0-test-design.md)、[TD-003](../test-design/aws-emulator-f009-f010-test-design.md)、[TD-006](../test-design/cr-002-test-design.md)
- CR-003 テスト設計: [TD-007](../test-design/cr-003-test-design.md)
- F009/F010 実行結果: [TR-003](../operations/aws-emulator-f009-f010-test-results.md)
- アーキテクチャ: [アーキテクチャ v1.0](../architecture/architecture-v1.0.md)

## 改訂履歴

| 改訂 | 日付 | 変更内容 |
| --- | --- | --- |
| CR-001 | 2026-12-28 | `REQ-010` タスク優先度を追加。 |
| CR-002 | 2026-12-28 | `REQ-005` の新規添付サイズ上限と許可 Content-Type を変更。 |
| CR-003 | 2026-12-29 | `REQ-006` にSQS再試行、DLQ、eventIdによる冪等性、イベント状態を追加。 |
| CR-011 | 2027-01-02 | `REQ-003` にタスク一覧の作成日時 asc/desc 並び替えと既存レコード互換を追加。 |

## 要件

| ID | 要件 | 根拠 | 優先度 | 受入条件 | 出典 |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | 利用者は資格情報でログインし、ログアウトできる。認証失敗を成功として扱わない。 | タスクの個人データを保護する。 | 必須 | 有効な seed 利用者で認証でき、無効な資格情報は拒否される。ログアウト後は認証済み API を利用できない。 | Phase 1 作業依頼 |
| REQ-002 | 認証済み利用者は自分のタスクのみ一覧・登録・参照・編集・削除できる。 | 利用者間のデータ分離。 | 必須 | 他利用者のタスク ID を指定した操作で、そのタスクの内容が返却・変更されない。 | Phase 1 作業依頼 |
| REQ-003 | 利用者は自分のタスクを一覧表示し、タイトルと説明を部分一致検索し、優先度で単一選択の絞り込みができる。作成日時の昇順・降順を指定できる。 | タスク発見性。 | 必須 | 一覧・検索・絞り込み結果が認証利用者のタスクに限定される。検索は大文字・小文字を区別しない。検索と優先度は AND で併用できる。`sort=asc` は作成日時の昇順、`sort=desc` は降順、省略時は `desc`。無効値・複数指定は400で拒否する。createdAt 欠落または解析不能な既存レコードは epoch 0 とし、asc先頭・desc末尾とする。 | Phase 1 作業依頼、および CR-001、CR-011 |
| REQ-004 | タスクのタイトルは必須で1〜120文字、説明は任意で最大2,000文字とする。入力された優先度は `high` / `medium` / `low` のいずれかとする。 | 入力を検証し、一貫したデータを保持する。 | 必須 | 上限内の値は受理され、空タイトル・上限超過・無効な優先度は拒否される。UI と API の双方で検証する。 | Phase 1 作業依頼、および CR-001 |
| REQ-005 | 利用者は自分のタスクに複数のファイルを添付し、取得・削除できる。新規添付は各ファイル最大5 MiB、Content-Type は `image/png`、`image/jpeg`、`application/pdf`、`text/plain` に限定する。 | タスク関連資料を保持し、受理するサイズと形式を制限する。 | 必須 | 許可された Content-Type で5 MiB以下の新規添付は受理し、5 MiB超過と非許可 Content-Type は拒否する。添付・取得・削除は所有権で制限し、AWS 障害時は失敗を明示する。 | CR-002 |
| REQ-006 | タスク登録時に一意な `eventId` を含むイベントを SQS 互換キューへ送り、ワーカーが冪等に処理する。処理失敗は最大受信回数3回（初回+再試行2回）まで10秒間隔で再試行し、3回目失敗時はDLQへ移動する。 | 非同期イベント連携を検証し、一時障害・重複配信・継続障害を安全に扱う。 | 必須 | 成功イベントは `processed`、1・2回目の処理失敗は `retrying`、3回目の失敗は `dlq` としてAPIで確認できる。SQS redrive policy が `task-created-events-dlq` を指定し、保持期間は14日。重複 `eventId` は処理済み状態を重ねて追加せず、状態を後退させない。enqueue 自体の失敗は既存互換としてタスク作成 `201` と `eventStatus=failed`。 | Phase 1 作業依頼、および CR-003 |
| REQ-007 | 全アプリケーションサービスと利用する AWS エミュレーターは Docker Compose で起動でき、Node.js 等のホストインストールを要求しない。 | 再現可能な検証環境を提供する。 | 必須 | Compose で定義されたサービスが起動し、環境と初期化手順が文書化される。 | Phase 1 作業依頼 |
| REQ-008 | テスト用データを再現可能に初期化できる。 | 手動・自動テストの環境を分離する。 | 必須 | 文書化された seed 手段でテスト利用者とデータを作成でき、資格情報をソースコードやログへ出さない。 | Phase 1 作業依頼、および承認済み暫定案 |
| REQ-009 | 実装および仕様は React/TypeScript/Vite、Node.js 26/TypeScript、DynamoDB Local を用いる。PostgreSQL と LocalStack は使用しない。 | 作業依頼の技術制約。 | 必須 | 構成・Compose・文書で制約を満たす。 | Phase 1 作業依頼 |
| REQ-010 | タスクは `high` / `medium` / `low` の優先度を持つ。利用者は登録・編集時に選択でき、一覧で表示・単一優先度による絞り込みができる。 | タスクの重要度を表し、一覧から対象を絞り込む。 | 必須 | 登録時の省略値は `medium`。有効値は3値のみ。既存レコードの属性欠落は `medium` として読み取り・表示・絞り込みできる。テキスト検索と優先度絞り込みは AND 条件で併用でき、一覧順は変更しない。 | CR-001 |

## 制約と前提

| ID | 制約 / 前提 | 決定者 | 状態 |
| --- | --- | --- | --- |
| C-001 | Frontend は React + TypeScript + Vite。 | 依頼者 | 指定済み |
| C-002 | Backend は Node.js 26 + TypeScript、HTTP フレームワークは Express。 | 本変更の設計。Express は依頼で許可された候補。 | 下書き |
| C-003 | 永続データベースは AWS 公式 DynamoDB Local。PostgreSQL を使わない。 | 依頼者 | 指定済み |
| C-004 | AWS 公式エミュレーターで S3/SQS が使えない場合、MinIO、ElasticMQ 等の代替を選ばず、未決定事項として残す。 | 依頼者 | 指定済み |
| C-005 | タイトル上限120文字、説明上限2,000文字、複数添付、CR-002 による新規添付5 MiB/ファイルと4種類の Content-Type、環境変数で seed 資格情報を与える。 | 依頼者 | CR-002 反映 |
| C-006 | S3/SQS は AWS 公式 AWS Emulator を用いる。Compose 用 image は公式 Docker guide に従い build する。 | AWS サービス選択 | AWS Emulator の S3/SQS 実連携を検証済み（詳細は AWS 連携仕様と TR-003） |

## 未決定事項

| 質問 | 影響する要件 | 影響 |
| --- | --- | --- |
| AWS Emulator の package version をどの release に固定するか。現状は公式 Docker guide の `LTS/latest` を使用。 | REQ-007 | 将来の image rebuild で package version が更新される。現行検証版と commit は AWS 連携仕様/TR-003 に記録。 |
| タスク一覧のページング閾値を定義するか。 | REQ-003 | 大量データ時の一覧表示件数と検索性能に影響する。作成日時による並び順は CR-011 で解消済み。 |
