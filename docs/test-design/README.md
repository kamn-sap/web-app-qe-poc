# 🧪 test-design/ — テスト設計書  
  
> 🎯 **このディレクトリの目的**  
> 要件と品質観点（`QV-*`）に基づく**テスト設計書**を管理します。実装より先に「何を・どう検証するか」を定義する場所です。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | テストがどう設計されているか知りたいとき |  
| 🧪 テスト設計者 | 変更要求ごとに新しい設計書を作るとき |  
| 👀 レビュアー | PR でテストの妥当性を確認するとき |  
  
## 📄 格納ファイル一覧  
  
| ファイル | 対象 | 内容 |  
|---|---|---|  
| [v1.0-test-design.md](./v1.0-test-design.md) | v1.0 全体 | 基準仕様のテスト設計 |  
| [phase-0-foundation-test-design.md](./phase-0-foundation-test-design.md) | Phase 0 | 開発基盤のテスト設計 |  
| [phase3-e2e-test-design.md](./phase3-e2e-test-design.md) | Phase 3 | E2E テスト基盤の設計 |  
| [aws-emulator-f009-f010-test-design.md](./aws-emulator-f009-f010-test-design.md) | F009/F010 | S3/SQS 連携のテスト設計（TD-003） |  
| [cr-001-test-design.md](./cr-001-test-design.md) | CR-001 | タスク優先度のテスト設計（TD-005） |
| [cr-003-test-design.md](./cr-003-test-design.md) | CR-003 | SQS retry/DLQ/idempotency のテスト設計（TD-007） |
  
## 🏷️ 格納ルール  
  
- **変更要求ごと**にテスト設計書を格納する  
- テスト設計には **`TD-*`**、テストケースには **`TC-*`** の ID を付与する  
- 対象要件（`REQ-*`）・機能（`FUNC-*`）・品質観点（`QV-*`）との対応を記録する  
- ⚠️ 期待結果は**仕様から導出**する。実装に合わせて期待値を変えてはいけない  
  
## 🔗 関連ディレクトリ  
  
```mermaid  
flowchart LR  
    REQ["📋 requirements"] --> TD["🧪 test-design<br/>TD-*/TC-*"]  
    QV["🎯 quality-model<br/>QV-*"] --> TD  
    TD --> TR["📊 operations<br/>TR-*"]  
```  
  
| ディレクトリ | 関係 |  
|---|---|  
| [../requirements/](../requirements/) | テスト対象の要件・変更分析 |  
| [../quality-model/](../quality-model/) | 検証に使う品質観点マスター |  
| [../operations/](../operations/) | 設計に対応する実行結果 |  