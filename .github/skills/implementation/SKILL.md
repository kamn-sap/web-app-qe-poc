---
name: implementation
description: Implement an approved change and its tests while preserving specifications and traceability.
---

# 実装

1. 変更に検証可能な受入基準があり、テスト設計が記録されていることを確認します。
2. 既存のリポジトリ規約に従い、承認された範囲だけを実装します。
3. 設計済みケースのテストを追加または更新し、`TD-*`、`TC-*`、`REQ-*`、`QV-*` の関連を追跡可能にします。
4. 振る舞いやインターフェースが変わる場合は、仕様とトレーサビリティを更新します。
5. 関連する検査を実行し、差分を確認して、失敗や未検証のケースを報告します。

文書化されていない振る舞い、依存関係、インフラストラクチャを導入してはいけません。欠陥を隠すためにテストを削除、弱体化、スキップしてはいけません。

## 入力

- 影響を受ける振る舞いに関する承認済み変更分析と仕様。
- `docs/test-design/` に記録されたテスト設計とケース。
- `docs/quality-model/quality-viewpoints.yaml` の該当する品質観点。

## 成果物

- 承認済み変更で特定したアプリケーションおよびテストのパスに対する、最小限の実装と対象を絞ったテスト。
- 振る舞いやインターフェースが変わる場合に更新された `docs/specifications/` または `docs/architecture/` の仕様。
- 変更に必要な場所に更新されたトレーサビリティと実行証跡。

## 完了条件

- [ ] 実装前にテスト設計が作成され、該当する ID と追跡可能になっている。
- [ ] 承認された範囲だけが実装され、関連仕様が更新されている。
- [ ] 失敗したテストを削除、スキップ、弱体化したり、未承認の期待結果を与えたりしていない。
- [ ] 関連する検査を実行し、正確な結果を報告している。
- [ ] 差分に無関係な変更が含まれず、人間のレビューを受けられる状態になっている。

## 参照

- テンプレート: [`templates/test-design.md`](../../../templates/test-design.md)、[`templates/test-cases.md`](../../../templates/test-cases.md)、[`templates/test-results.md`](../../../templates/test-results.md)
- 要件と仕様: [`docs/requirements/`](../../../docs/requirements/)、[`docs/specifications/`](../../../docs/specifications/)、[`docs/architecture/`](../../../docs/architecture/)
- テスト設計と品質観点: [`docs/test-design/`](../../../docs/test-design/)、[`docs/quality-model/quality-viewpoints.yaml`](../../../docs/quality-model/quality-viewpoints.yaml)
