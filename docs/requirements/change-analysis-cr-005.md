# 変更分析

- 変更要求 ID: `CR-005`
- 依頼: GitHub Pages portal、プロジェクト状況の文書化、未カバー品質観点の評価
- 依頼者: User
- 日付: 2026-12-29
- 状態: 下書き — 人間レビュー前
- 基準: `main` の `27b9c45`
- 要件: [requirements-v1.0.md](./requirements-v1.0.md)
- API 契約: [api-specification-v1.0.yaml](../architecture/api-specification-v1.0.yaml)
- 品質観点: [quality-viewpoints.yaml](../quality-model/quality-viewpoints.yaml)
- 運用評価: [operations-evaluation-v1.md](../operations/operations-evaluation-v1.md)

## 背景と課題

GitHub Pages への Actions deployment workflow がない。また、リポジトリをそのまま website として公開すると、Jekyll によりドットで始まる path が省かれる可能性があり、Markdown は project portal として適切ではなく、Mermaid source の描画も必要となる。v1.0.0 baseline、Phase 4 の3つの改善サイクル、Phase 5 の評価レポートが存在するが、README と plan は Phase 1 を未実施として記述している。運用評価では、`QV-004` と `QV-014` が部分的にカバーされ、25の品質副特性が未カバーとして挙げられている。

## 変更内容

1. 手作業で構成した静的 HTML portal を GitHub Actions から GitHub Pages に deployment する。`main` への push 時のみ公開し、pull request では公開せず同じ build check を実行する。リポジトリ成果物は GitHub の `blob/main` page にリンクし、open-source Mermaid CDN library で図を描画する。
2. README と plan の進捗をリポジトリおよび記録済みレポートに合わせて更新する。plan は v0.1 の履歴計画として保持し、現在の進捗は別に示す。
3. 部分的にカバーされる `QV-004` と `QV-014` を除き、現在未カバーの全 QV を自動化可能、レビュー/静的確認、PoC 対象外のいずれかに根拠付きで分類する。承認済み契約から期待結果を検証できる項目は、追跡可能な check を実装・実行する。残るレビュー/静的確認項目は手順と実際の結果を記録する。
4. テスト設計と実行証跡を記録し、運用の網羅性評価を更新し、新しい記録を test-design と operations の index に追加する。

## 受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| CR-005-AC-001 | pull request で site を変更する | Pages workflow を実行する | site artifact と link/Mermaid check の build が成功し、deployment job は実行されない。 |
| CR-005-AC-002 | `main` に変更を push する | Pages workflow を実行する | 同じ site build が upload され、必要最小限の Pages permission で GitHub Pages に deployment される。 |
| CR-005-AC-003 | visitor が Pages root を開く | portal を読み込む | project の目的、Phase 0〜5 の状態、docs 成果物、最新の運用評価を表示する。リポジトリ文書への link は Pages の Markdown URL ではなく `https://github.com/kamn-sap/web-app-qe-poc/blob/main/...` に向き、Mermaid source は Mermaid CDN で描画される。 |
| CR-005-AC-004 | site を local で確認する | 文書化された local build/preview 手順を実行する | portal 内の file link がすべて既存のリポジトリファイルを指し、Mermaid script と block があり、generator 依存なしで page を配信できる。 |
| CR-005-AC-005 | project の状態を確認する | README と plan を開く | v1.0.0 baseline、完了した Phase 4、記録済みの Phase 5 評価が明示される。Phase 0〜5 の状態と Node.js、DynamoDB Local、AWS Emulator、Docker Compose、Playwright test の現行手順がリポジトリと一致し、v0.1 の過去計画も識別できる。 |
| CR-005-AC-006 | QV 網羅性を再評価する | `QV-004` / `QV-014` 以外の未カバー QV をすべて確認する | 各項目が根拠付きで分類される。自動検査には `TD-009`、追跡可能な `TC-*`、実装、実行、`TR-009` がある。レビュー/静的項目には手順と結果が記録され、対象外には理由がある。新しい app 契約を作らない。 |
| CR-005-AC-007 | CR-005 の結果を記録する | 評価と成果物 index を更新する | 網羅性件数と `QV-025` / `QV-034` の結果が証跡を反映し、TD/TR/checklist の記録を README index から確認できる。 |
| CR-005-AC-008 | 変更をレビューに出せる状態である | pull request を開く | 平易な日本語の概要、Mermaid、作業領域の完了表、トレーサビリティ、テスト証跡、リスク/未解決事項、レビュー事項、AI による変更を含み、merge されていない。 |

## トレーサビリティと影響

- 関連する承認済み要件:
  - `REQ-001` と `FUNC-001`: 文書化された login session-cookie 契約を検証し、未認証/改ざん session を拒否する。
  - `REQ-007`: 文書化された Docker Compose build/configuration 手順を検証する。
  - Pages workflow とプロジェクト文書の変更はリポジトリの tooling/文書であり、新しいアプリケーション要件ではない。
- 該当する品質観点: `QV-003`、`QV-005`〜`QV-007`、`QV-009`〜`QV-010`、`QV-013`、`QV-015`〜`QV-016`、`QV-018`、`QV-023`〜`QV-028`、`QV-030`、`QV-032`〜`QV-039`。`QV-025` と `QV-034` には新たな自動検査証跡を追加する。`QV-004` と `QV-014` は部分的な状態を維持し、この変更では範囲を変更しない。
- 影響する成果物: site HTML と checker、Pages workflow、README、plan、本分析、`TD-009`、新しい網羅性 checklist と `TR-009`、運用評価、test-design/operations index。
- アプリケーション API とデータの動作は変更しない。既存の v1.0 API 要件とアーキテクチャを正とする。
- 回帰懸念: workflow event/permission 条件、GitHub blob link、Mermaid 描画、Compose build/config、login cookie flag と認証失敗契約、成果物履歴 link、報告する網羅性件数。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| GitHub Pages deployment には、`main` push workflow の成功と Actions deployment を許可する repository Pages 設定が必要。 | PR では site artifact と workflow を検証できるが、merge 後の Pages URL が公開状態かは証明できない。 | merge 後に deployment run と公開 URL を確認する。設定変更が必要な場合は repository administrator が対応する。 |
| Mermaid の描画には、visitor が third-party CDN に接続できる必要がある。 | offline 利用者や CDN 障害時は図が描画されず source が表示される。 | 要求された CDN 方式を採用し、dependency を vendoring しない。 |
| 性能目標、resource/capacity 制限、browser matrix、正式な accessibility 範囲、audit 要件、安全利用事例は承認済み docs で未定義。 | 承認済みの合否基準がなく、検査結果を判定できない。 | レビュー時の未決定事項として維持し、制限・方針・製品動作を作り出さない。 |
| GitHub Issue が提示されていない。 | 外部 Issue への link を記録できない。 | `CR-005` はリポジトリ内の追跡 ID のみ。 |
