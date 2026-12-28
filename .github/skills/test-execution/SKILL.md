---
name: test-execution
description: Run the checks applicable to a change and record reproducible results and failure evidence.
---

# テスト実行

1. 変更に必要な検査と、リポジトリに記載されたコマンドを特定します。
2. 分離された文書化済み環境で検査を実行し、正確なコマンド、必要に応じてツール・環境のバージョン、終了コードを保持します。
3. 各結果を `TC-*` に関連付け、[`templates/test-results.md`](../../../templates/test-results.md) を使って `TR-*` 実行記録を作成・リンクします。
4. 失敗時は、対処に役立つログ、スクリーンショット、trace、レポートを保持し、失敗したケースを特定します。スキップして失敗を成功に変えてはいけません。
5. 未実行の検査とその理由を明記します。未実行の検査を成功と主張してはいけません。

非同期処理では、条件に基づく期限付きポーリングを使用し、タイムアウトを報告します。固定時間の待機を成功条件にしてはいけません。

## 入力

- `docs/test-design/` に記録されたテスト設計とケース。
- 検査に関係する承認済み要件と仕様。
- プロジェクトに記載済みのテストコマンドと環境手順。

## 成果物

- `templates/test-results.md` を使い、`docs/operations/` に保存した `TR-*` テスト実行記録。
- 正確なコマンド、結果、環境の詳細、関連する失敗証跡。

## 完了条件

- [ ] 該当する検査を、失敗を変更または抑制せずに実行している。
- [ ] 各結果が `TC-*` と `TR-*` 実行記録にリンクされている。
- [ ] コマンド、環境の詳細、終了コード、証跡を再現できる。
- [ ] 失敗および未実行の検査が、その理由とともに明記されている。

## 参照

- テンプレート: [`templates/test-results.md`](../../../templates/test-results.md)、[`templates/test-cases.md`](../../../templates/test-cases.md)
- 実行記録: [`docs/operations/`](../../../docs/operations/)
- 要件とテスト設計: [`docs/requirements/`](../../../docs/requirements/)、[`docs/specifications/`](../../../docs/specifications/)、[`docs/test-design/`](../../../docs/test-design/)
