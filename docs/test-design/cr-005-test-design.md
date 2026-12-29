# テスト設計

- 設計 ID: `TD-009`
- 変更要求: `CR-005`
- 状態: 草案 — 実装前にテスト設計を記録済み。人間によるレビュー待ち
- 関連要件: `REQ-001`, `REQ-007`
- 関連機能: `FUNC-001`
- 品質観点: `QV-025`, `QV-029`, `QV-031`, `QV-034`
- 変更分析: [CR-005](../requirements/change-analysis-cr-005.md)
- API 契約: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- 品質観点: [quality-viewpoints.yaml](../quality-model/quality-viewpoints.yaml)

## 範囲と方針

対象範囲: session-cookie 契約と変更された session token の拒否、Docker Compose 設定/ビルド可能性、Pages portal のリンクと Mermaid 初期化、README/plan の状態の正確性、部分カバーの `QV-004` と `QV-014` を除く未カバー 25 QV の分類とレビュー手順。
対象外: アプリケーション動作の変更、承認済み仕様にない security header や token claim の追加、性能/リソース/容量しきい値の設定、正式なアクセシビリティ認証、本番デプロイの検査。
テスト層:
  - 規定されたログイン/session-cookie 動作を対象にした既存 Vitest/Supertest setup による API 結合テスト。
  - 文書化済みローカルアプリケーション構成の Docker Compose 設定/ビルド検査。
  - Pages portal の静的 HTML/リンク検査。
  - 状態の主張と QV 分類に関する証拠ベースの文書レビュー。
分離/証跡: 認証検査では既存テスト資格情報を使い、データを作成しない。Compose 検査で共有サービスを起動・変更しない。site 検査は未デプロイの Pages URL に依存せず、ローカルファイルとソースを検証する。正確なコマンド、結果、未解決の範囲を `TR-009` に記録する。

## これまで未カバーだった QV の分類

[operations-evaluation-v1.md](../operations/operations-evaluation-v1.md) で未カバーとされた 25 行を対象とする。部分カバーの `QV-004` と `QV-014` は明示的に除外する。以下の分類は検証方法に関する設計判断であり、カバー済みという主張ではない。

