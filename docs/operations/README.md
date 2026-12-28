# 📊 operations/ — テスト実行記録・運用評価  
  
> 🎯 **このディレクトリの目的**  
> テストの**実行記録と証跡**、および PoC の**運用評価レポート**を管理します。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | 各 Phase で何が検証済みか知りたいとき |  
| 👀 レビュアー | PR のテスト結果・証跡を確認するとき |  
| 📈 評価する人 | 仮運用サイクルの品質・工数を評価するとき |  
  
## 📄 格納ファイル一覧  
  
| ファイル | 対象 | 内容 |  
|---|---|---|  
| [phase-0-test-results.md](./phase-0-test-results.md) | Phase 0 | 基盤整備の検証結果 |  
| [phase1-test-results.md](./phase1-test-results.md) | Phase 1 | v1.0 アプリの検証結果 |  
| [phase3-e2e-test-results.md](./phase3-e2e-test-results.md) | Phase 3 | E2E テストの実行結果 |  
| [aws-emulator-f009-f010-test-results.md](./aws-emulator-f009-f010-test-results.md) | F009/F010 | S3/SQS 連携・停止時挙動の検証結果（TR-003） |  
| [cr-001-test-results.md](./cr-001-test-results.md) | CR-001 | タスク優先度の検証結果（TR-005） |
| [cr-003-test-results.md](./cr-003-test-results.md) | CR-003 | SQS retry/DLQ/idempotency の検証結果（TR-007） |
  
## 🏷️ 格納ルール  
  
- **変更または評価サイクルごと**に結果と証跡を格納する  
- 実行結果には **`TR-*`** の ID を付与する  
- 実行環境・結果・証跡（ログ・スクリーンショット等）を記録する  
- 🚫 失敗したテストの記録を削除しない  
  
## 🔗 関連ディレクトリ  
  
```mermaid  
flowchart LR  
    TD["🧪 test-design<br/>TD-*/TC-*"] --> TR["📊 operations<br/>TR-*"]  
```  
  
| ディレクトリ | 関係 |  
|---|---|  
| [../test-design/](../test-design/) | 実行結果の元になったテスト設計 |  