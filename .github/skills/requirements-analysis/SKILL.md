---
name: requirements-analysis
description: 承認済み要件・仕様に照らして変更要求を分析し、影響範囲と未解決の質問を特定して、追跡可能な変更分析を作成する。
---

# 要件分析

1. 変更要求と受入基準を読みます。
2. 関連する要件、機能、API、データ、アーキテクチャ、AWS 連携の仕様を特定します。承認済み文書を唯一の正とします。
3. 影響を受ける要件・機能 ID と変更されない ID、想定する振る舞いの変更、依存関係、回帰の可能性がある領域を記録します。
4. 矛盾、受入基準の不足、前提なしでは決められない事項を特定します。質問と影響を記載し、仕様を作り出してはいけません。
5. [`templates/change-request.md`](../../../templates/change-request.md) を使い、トレーサビリティと検証案を含む簡潔な変更分析を作成します。

未解決の質問によって検証可能な受入基準を定められない場合は、実装を開始してはいけません。

## 補助スクリプト

- 新規変更要求では、まず過去の `docs/requirements/change-analysis-*` と `docs/operations/` の `TR-*` を参照する。
- 関連仕様候補の収集には `.github/skills/requirements-analysis/search-context.py` を使う。
- ID 採番と成果物リンク検証には `.github/skills/requirements-analysis/traceability.py` を使う。
- スクリプトは候補一覧と検証結果だけを返す。要件解釈、仕様判断、結果の承認は行わない。

## 入力

- 起票済みの GitHub Issue（必須）。Issue 番号と CR-ID が相互に紐付き、背景・変更内容・受入基準が記録されていること。未起票の依頼は分析に着手せず、先に Issue を起票する。
- `docs/requirements/` の承認済み要件と、`docs/specifications/` および `docs/architecture/` の承認済み v1.0 仕様。
- `docs/quality-model/quality-viewpoints.yaml` の該当する品質観点。

## 成果物

- `templates/change-request.md` に基づく `docs/requirements/change-analysis-<change-id>.md` の変更分析。
- 影響を受ける要件、機能、仕様、欠落、未解決の質問を ID とともに記録します。文書化されていないアプリケーション要件に ID を割り当ててはいけません。

## 完了条件

- [ ] 影響を受ける要件、機能、インターフェース、データと、影響を受けないものが特定されている。
- [ ] 欠落、前提、未解決の判断事項が影響とともに記録されている。
- [ ] 検証領域とトレーサビリティが含まれている。
- [ ] 承認済み仕様に記載のない振る舞いを推測していない。

## 参照

- テンプレート: [`templates/change-request.md`](../../../templates/change-request.md)
- 要件と仕様: [`docs/requirements/`](../../../docs/requirements/)、[`docs/specifications/`](../../../docs/specifications/)、[`docs/architecture/`](../../../docs/architecture/)
- 品質観点: [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
