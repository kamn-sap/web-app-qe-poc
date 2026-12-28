---
name: failure-analysis
description: Triage a test or CI failure using reproducible evidence and identify its cause without masking it.
---

# 失敗分析

1. 失敗した `TR-*`、`TC-*`、正確なコマンド、保存済みの出力を起点にします。
2. 失敗の原因が製品の振る舞い、テスト設計・データ、環境、インフラストラクチャのどれにあるかを特定し、証拠と仮説を区別します。
3. 安全な場合は、元の失敗証跡を保持したうえで、関係する最小範囲の検査により再現します。
4. 承認済み要件に基づく修正を提案します。期待される振る舞いが不明確な場合は、テストの期待値を変更せず、質問として記録します。
5. [`templates/test-results.md`](../../../templates/test-results.md) を使って、原因、修正、再実行結果、残るリスクを文書化します。

失敗を削除またはスキップしたり、診断出力を抑制したり、根拠なしに根本原因を報告したりしてはいけません。

## 入力

- 失敗した `TR-*` 実行記録、`TC-*` テストケース、正確なコマンド、保存済みの出力。
- 関連する承認済み要件、仕様、テスト設計。

## 成果物

- 該当する `docs/operations/` のテスト結果記録に、失敗分析と修正証跡を記載します。
- 承認済み仕様が不十分な場合は、未解決の振る舞いに関する質問とその影響を記載します。

## 完了条件

- [ ] 失敗を再現するか、安全に再現できなかった理由を記録している。
- [ ] 証拠と仮説を区別し、失敗の分類を明らかにしている。
- [ ] 修正を承認済み要件に関連付け、元の失敗証跡を保持している。
- [ ] 再実行結果、残るリスク、未解決の質問を記録している。

## 参照

- テンプレート: [`templates/test-results.md`](../../../templates/test-results.md)、[`templates/test-design.md`](../../../templates/test-design.md)
- 実行記録: [`docs/operations/`](../../../docs/operations/)
- 要件と仕様: [`docs/requirements/`](../../../docs/requirements/)、[`docs/specifications/`](../../../docs/specifications/)、[`docs/architecture/`](../../../docs/architecture/)
