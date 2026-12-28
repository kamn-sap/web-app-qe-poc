---
name: pr-reporting
description: Prepare a reviewable PR summary with requirement traceability, test evidence, risks, and open questions.
---

# PR レポート

1. PR 本文は日本語で記述します。冒頭の2〜3文で、利用者にとって何が変わるのか、その理由を平易な表現で説明します。
2. Mermaid の `flowchart` または `sequenceDiagram` で変更の流れを示します。
3. 変更概要、検証結果、トレーサビリティを表で整理します。起点となる Issue と影響を受ける仕様・要件 ID にリンクします。
4. テスト設計を説明し、正確な検査とその状態を `✅ 成功` / `❌ 失敗` / `⚠️ 注意` / `❓ 未決定` / `🔍 要レビュー` で明示します。未実行の検査は未実行と記載します。絵文字や簡略表現で失敗、証拠不足、未実行を曖昧にしてはいけません。
5. 実行結果と、ログ、スクリーンショット、trace、レポートなど利用可能な CI 証跡にリンクします。
6. 専門用語は、専門外のレビュアーが影響を理解できるよう、初出時に簡潔に説明します。
7. 「レビューのポイント」セクションを設け、承認判断と、レビュアーの判断が必要な未解決事項をすべて明記します。
8. 振る舞い・仕様の変更、カバレッジの不足、リスク、未解決の質問を明示します。
9. リポジトリの [PR テンプレート](../../PULL_REQUEST_TEMPLATE.md)を完成させます。人間のレビューと承認が必要であることを明記し、マージしてはいけません。

## 入力

- 承認済みの変更要求、分析、影響を受ける仕様、トレーサビリティ ID。
- テスト設計、テストケース、実行記録、CI 証跡。
- AI の識別情報と、関与した各 AI が生成・変更した作業。

## 成果物

- `.github/PULL_REQUEST_TEMPLATE.md` を使って完成させたプルリクエスト本文。
- 永続的なレポートが必要な場合は、`templates/pr-report.md` を使って `docs/operations/` に保存します。
- PR 本文は、上記の日本語、平易な表現、Mermaid、表、状態、用語説明、レビューのポイントに関するルールに従います。

## 完了条件

- [ ] PR に変更範囲が記述され、起点となる変更要求と関連する要件、機能、品質、設計、ケース、結果の ID がリンクされている。
- [ ] 正確な検査と結果、リスク、カバレッジの不足、未検証のケースが報告されている。
- [ ] 本文が日本語で、冒頭が平易な2〜3文になっており、Mermaid の変更フロー図が含まれている。
- [ ] 変更概要、検証結果、トレーサビリティが表で整理され、専門用語が簡潔に説明されている。
- [ ] 状態表示によって失敗や未実行が曖昧にならず、「レビューのポイント」に承認判断と未解決の判断事項が記載されている。
- [ ] 未解決の判断事項とその影響が、推測ではなく明記されている。
- [ ] どの AI が何を生成・変更したかが PR に記録されている。
- [ ] 人間のレビューと承認が必須であり、AI によるマージを行っていない。

## 参照

- テンプレート: [`templates/pr-report.md`](../../../templates/pr-report.md)、[`templates/test-results.md`](../../../templates/test-results.md)
- PR テンプレート: [`.github/PULL_REQUEST_TEMPLATE.md`](../../PULL_REQUEST_TEMPLATE.md)
- 要件、仕様、レポート: [`docs/requirements/`](../../../docs/requirements/)、[`docs/specifications/`](../../../docs/specifications/)、[`docs/operations/`](../../../docs/operations/)
- テスト設計と品質観点: [`docs/test-design/`](../../../docs/test-design/)、[`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
