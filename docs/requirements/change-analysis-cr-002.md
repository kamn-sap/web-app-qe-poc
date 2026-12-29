# 変更分析

- 変更要求 ID: `CR-002`
- GitHub Issue: [#14](https://github.com/kamn-sap/web-app-qe-poc/issues/14)（終了済み。過去のトレーサビリティ記録）
- 依頼: 添付ファイルのサイズ上限を変更し、許可する Content-Type を制限する
- 依頼者: User
- 日付: 2026-12-28
- 状態: 下書き
- ベースライン: `v1.0.0` (`ac147a1406ea7d2a7501cb23d3bf56d143f35aab`)
- 要件: [requirements-v1.0.md](./requirements-v1.0.md)
- 機能仕様: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- AWS 連携: [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md)
- データベース: [database-design-v1.0.md](../architecture/database-design-v1.0.md)
- テスト設計: [TD-006](../test-design/cr-002-test-design.md)

## 背景と課題

現在の `REQ-005` は10 MiBまでのファイルを許可している。依頼者は、S3 に保存するタスク添付ファイルのアップロード上限を引き下げ、許可する media type を定めることを求めている。

## 変更内容

- 新規添付のアップロードサイズ上限を10 MiBから5 MiBに変更する。
- 新規アップロードでは Content-Type `image/png`、`image/jpeg`、`application/pdf`、`text/plain` を許可する。
- 要求されたアップロード検証に関わる箇所以外では、既存の添付ライフサイクルと S3 エラー時の動作を維持する。

## 受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| CR-002-AC-001 | 認証済み利用者がタスクを所有し、許可された4つの Content-Type のいずれかで5 MiB以下のファイルをアップロードする | 添付をアップロードする | API は `201` を返し、サイズと Content-Type を記録する。S3 に保存された内容をバイト単位で同じ内容としてダウンロードできる。 |
| CR-002-AC-002 | 認証済み利用者が許可された Content-Type でちょうど5 MiBのファイルをアップロードする | アップロードを送信する | アップロードが受け入れられる。 |
| CR-002-AC-003 | 認証済み利用者が5 MiB + 1 byte のファイルをアップロードする | アップロードを送信する | API は `400` を返し、添付メタデータも S3 object も追加しない。 |
| CR-002-AC-004 | 認証済み利用者が許可対象外の Content-Type のファイルをアップロードする | アップロードを送信する | API は `400` を返し、添付メタデータも S3 object も追加しない。 |
| CR-002-AC-005 | 既存の認証、タスク所有権、添付の download/delete、S3 利用不可時の動作を実行する | 各操作を確認する | 確立済みの動作を維持する。添付 fixture は許可された type を使う必要があるが、それ以外では既存 E2E `TC-018`〜`TC-032` と backend test が引き続き成功する。 |
| CR-002-AC-006 | CR-002 より前に作成された添付が存在する | 一覧表示、ダウンロード、削除を行う | この変更ではメタデータ/object を移行・書き換えない。既存添付への制限適用は未決定であり、この基準は今回の実装における非移行の動作を記録するもので、既存添付の最終方針ではない。 |

## トレーサビリティと影響

- 関連要件:
  - 変更する `REQ-005`: 新規アップロードのファイル上限と許可する Content-Type を変更する。
  - 変更しない `REQ-002`: 添付へのアクセスは認証済みタスク所有者に限定する。
  - 変更しない `REQ-001`、`REQ-003`〜`REQ-004`、`REQ-006`〜`REQ-010`: 認証、タスク/検索/優先度の動作、タスク入力検証、イベント処理、環境、seed、stack、タスク優先度は今回の変更対象外。
- 関連機能:
  - 変更する `FUNC-009`: 新規アップロードの事前条件と検証を更新する。添付の download/delete は変更しない。
  - 回帰確認のみの `FUNC-006`: タスク削除時に関連 S3 object とメタデータを従来どおり削除する。
  - 変更しない `FUNC-001`〜`FUNC-005`、`FUNC-007`〜`FUNC-008`、`FUNC-010`〜`FUNC-011`。
- 影響するインターフェースとデータ:
  - 変更する `POST /api/tasks/{taskId}/attachments`: 5 MiB超、または許可対象外 Content-Type を `400` で拒否する。
  - 変更しない `GET`/`DELETE /api/tasks/{taskId}/attachments/{attachmentId}/content`、タスク CRUD/list/search/priority API、SQS message 契約。
  - 添付応答 schema: 新規アップロードの上限を `5242880` bytes、許可する Content-Type を記載する。既存レコードを表現できるよう応答形式は変更しない。
  - 既存の DynamoDB 添付メタデータ形式と S3 object key/content の配置は変更しない。
- 品質観点:
  - `QV-002`: 許可値、境界値、不正値に対する正確な API 応答と永続化動作を確認する。
  - `QV-008`: 許可する Content-Type のメタデータと S3 upload/download の相互運用性を確認する。
  - `QV-012`: 不正な type とサイズを明確な UI/API error で拒否することを確認する。
  - `QV-022`: 拒否された upload が添付メタデータを変更せず、S3 object も作らないことを確認する。
  - `QV-029`: 要件/仕様/test/証跡のつながりを分析可能に保つ。
  - `QV-031`: 境界値と拒否結果を再現可能・観測可能にする。
- 影響する仕様:
  - [requirements-v1.0.md](./requirements-v1.0.md): `REQ-005` と変更履歴を更新。
  - [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md): `FUNC-009` と CR-002 の履歴を更新。
  - [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml): upload の説明、添付 schema の制約/履歴を更新。
  - [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md): S3 upload 検証フロー/履歴を更新。
  - [database-design-v1.0.md](../architecture/database-design-v1.0.md): 添付メタデータ形式は変更せず、既存レコードを書き換えないことを記録。
  - 全体アーキテクチャの責務は変更しない。既存のブラウザー → Backend → S3 の流れを維持する。
- 回帰確認領域:
  - E2E `TC-025` は直接影響を受ける。有効な upload fixture は許可 Content-Type を使用し、サイズ超過ケースは5 MiB + 1 byte を確認する。
  - 無関係な動作である E2E `TC-018`〜`TC-024`、`TC-026`、優先度 E2E `TC-032` は引き続き成功すること。
  - backend 添付ライフサイクル（`TC-013`/`TC-014`）、S3 障害（`TC-015`）、所有者認可（`TC-008`）は、有効な MIME fixture で引き続き成功すること。
- 検証領域: 許可される各 media type、ちょうど5 MiB、5 MiB + 1 byte の境界、不正 media type かつ S3/metadata 副作用なしを確認する backend API/integration test。Playwright の添付フロー、既存 backend/E2E suite 全体、CI。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| 5 MiB超または他の Content-Type の既存添付は download、削除、タスク削除で grandfather 扱いにするか、それとも移行/拒否するか。 | データ移行が必要になり、既存の読み取り/削除動作が変わる可能性がある。今回の実装では既存レコードと操作を変更しない。これは暫定的な互換性境界であり、完全な方針ではない。 | ❓ 未決定; 依頼者/レビュアー |
| 検証は multipart part に申告された Content-Type に限定するか、backend で file signature/content も調べるか。 | signature 検査は受け入れ/拒否するファイル、処理コスト、セキュリティ上の主張を変える。今回の test は申告された Content-Type のみ検証し、content-signature 検証を行ったとは主張しない。 | ❓ 未決定; 依頼者/レビュアー |
| media type の比較では大文字小文字の違いや `text/plain; charset=utf-8` のような parameter を許容するか。 | 検証時の正規化と upload client との互換性に影響する。初期 test set は4つの正式値をそのまま使用する。 | ❓ 未決定; 依頼者/レビュアー |
| upload 前にブラウザーで type/size を検証する必要があるか、それとも backend の拒否で十分か。 | client 側の動作にのみ影響し、いずれの場合も backend の検証が最終判断となる。 | 🔍 レビューが必要; UX 実装で対応する feedback を表示し、API 検証を正式な判定として維持する。 |
