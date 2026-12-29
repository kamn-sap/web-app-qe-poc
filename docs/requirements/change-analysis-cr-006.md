# 変更分析

- 変更要求 ID: `CR-006`
- 起点 Issue: [#11](https://github.com/kamn-sap/web-app-qe-poc/issues/11)
- 依頼: Issue を起点とする変更管理を徹底し、TD-009 のレビュー/静的 QV 確認結果を記録する
- 依頼者: User
- 日付: 2026-12-29
- 状態: 下書き — 人間レビュー前
- テスト設計: [TD-010](../test-design/cr-006-test-design.md)

## 背景と課題

CR-001〜CR-003 には変更分析とテスト設計の記録があるが、GitHub Issue がない。また TD-009 は11の品質観点をレビュー/静的確認に分類している。それらの checklist 証跡を `docs/quality-model/` にまとめて記録し、運用評価にも同じ網羅性を反映する必要がある。

## 変更内容

- CR-001〜CR-003 の Issue を遡って作成し、それぞれの変更分析、テスト設計、完了済み PR を相互に link し、過去の Issue を close する。
- 今後は GitHub Issue を作成し、CR-ID と明示的に対応付けるまで変更実装を開始しない。
- TD-009 でレビュー/静的確認とした11の QV ごとに、手順、確認結果、証跡、人間レビューの要否を記録する。
- 運用網羅性の記録と関連成果物 index を更新し、各作業領域を PR で分けて報告する。

## 受入基準

| ID | 前提・条件 | 操作・契機 | 期待結果・観測可能な結果 |
| --- | --- | --- | --- |
| CR-006-AC-001 | CR-001〜CR-003 に既存の変更分析、TD、完了済み PR がある | 過去の Issue を作成する | 各 Issue に CR-ID があり、変更分析、TD、対応する PR に link され、過去の Issue が close されている。 |
| CR-006-AC-002 | 今後の変更要求が提出される | リポジトリの workflow に従う | AGENTS、Copilot の変更手順、requirements-analysis skill が、実装前に Issue と CR-ID の対応付けを必須とする。既存 PR の Issue 欄は引き続き利用できる。 |
| CR-006-AC-003 | TD-009 のレビュー/静的 QV を評価する | 証跡を記録する | 11件すべてに手順、明確な結果、根拠となる証跡がある。不確実または失敗した判定を成功とせず、人間レビュー対象として示す。 |
| CR-006-AC-004 | QV checklist とレビュー結果を記録する | operations と成果物 index を更新する | 網羅性の状態、改訂履歴、TD/TR トレーサビリティ、index link が一致する。 |
| CR-006-AC-005 | 文書変更を提案する | repository check と PR 報告を実施する | 正確な検査結果と CI 状態を報告し、merge は行わず、人間レビューを必須とする。 |

## トレーサビリティと影響

- 関連要件 (`REQ-*`): 該当なし。プロセス/文書に関する変更であり、アプリケーション動作は変更しない。
- 関連機能 (`FUNC-*`): 該当なし。
- 関連品質観点 (`QV-*`): `QV-029`、`QV-030`、`QV-031`。checklist の対象: `QV-003`、`QV-009`、`QV-010`、`QV-013`、`QV-015`、`QV-016`、`QV-026`、`QV-027`、`QV-028`、`QV-030`、`QV-032`。
- 影響する文書: [AGENTS.md](../../AGENTS.md)、[Copilot instructions](../../.github/copilot-instructions.md)、[requirements-analysis skill](../../.github/skills/requirements-analysis/SKILL.md)、CR-001〜003 の分析、[TD-009](../test-design/cr-005-test-design.md)、[運用評価](../operations/operations-evaluation-v1.md)、test-design/operations index。
- アプリケーション、API、データ、アーキテクチャ、インフラストラクチャ、AWS の動作: 変更なし。
- 回帰/検証領域: GitHub Issue の状態と参照、プロセスルールの記述、11 QV 証跡の完全性とローカル link、運用網羅性と改訂履歴、文書 CI。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| 品質観点 master では `QV-032` の検証方法を `E2E` としている一方、承認済みの browser/OS matrix がないため、TD-009 はレビュー/静的確認に分類している。 | 静的な設定確認では環境間の適応性を立証できない。この記録では設定済み環境と未定義 matrix を記録できるが、QV-032 全体をカバーしたとは主張できない。 | ❓ TD-009 の分類を維持するか検証方法を改訂するか、人間のレビュアーが判断する。QV master の変更は前提としない。 |
| 複数の QV には、承認済み記録にない代表利用者、threat model、または客観的な受入基準が必要となる。 | repository の確認だけでは合格基準を検証できない。 | 🔍 結果を保留として人間レビューを依頼し、合格を推測しない。 |

## 検証方針

- 文書変更を完了とする前に [TD-010](../test-design/cr-006-test-design.md) を実行する。
- 過去3件の Issue と GitHub 上の状態を確認し、ローカルの相互参照と Issue-first の記述を検査する。
- checklist の11個の一意な QV ID を TD-009 の分類と照合し、すべての結果と証跡参照を確認する。
- 運用網羅性、改訂履歴、両 artifact index を確認し、repository の文書検査を実行して PR CI を確認する。
- アプリケーション動作を変更せず、このプロセスレビューを未解決 QV 基準の承認として扱わない。
