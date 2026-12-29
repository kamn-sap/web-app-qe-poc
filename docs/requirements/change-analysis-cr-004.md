# 変更分析

- 変更 ID: `CR-004`
- 依頼: 日本語文書、レポートの発見性、Mermaid 表示、テスト証跡、QV 網羅性を改善する
- 依頼者: User
- 日付: 2026-12-29
- 状態: 下書き
- 基準: `main` の `6a34e1ab`
- 起点となる依頼: このセッションでのユーザー依頼（GitHub Issue の提示なし）
- 要件: [requirements-v1.0.md](./requirements-v1.0.md)
- 機能仕様: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- API: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- Architecture / data / AWS: [architecture-v1.0.md](../architecture/architecture-v1.0.md), [database-design-v1.0.md](../architecture/database-design-v1.0.md), [aws-integration-v1.0.md](../architecture/aws-integration-v1.0.md)
- 運用評価: [operations-evaluation-v1.md](../operations/operations-evaluation-v1.md)
- テスト設計: [TD-008](../test-design/cr-004-test-design.md)

## 背景と課題

プロジェクトの instructions と skills は英語で記述されている一方、プロジェクトの作業手順と成果物の大半は日本語である。既存のテスト設計と実行記録は複数のファイルに分散し、README に時系列で確認できる完全な一覧がない。一部文書の Mermaid 開始フェンスには末尾空白があり、図の1つはリスト内にインデントされているため、安定して表示できない可能性がある。E2E の動画は失敗時のみ保存され、API smoke の出力は artifact としてアップロードされていない。また `QV-004` 性能効率性と `QV-014` 包摂性は自動検査で確認されていない。

## 変更内容

1. `.github/copilot-instructions.md` とプロジェクトの `.github/skills/*/SKILL.md` 全文を、意味、frontmatter のフィールド名、ID、パス、コード例を変えずに日本語化する。`AGENTS.md` は変更しない。
2. `docs/test-design/README.md` と `docs/operations/README.md` に、ID、タイトル、関連変更要求、作成日、状態、ファイルリンクを含む時系列の成果物一覧を追加する。TD-001〜TD-007、TR-001〜TR-007、`operations-evaluation-v1.md` を登録する。
3. `docs/` 配下のすべての Mermaid 図を、インデントなし・末尾空白なしの正確な ` ```mermaid ` フェンスで囲み、全図がフェンス内にあることを確認する。
4. E2E 動画は失敗時のみ保存する既定動作を維持し、`E2E_VIDEO=on` のときはすべてのテスト動画を保存する。CI ではこの mode が有効な場合に限り全テスト動画を短期間保持で upload する。API smoke のログは terminal recording ではなく artifact として upload する。
5. タスク一覧と登録 API のレイテンシを追跡可能な形で計測・報告し、観測結果に基づく応答時間目標を提案する。login と task-list 画面に Playwright axe 検査を追加する。結果を TR-008 に記録し、残る品質上の不足を運用評価に反映する。

## 受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| CR-004-AC-001 | instructions と全プロジェクト skill が存在する | 日本語化する | 説明文は日本語であり、frontmatter の `name`/`description`、ID、パス、コード例、意味を維持する。`AGENTS.md` は変更しない。 |
| CR-004-AC-002 | test-design と operations の成果物が存在する | レビュアーがいずれかの README を開く | 要求された全 TD/TR と運用評価が、ID、タイトル、関連 CR、作成日、状態、解決可能な相対リンクを含む時系列表に記載され、今後の行の追加方法も説明されている。 |
| CR-004-AC-003 | `docs/` に Markdown 図が存在する | GitHub で Markdown を表示する | 各図が末尾空白・リスト内インデントのない独立した正確な ` ```mermaid ` fenced block であり、通常の code block に図の source が残っていない。 |
| CR-004-AC-004 | video mode を指定せず E2E を実行する | test が終了する | 失敗した test の動画だけが保存される。 |
| CR-004-AC-005 | `E2E_VIDEO=on` を指定して E2E を実行する | local と CI の test が終了する | 全 test の動画が保存され、この mode の場合に限り CI が専用 artifact に upload し、保持期間は3日以内である。 |
| CR-004-AC-006 | CI の API smoke step を実行する | workflow が完了する | stdout/stderr が artifact log に記録され、終了コードが0以外の場合も失敗状態が隠されない。 |
| CR-004-AC-007 | Compose API が利用可能である | 性能検査でタスク一覧と登録の sample を実行する | 両 API の latency 分布を記録し、観測根拠に基づく目標値を提案する。未承認の目標値を受入 gate として扱わない。 |
| CR-004-AC-008 | login と task-list 画面が利用可能である | Playwright axe 検査を実行する | 両画面の自動 accessibility 違反を報告し、検出した違反は修正するか、抑制せずレビュー対象として明示する。 |
| CR-004-AC-009 | TD-008 の test case を実行済みである | 結果を記録する | `TR-008` にコマンド、環境、結果、証跡、失敗、未実行確認が記録され、運用評価に残る QV 不足が記載されている。 |
| CR-004-AC-010 | 変更をレビューに出せる状態である | pull request を準備する | PR は日本語でリポジトリの報告形式に従い、5つの作業領域の状態表、Mermaid、トレーサビリティ、証跡、リスク、未決定事項、AI による変更、レビュー事項を含む。人間の承認前に merge しない。 |

