# 変更分析

- 変更要求 ID: `CR-001`
- GitHub Issue: [#13](https://github.com/kamn-sap/web-app-qe-poc/issues/13)（終了済み。過去のトレーサビリティ記録）
- 依頼: v1.0.0 ベースラインにタスク優先度（`high` / `medium` / `low`）を追加する
- 依頼者: User
- 日付: 2026-12-28
- 状態: 下書き
- ベースライン: `v1.0.0` (`56c2a3df733477dd34cdb53754140699dd178906`)
- 要件: [requirements-v1.0.md](./requirements-v1.0.md)
- 機能仕様: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- データベース: [database-design-v1.0.md](../architecture/database-design-v1.0.md)
- アーキテクチャ: [architecture-v1.0.md](../architecture/architecture-v1.0.md)
- テスト設計: [TD-005](../test-design/cr-001-test-design.md)

## 背景と課題

v1.0.0 のタスクモデルには優先度フィールドがない。利用者はタスクの相対的な重要度を示したり、優先度で一覧を絞り込んだりできない。CR-001 では、既存の DynamoDB item に優先度が含まれていない場合の互換性を保ちながら、優先度フィールドを追加する。

## 変更内容

- タスク優先度 `high`、`medium`、`low` を追加し、作成時の既定値を `medium` とする。
- タスク作成時と編集時に優先度を選択できるようにする。
- 優先度を保存していない既存レコードを含め、タスクの優先度を返却・表示する。
- 優先度でタスク一覧を絞り込めるようにする。
- データベース設計に既存データの移行・互換性方針を記録する。

## 受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| CR-001-AC-001 | 認証済み利用者が優先度を指定せずタスクを作成する | タスクを送信する | タスクは `medium` 優先度で保存・返却される。 |
| CR-001-AC-002 | 認証済み利用者が自身のタスクを作成または編集する | 有効な優先度（`high`、`medium`、`low`）を送信する | 選択した優先度が保存され、返却される。 |
| CR-001-AC-003 | 作成・編集 request に優先度 enum 外の値を含める | request を送信する | API は検証エラーとして拒否し、不正な値を適用しない。 |
| CR-001-AC-004 | 変更前に作成されたタスク item に優先度属性がない | タスクを取得、一覧表示、編集、または絞り込む | `medium` として扱い表示する。既存タスクが一覧から隠れたり読み込みに失敗したりしない。 |
| CR-001-AC-005 | 認証済み利用者が `all` または1つの優先度（`high`、`medium`、`low`）を選択する | 一覧を表示する | `all` または `priority` の省略時は所有する全タスクを返す。優先度指定時は該当する所有タスクだけを返す。既存の一覧順序は変わらない。 |
| CR-001-AC-006 | 未認証の request、または他の利用者のタスクを対象にする | 一覧・絞り込み・編集を試みる | 既存の認証と所有者スコープの動作を維持する。 |
| CR-001-AC-007 | テキスト検索と優先度フィルターの両方を選択する | タスク一覧を要求する | 両方の条件を AND で適用し、既存の `search` parameter は変更しない。 |
| CR-001-AC-008 | 優先度の一連の処理を変更する | 既存のタスク、検索、検証、所有者認可、イベント処理を実行する | 既存の動作を維持し、この変更で優先度順の並べ替えを導入しない。 |

## トレーサビリティと影響

- 関連要件:
  - `REQ-003`: タスク一覧/検索に優先度の絞り込みを追加する。
  - `REQ-004`: タスク作成/編集の検証に優先度 enum を追加する。
  - `REQ-010`（新規）: タスク優先度のライフサイクル、既定値、表示、絞り込み、既存データとの互換性。
- 関連機能:
  - `FUNC-003`: タスク一覧を表示し、任意の優先度フィルターを適用する。
  - `FUNC-004`: 既定または選択された優先度でタスクを作成する。
  - `FUNC-005`: 優先度を編集する。
  - `FUNC-007`: テキスト検索を維持し、優先度絞り込みを追加する。
  - `FUNC-008`: 優先度 enum を検証する。
  - `FUNC-011`（新規）: 優先度の選択、保存、表示、絞り込み、既存データの正規化。
- 品質観点: `QV-001`、`QV-002`、`QV-012`、`QV-021`、`QV-022`、`QV-029`、`QV-031`。
- 影響する仕様:
  - [requirements-v1.0.md](./requirements-v1.0.md): `REQ-010` と改訂履歴を追加。
  - [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md): `FUNC-011`、契約、改訂履歴を追加。
  - [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml): タスク入力/応答/patch schema と一覧フィルター parameter を更新。
  - [database-design-v1.0.md](../architecture/database-design-v1.0.md): priority 属性、許容値、既定値、既存データ方針を記録。
  - [architecture-v1.0.md](../architecture/architecture-v1.0.md): frontend/backend の責務とトレーサビリティを更新。
  - [TD-005](../test-design/cr-001-test-design.md) と [TR-005](../operations/cr-001-test-results.md)。
- AWS 連携: 変更なし。優先度はタスク領域の属性であり、S3 object、SQS payload、worker の処理意味論は変更しない。
- 回帰確認領域: `TC-018`〜`TC-026`、特に `TC-021`（作成/編集/削除）、`TC-022`（検索）、`TC-023`（検証）、`TC-024`（所有者認可）、`TC-026`（イベント表示/ポーリング）。backend task API と永続化の `TC-003`/`TC-005`、`TC-008` も確認する。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| 優先度フィルターは複数選択を許可するか、常に1つだけ選択するか。 | フィルター操作と query 契約が変わる。 | 依頼者と決定済み: 単一選択。`all` / `high` / `medium` / `low`。複数選択は対象外。 |
| 優先度を既定のタスク順序に反映するか。 | 一覧順序と利用者の期待に影響する可能性がある。 | 依頼者と決定済み: 既存順序を維持し、優先度による並べ替えは対象外。 |
| テキスト検索と優先度絞り込みを併用できるか。 | 条件の組み合わせと UI 状態の扱いに影響する。 | 依頼者と決定済み: 併用可能とし、AND で組み合わせる。 |
| 既存のテキスト検索 parameter を `q` に変更するか。 | 既存 client を壊し、`TC-022` を回帰させる可能性がある。 | 依頼者と決定済み: `search` を維持し、`q` や alias を追加しない。 |
| 既存データの移行方針 | テーブル一括書き換えには保守作業が必要で、既存レコードを変更する可能性がある。 | 決定済み: 一括移行しない。読み取り/応答/絞り込みでは属性欠落を `medium` と解釈する。作成時は既定値を保存し、明示的な優先度編集時は値を保存する。 |

## 検証領域

- Backend の検証/API test: 作成時の既定値、全許容値、不正値、patch 動作、絞り込み、既存 item、所有者分離。
- E2E: 作成/編集時の優先度選択、一覧表示、各フィルター値を確認する。
- 回帰: 既存 backend Vitest と Playwright の `TC-018`〜`TC-026` を実行する。
- リポジトリ検査: backend typecheck、frontend build、API schema 検査、pull request 上の CI。
- 実行証跡と失敗/修正: [TR-005](../operations/cr-001-test-results.md)。
