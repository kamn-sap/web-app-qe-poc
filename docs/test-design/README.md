# 🧪 test-design/ — テスト設計書  
  
> 🎯 **このディレクトリの目的**  
> 要件と品質観点（`QV-*`）に基づく**テスト設計書**を管理します。実装より先に「何を・どう検証するか」を定義する場所です。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | テストがどう設計されているか知りたいとき |  
| 🧪 テスト設計者 | 変更要求ごとに新しい設計書を作るとき |  
| 👀 レビュアー | PR でテストの妥当性を確認するとき |  
  
## 📄 成果物一覧表

作成日昇順で掲載しています。作成日は Git 上で各ファイルを最初に追加した日付です。

| ID | タイトル | 関連 CR | 作成日 | ステータス | ファイル |
|---|---|---|---|---|---|
| `TD-001` | Phase 0 基盤整備 テスト設計 | Phase 0 | 2026-12-27 | 草案（人間レビュー前） | [phase-0-foundation-test-design.md](./phase-0-foundation-test-design.md) |
| `TD-002` | タスク管理 Web アプリ v1.0 テスト設計 | PHASE1-V1.0 | 2026-12-27 | 草案（人間レビュー前） | [v1.0-test-design.md](./v1.0-test-design.md) |
| `TD-003` | AWS Emulator F009/F010 テスト設計 | AWS-EMULATOR-F009-F010 | 2026-12-27 | 草案（人間レビュー前） | [aws-emulator-f009-f010-test-design.md](./aws-emulator-f009-f010-test-design.md) |
| `TD-004` | Phase 3 E2E テスト設計 | PHASE3-E2E-CI | 2026-12-27 | 草案（人間レビュー前） | [phase3-e2e-test-design.md](./phase3-e2e-test-design.md) |
| `TD-005` | CR-001 タスク優先度 テスト設計 | CR-001 | 2026-12-28 | 草案（人間レビュー前） | [cr-001-test-design.md](./cr-001-test-design.md) |
| `TD-006` | CR-002 添付制限 テスト設計 | CR-002 | 2026-12-28 | 草案（人間レビュー前） | [cr-002-test-design.md](./cr-002-test-design.md) |
| `TD-007` | CR-003 SQS 信頼性 テスト設計 | CR-003 | 2026-12-29 | 草案（人間レビュー前） | [cr-003-test-design.md](./cr-003-test-design.md) |
| `TD-008` | CR-004 品質証跡改善 テスト設計 | CR-004 | 2026-12-29 | 草案（実装・ローカル実行済み、人間レビュー前） | [cr-004-test-design.md](./cr-004-test-design.md) |
| `TD-009` | CR-005 Pages・品質観点カバレッジ テスト設計 | CR-005 | 2026-12-29 | 草案（TC-051〜054実装・ローカル実行済み、人間レビュー前） | [cr-005-test-design.md](./cr-005-test-design.md) |
| `TD-010` | CR-006 Issue運用・QV確認記録 テスト設計 | CR-006 | 2026-12-29 | 草案（文書確認実施、人間レビュー前） | [cr-006-test-design.md](./cr-006-test-design.md) |
| `TD-011` | CR-007 文書日本語化 テスト設計 | CR-007 | 2026-12-29 | 草案（実装前に記録、人間レビュー前） | [cr-007-test-design.md](./cr-007-test-design.md) |
| `TD-012` | CR-008 failure-analysis 用 Vally eval テスト設計 | CR-008 | 2026-12-30 | 草案（実装前に記録、人間レビュー前） | [cr-008-test-design.md](./cr-008-test-design.md) |
| `TD-013` | CR-009 スキル補助スクリプトとコンテキスト活用テスト設計 | CR-009 | 2027-01-02 | 草案（実装前に記録、人間レビュー前） | [cr-009-test-design.md](./cr-009-test-design.md) |

新しいテスト設計を作成した場合は、この表に ID、タイトル、関連 CR、作成日、ステータス、ファイルへの相対リンクを追記し、作成日昇順を保ってください。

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