| QV | 分類 | 設計根拠 / 証跡の方針 |
| --- | --- | --- |
| `QV-003` | レビュー / 静的 | 承認済みユースケースとタスク操作をレビューする。ユーザー承認済みの効率基準はないため、ユーザージャーニーの受入基準が不足していることを記録する。 |
| `QV-005` | PoC 対象外 | CPU、メモリ、トラフィックの上限や計測環境が承認されていない。リソースしきい値を作り出さない。 |
| `QV-006` | PoC 対象外 | 承認済みのデータ量、要求率、並行数、容量目標、過負荷時の契約がない。 |
| `QV-007` | PoC 対象外 | 共存をサポートする環境や干渉基準が指定されていない。 |
| `QV-009` | レビュー / 静的 | 画面の目的と主要操作のラベルを確認する。ユーザーレベルの合格基準には初回利用者による評価が必要。 |
| `QV-010` | レビュー / 静的 | 文書化済みの操作とガイダンスを確認する。代表的な新規ユーザーによるタスク完了は現在の仕様から自動化できない。 |
| `QV-013` | レビュー / 静的 | タスク状態のフィードバックと操作フローの一貫性を確認する。ユーザー参加に関する受入基準と参加者は定義されていない。 |
| `QV-015` | レビュー / 静的 | 既存のヘルプ、入力検証、エラー案内を確認する。承認済みのユーザー質問集や十分性の基準はない。 |
| `QV-016` | レビュー / 静的 | UI のラベル、状態、次の操作を促す表示を確認する。人による評価手順は承認されていない。 |
| `QV-018` | PoC 対象外 | 可用性目標、計測期間、計画メンテナンス方針がない。 |
| `QV-023` | PoC 対象外 | 否認防止要件、監査証跡の形式、保持/完全性方針が承認されていない。 |
| `QV-024` | PoC 対象外 | 説明責任/監査要件や、実行者の識別/保持方針が承認されていない。 |
| `QV-025` | 自動 API テスト | 承認済み API/アーキテクチャは HttpOnly、SameSite=Strict の session cookie と認証済み API 動作を規定している。未文書化の token 有効期間やアルゴリズムを前提にせず、属性と変更 cookie の拒否を確認する。 |
| `QV-026` | レビュー / 静的 | 文書化済みセキュリティ境界を確認し、不足している threat model/承認済み攻撃範囲を記録する。侵入テストの判定基準や範囲は承認されていない。 |
| `QV-027` | レビュー / 静的 | 文書化済みのコンポーネント境界と代表的なモジュール責務を確認する。モジュール性の指標は承認されていない。 |
| `QV-028` | レビュー / 静的 | 共通責務に文書化済みの再利用ニーズがあるかを確認する。第 2 のアプリケーションや再利用受入目標は定義されていない。 |
| `QV-030` | レビュー / 静的 | コンポーネント図と変更/テストのトレーサビリティを確認する。変更工数のしきい値は承認されていない。 |
| `QV-032` | レビュー / 静的 | 既存の browser test 設定を確認し、承認済みの browser/OS 組み合わせがないことを記録する。 |
| `QV-033` | PoC 対象外 | スケーリング目標、目標負荷、デプロイアーキテクチャが定義されていない。 |
| `QV-034` | 自動設定/ビルド検査 | `REQ-007` はホストへの Node.js インストールなしで Docker Compose を起動することを要求する。Compose 設定を検証し、アプリケーション image を build する。本番へのインストール/更新/アンインストールはこの検査の対象外。 |
| `QV-035` | PoC 対象外 | 置換可能な代替サービスや移行契約が承認されていない。選択すると技術判断を作り出すことになる。 |
| `QV-036` | PoC 対象外 | このタスク管理 PoC に関する安全上の運用制約や危険の背景は特定されていない。 |
| `QV-037` | PoC 対象外 | この PoC に関する人、資産、環境への危険やユースケースは特定されていない。 |
| `QV-038` | PoC 対象外 | 安全上重要な状態や承認済みの安全状態の動作は定義されていない。 |
| `QV-039` | PoC 対象外 | 危険状態や必要なユーザー警告は定義されていない。 |

自動化しないケースのレビュー/静的手順と観測結果は [QV カバレッジレビュー checklist](../operations/qv-uncovered-review-checklist.md) に記録する。対象外は合格を意味しない。範囲を変更するには承認済みの判断が必要。

## テスト条件

| 条件 | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | リスク / 根拠 |
| --- | --- | --- | --- |
| 有効なログインが契約で定めた session cookie 属性を返し、response body を含まない | `REQ-001`, `FUNC-001` | `QV-025` | 文書化済みの cookie 属性のみを検証する。別途承認されない限り、token 有効期間、`Secure` 方針、暗号の詳細は未規定のままにする。 |
| 変更された session cookie で認証 endpoint にアクセスできず、文書化済みの unauthorized error 形式を返す | `REQ-001`, `FUNC-001` | `QV-025` | cookie が認証資格情報であり、変更された token が受理されないことを確認する。 |
| Compose 設定が検証され、backend/frontend image が build できる | `REQ-007` | `QV-034` | 文書化済みのローカル container 構成を対象にし、本番インストールのライフサイクルは対象にしない。 |
| portal 内の repository link が GitHub `blob/main` URL を使って既存ローカルファイルを指し、Mermaid code block が Mermaid.js に渡される | N/A (repository tooling) | `QV-029`, `QV-031` | Markdown を Pages route と誤認せず、Pages デプロイ前にローカル検査できるようにする。 |
| README/plan の状態と QV レビュー記録が既存の repository 証拠と一致する | N/A (文書) | `QV-029`, `QV-031` | 根拠のない人間レビュー、カバー状況、デプロイの主張を防ぐ。 |

## テストケース