## トレーサビリティと影響

- 関連要件:
  - タスク一覧の性能計測対象は `REQ-003` と `FUNC-003`。
  - タスク登録と既存の入力/所有者動作の性能計測対象は `REQ-002`、`REQ-004`、`FUNC-004`。
  - accessibility 確認対象の login 画面は `REQ-001`、`FUNC-001`。
  - accessibility 確認対象の task-list 画面は `REQ-003`、`FUNC-003`。
  - 文書言語、artifact 保持、性能目標、accessibility 適合に新しい製品要件は割り当てない。
- 関連機能: `FUNC-001`、`FUNC-003`、`FUNC-004` は検証対象のみであり、アプリケーション動作の変更は意図しない。
- 影響する関連文書: instructions、skill、test-design/operations index、`docs/` 配下の Mermaid を含む Markdown、E2E Playwright 設定、CI workflow、API 性能 script、`TD-008`、`TR-008`、運用評価。
- 変更しないアプリケーション契約: `REQ-001`〜`REQ-010`、`FUNC-001`〜`FUNC-011`、API request/response 動作、保存データ、AWS 連携、アプリケーションアーキテクチャ。
- Applicable quality viewpoints:
  - `QV-004`（時間効率性）: タスク一覧・登録の応答時間を計測する。
  - `QV-014`（包摂性）: login と task-list 画面の accessibility を自動検査する。
  - `QV-029`（分析可能性）: 過去の成果物とトレーサビリティを参照しやすくする。
  - `QV-031`（テスト容易性）: 動画と smoke の証跡を再現可能・取得可能にする。
- 回帰確認領域: 変更しない E2E 認証/タスクフロー、API smoke の成功/失敗伝播、Playwright typecheck、Compose CI 実行、Markdown link、既存 Mermaid 図、過去レポート内容の保持。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| task-list と task-registration API に承認済みの応答時間目標と負荷条件はあるか。 | `QV-004` には承認済みの合否しきい値や並行数が定義されていない。この変更では文書化した local/CI 基準値を計測し目標値を提案するが、人間の承認までは製品 SLA や CI gate として扱わない。 | 🔍 レビュアーの判断が必要。目標値を推測しない。 |
| accessibility の対象標準、browser、支援技術、利用者層は何か。 | `QV-014` は accessibility 要件の定義を求める。axe の結果は自動検査による基準値に過ぎず、適合性を証明したり手動/支援技術テストを置き換えたりしない。 | 🔍 レビュアーの判断が必要。正式な適合性は主張しない。 |
| 依頼に GitHub Issue または別途承認された変更要求 ID が含まれていない。 | 分析・test 成果物のトレーサビリティにはローカル ID が必要。 | `CR-004` をこの変更のリポジトリ内追跡 ID として使う。外部 Issue があるとは示さない。 |
| API smoke に terminal recording が必要な terminal interaction はない。 | asciinema の選択は証跡を改善せず、tool と artifact の複雑さを増やす。 | 実際のコマンド出力と終了コードを保持する、CI の通常の stdout/stderr log artifact を使う。 |
