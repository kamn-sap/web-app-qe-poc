---
name: test-design
description: Design traceable tests from approved specifications and applicable quality viewpoints before implementation.
---

# テスト設計

1. 承認済みの変更分析、要件、仕様、該当する品質観点の定義を読みます。
2. 現在の実装ではなく、これらの文書からテスト条件と期待結果を導きます。
3. 該当する正常系、境界値、不正入力、認可、失敗・回復、回帰のケースを網羅します。該当しない分類があれば、その理由を説明します。
4. 有効な最小のテスト層（単体、結合、API、E2E、非機能）を選び、セットアップ、分離、クリーンアップ、証跡を明らかにします。
5. [`templates/test-design.md`](../../../templates/test-design.md) と [`templates/test-cases.md`](../../../templates/test-cases.md) を使い、要件 ID、品質観点 ID、テスト設計 ID（`TD-*`）、テストケース ID（`TC-*`）を記録します。

推測するのではなく、欠落や曖昧な期待結果を明示してください。実装に合わせて期待結果を編集してはいけません。

## 入力

- 承認済み変更分析、要件、影響を受ける v1.0 仕様。
- `docs/quality-model/quality-viewpoints.yaml` の該当する品質観点。
- `templates/` のテスト設計およびテストケースのテンプレート。

## 成果物

- `docs/test-design/<change-id>-test-design.md` の変更固有テスト設計。
- 変更分析で合意した場所に、`TD-*` および `TC-*` の識別子を使って記録したテスト設計内または別ファイルのテストケース。

## 完了条件

- [ ] 各テスト条件が該当する要件と品質観点に追跡可能であるか、識別子を付与できない理由が記録されている。
- [ ] 期待結果が承認済み仕様から導かれている。
- [ ] 該当する正常系、境界値、不正入力、認可、失敗・回復、回帰の条件を考慮している。
- [ ] テスト層、分離、クリーンアップ、証跡、カバレッジの不足、未解決の質問が文書化されている。
- [ ] 実装開始前にテスト設計が記録されている。

## 参照

- テンプレート: [`templates/test-design.md`](../../../templates/test-design.md)、[`templates/test-cases.md`](../../../templates/test-cases.md)
- テスト設計: [`docs/test-design/`](../../../docs/test-design/)
- 要件と仕様: [`docs/requirements/`](../../../docs/requirements/)、[`docs/specifications/`](../../../docs/specifications/)、[`docs/architecture/`](../../../docs/architecture/)
- 品質観点: [`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