| テスト ID | 設計 (`TD-*`) | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | 層 | 優先度 |
| --- | --- | --- | --- | --- | --- |
| `TC-051` | `TD-009` | `REQ-001`, `FUNC-001` | `QV-025` | API 結合 | 高 |
| `TC-052` | `TD-009` | `REQ-001`, `FUNC-001` | `QV-025` | API 結合 | 高 |
| `TC-053` | `TD-009` | `REQ-007` | `QV-034` | Docker Compose 設定/ビルド | 高 |
| `TC-054` | `TD-009` | N/A (repository tooling) | `QV-029`, `QV-031` | 静的 | 高 |

### `TC-051` — ログイン session-cookie 契約

- 前提条件とデータ: backend テスト環境と既存の有効なテスト資格情報。
- 手順:
  1. 有効な資格情報を `/api/auth/login` に POST する。
  2. 応答 status、body、`Set-Cookie` header を確認する。
- 期待結果 (承認済み API/アーキテクチャ契約): status は `204`、response body はなく、cookie に `HttpOnly` と `SameSite=Strict` が含まれる。
- クリーンアップ: 永続データは作成しない。
- 証跡: response assertion と Vitest 出力。

### `TC-052` — 変更された session token の拒否

- 前提条件とデータ: 有効なテスト資格情報で session cookie を取得し、cookie 値の 1 文字を変更する。
- 手順:
  1. 変更した cookie を `/api/auth/me` に送る。
  2. OpenAPI の `Unauthorized` 応答と照合し、status と JSON error 形式を確認する。
- 期待結果 (承認済み API 契約): status は `401`。応答に `error.code` と `error.message` が含まれ、認証済みユーザーは返されない。
- クリーンアップ: 永続データは作成しない。
- 証跡: response assertion と Vitest 出力。

### `TC-053` — Docker Compose 構成のビルド可能性

- 前提条件とデータ: Docker Engine と Compose が利用可能である。
- 手順:
  1. `docker compose config --quiet` を実行する。
  2. repository の Compose file を使って `backend` と `frontend` service image を build する。
- 期待結果 (`REQ-007`): 設定検証と両 image の build が成功する。Compose 定義の実行にホストへの Node.js インストールを必要としない。
- クリーンアップ: image はローカル cache に残し、無関係な container を停止・変更しない。
- 証跡: 正確なコマンドと exit status。

### `TC-054` — Pages portal link と Mermaid source

- 前提条件とデータ: `site/index.html` を含む repository checkout。
- 手順:
  1. `python3 scripts/check-pages.py` を実行する。
  2. repository link がそれぞれ既存のローカルファイルに対応し、GitHub `blob/main` route を使っていることを確認する。
  3. 各 Mermaid source code block が Mermaid.js に渡され描画されることを確認する。
- 期待結果: ローカルのリンク先欠落や不正な repository URL がなく、Mermaid CDN script と描画初期化が存在する。
- クリーンアップ: なし。
- 証跡: 正確な checker 出力と exit status。merge 後の Pages 実表示は別途手動確認する。

## カバレッジと不足

- 新規の自動カバレッジ: `TC-051`/`TC-052` で `QV-025`、`TC-053` で `QV-034` を部分的に確認する。
- Portal/文書検査: `TC-054`。アプリケーション動作のテストではない。
- レビュー/静的項目: `QV-003`、`QV-009`、`QV-010`、`QV-013`、`QV-015`、`QV-016`、`QV-026`、`QV-027`、`QV-028`、`QV-030`、`QV-032`。
- PoC 対象外: `QV-005`、`QV-006`、`QV-007`、`QV-018`、`QV-023`、`QV-024`、`QV-033`、`QV-035`、`QV-036`、`QV-037`、`QV-038`、`QV-039`。
- 既存の部分カバー観点 `QV-004` と `QV-014` は変更しない。手動支援技術検査、人によるユーザビリティ調査、正式なセキュリティ評価、性能/負荷/リソース/容量目標、可用性目標、本番インストール/更新検査は未検証のまま。
- 未決事項: 既存レポートにないしきい値、対象環境、正式なセキュリティ/監査方針、安全範囲は人間によるレビュー待ち。合格基準を推測しない。
