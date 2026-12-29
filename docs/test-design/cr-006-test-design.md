# テスト設計

- 設計 ID: `TD-010`
- 変更要求 / Issue: `CR-006` / [#11](https://github.com/kamn-sap/web-app-qe-poc/issues/11)
- 状態: 下書き — 文書変更前に記録済み、人間レビュー前
- 関連要件 (`REQ-*`): 該当なし — repository のプロセスと文書のみ
- 関連機能 (`FUNC-*`): 該当なし — アプリケーション動作の変更なし
- 品質観点 (`QV-*`): `QV-029`、`QV-030`、`QV-031`。評価対象: `QV-003`、`QV-009`、`QV-010`、`QV-013`、`QV-015`、`QV-016`、`QV-026`、`QV-027`、`QV-028`、`QV-030`、`QV-032`
- 変更分析: [CR-006](../requirements/change-analysis-cr-006.md)
- 元の設計: [TD-009](./cr-005-test-design.md)

## 範囲と方針

- 対象: CR-001〜003 の過去 Issue のトレーサビリティ、Issue-first の手順、レビュー/静的 QV 証跡、運用網羅性/改訂履歴、成果物 index、文書 CI。
- 対象外: アプリケーション動作、新たな QV 合格基準、利用者調査、脅威分析、性能目標、QV master の検証方法変更。
- テスト層:
  - GitHub record を確認し、Issue の状態と link を検査する。
  - 静的な文書確認で、必須方針の記述、QV 行の網羅性、結果/証跡欄、レポート整合性、index link を検査する。
  - local Markdown link/format 検査を行う。PR CI は pull request で別途報告する。
- 環境と分離: 過去の PR と既存文書を読み取り専用で確認する。アプリケーションデータや共有 service は変更しない。
- 取得する証跡: GitHub Issue URL/状態、QV ごとのファイル参照、local check の正確なコマンド/結果、PR CI 状態。

## テスト条件とケース

| テスト ID | 条件 | 要件 (`REQ-*`) | 品質観点 (`QV-*`) | 層 | 優先度 |
| --- | --- | --- | --- | --- | --- |
| `TC-055` | CR-001〜003 の Issue が CR 分析、TD、対応 PR に link され、指定された close 状態である | 該当なし（プロセス記録） | `QV-029` | GitHub record review | 高 |
| `TC-056` | 3つのプロセス文書が Issue-first/CR-ID の対応付けを必須とし、PR の Issue 欄が維持されている | 該当なし（プロセス記録） | `QV-029`、`QV-030` | 文書静的確認 | 高 |
| `TC-057` | TD-009 のレビュー/静的 QV 11件すべてに手順、明確な結果、証跡、適切な人間レビュー表示がある | 該当なし（品質証跡） | `QV-029`、`QV-031` と評価対象の11 QV | 証跡静的確認 | 高 |
| `TC-058` | 運用網羅性と改訂履歴が checklist と一致し、TD/TR index とローカル link が整合する | 該当なし（記録管理） | `QV-029`、`QV-031` | 文書静的確認/link 検査 | 高 |

### `TC-055` — 過去 Issue のトレーサビリティ

- 前提条件とデータ: CR-001〜003 の分析、TD、TR、merge 済み PR への link が利用できる。
- 手順:
  1. 補完した各 Issue を開く。
  2. CR-ID、変更分析、対応する TD、PR への link を確認する。
  3. 過去の各 Issue が close されていることを確認する。
- 期待結果（CR-006 受入基準に基づく）: 3件すべてが対応する成果物に link され、close されている。
- 後処理: なし。
- 証跡: Issue URL と状態。

### `TC-056` — Issue-first 方針の記載

- 前提条件とデータ: `AGENTS.md`、`.github/copilot-instructions.md`、requirements-analysis skill、PR template。
- 手順:
  1. 必須の各 workflow 文書が Issue 作成前の実装を禁止していることを確認する。
  2. CR-ID が Issue に対応付けられていることを確認する。
  3. 既存の PR Issue 欄が削除されていないことを確認する。
- 期待結果（CR-006-AC-002）: すべてのプロセス文書に必須 gate が記載され、既存 PR 欄が維持されている。
- 後処理: なし。
- 証跡: 変更したファイルの該当箇所と local Markdown/link 検査。

### `TC-057` — 11 QV 証跡の完全性

- 前提条件とデータ: TD-009 のレビュー/静的分類と QV master。
- 手順:
  1. 一意なレビュー/静的 QV ID を checklist と照合する。
  2. すべての行で手順、明確な結果、証跡、合格を裏付けられない場合の人間レビュー表示を確認する。
  3. 不確実な結果を pass としていないことを確認し、QV-032 の検証方法の差異を記録する。
- 期待結果（CR-006-AC-003）: 11 ID が各1回記載され、必要な項目がそろい、未決定の判断は人間レビュー待ちと明記され、根拠のない pass を主張しない。
- 後処理: なし。
- 証跡: checklist の行と参照元ファイル。

### `TC-058` — 評価と index の整合性

- 前提条件とデータ: 運用評価、test-design/operations の README index、変更した Markdown file。
- 手順:
  1. 評価の網羅性説明/表と改訂履歴を checklist 結果と照合する。
  2. TD/TR の記載と相対 link を確認する。
  3. local Markdown link と空白検査を実行し、PR CI は PR で別途報告する。
- 期待結果（CR-006-AC-004）: 件数/状態が一致し、index link が解決でき、local check の実際の結果が報告される。
- 後処理: なし。
- 証跡: local check の正確な出力。PR report に PR CI 状態を記録する。

## 網羅性と不足

- 網羅する懸念: Issue/CR トレーサビリティ、方針記述、checklist の完全性、網羅性の整合、local 文書検査、CI 報告。
- 未網羅の懸念: 利用者向け usability の承認、security threat の範囲、modularity/reuse の基準、QV-032 の browser/OS matrix。これらはレビュー判断であり、静的 test の合格基準ではない。
- 未解決の質問: QV master の QV-032 検証方法は `E2E` だが、TD-009 は依頼された確認をレビュー/静的に分類している。差異を記録し、人間のレビュアーに確認する。どちらの成果物も暗黙に変更しない。
