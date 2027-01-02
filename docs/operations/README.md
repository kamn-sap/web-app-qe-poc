# 📊 operations/ — テスト実行記録・運用評価  
  
> 🎯 **このディレクトリの目的**  
> テストの**実行記録と証跡**、および PoC の**運用評価レポート**を管理します。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | 各 Phase で何が検証済みか知りたいとき |  
| 👀 レビュアー | PR のテスト結果・証跡を確認するとき |  
| 📈 評価する人 | 仮運用サイクルの品質・工数を評価するとき |  
  
## 📄 成果物一覧表

作成日昇順で掲載しています。作成日は Git 上で各ファイルを最初に追加した日付です。

| ID | タイトル | 関連 CR | 作成日 | ステータス | ファイル |
|---|---|---|---|---|---|
| `TR-001` | Phase 0 テスト実行結果 | Phase 0 | 2026-12-27 | 結果記録済み（当時の実行結果） | [phase-0-test-results.md](./phase-0-test-results.md) |
| `TR-002` | Phase 1 テスト実行結果 | PHASE1-V1.0 | 2026-12-27 | 結果記録済み（当時の実行結果） | [phase1-test-results.md](./phase1-test-results.md) |
| `TR-003` | AWS Emulator F009/F010 テスト結果 | AWS-EMULATOR-F009-F010 | 2026-12-27 | 結果記録済み（当時の実行結果） | [aws-emulator-f009-f010-test-results.md](./aws-emulator-f009-f010-test-results.md) |
| `TR-004` | Phase 3 E2E テスト結果 | PHASE3-E2E-CI | 2026-12-27 | 結果記録済み（当時の実行結果） | [phase3-e2e-test-results.md](./phase3-e2e-test-results.md) |
| `TR-005` | CR-001 テスト実行結果 | CR-001 | 2026-12-28 | 結果記録済み（当時の実行結果） | [cr-001-test-results.md](./cr-001-test-results.md) |
| `TR-006` | CR-002 テスト実行結果 | CR-002 | 2026-12-28 | 結果記録済み（当時の実行結果） | [cr-002-test-results.md](./cr-002-test-results.md) |
| `TR-007` | CR-003 テスト実行結果 | CR-003 | 2026-12-29 | 結果記録済み（当時の実行結果） | [cr-003-test-results.md](./cr-003-test-results.md) |
| — | Phase 5 運用評価 v1.0 | CR-001〜003（追記 CR-004 / CR-005） | 2026-12-29 | 評価記録済み、CR-005反映（人間レビュー前） | [operations-evaluation-v1.md](./operations-evaluation-v1.md) |
| `TR-008` | CR-004 テスト実行結果 | CR-004 | 2026-12-29 | ローカル/CI実行済み、artifact取得済み（人間レビュー前） | [cr-004-test-results.md](./cr-004-test-results.md) |
| `TR-009` | CR-005 テスト実行結果 | CR-005 | 2026-12-29 | ローカル検証・PR CI成功（Pages deploy はマージ後、人間レビュー前） | [cr-005-test-results.md](./cr-005-test-results.md) |
| `TR-010` | CR-006 / TD-009 QVレビュー・静的確認結果 | CR-006 | 2026-12-29 | 文書確認記録済み（PR CIはPR上で確認、人間レビュー前） | [cr-006-qv-review-results.md](./cr-006-qv-review-results.md) |
| `TR-011` | CR-007 文書日本語化テスト実行結果 | CR-007 | 2026-12-29 | Compose 検査・回帰テスト記録済み（人間レビュー前） | [cr-007-test-results.md](./cr-007-test-results.md) |
| `TR-012` | CR-008 failure-analysis 用 Vally eval 静的検証結果 | CR-008 | 2026-12-30 | YAML・grader・ignore 検証済み（Vally lint / eval 未実行、人間レビュー前） | [cr-008-test-results.md](./cr-008-test-results.md) |
| `TR-013` | CR-009 スキル補助スクリプト・Eval検証結果 | CR-009 | 2027-01-02 | スクリプト正常/異常系・Eval静的検証済み（Vally/eval runtime 未実行、人間レビュー前） | [cr-009-test-results.md](./cr-009-test-results.md) |
| `TR-014` | CR-010 Copilot setup workflow テスト結果 | CR-010 | 2027-01-02 | Compose起動・seed・API smoke・backend検査済み（GitHub Actions runner 未実行、人間レビュー前） | [cr-010-test-results.md](./cr-010-test-results.md) |
| `TR-015` | CR-011 タスク一覧作成日時ソートテスト結果 | CR-011 | 2027-01-02 | API結合・E2E・仕様整合検査を記録（人間レビュー前） | [cr-011-test-results.md](./cr-011-test-results.md) |

新しいテスト結果または運用評価を作成した場合は、この表に ID（運用評価に ID がない場合は `—`）、タイトル、関連 CR、作成日、ステータス、ファイルへの相対リンクを追記し、作成日昇順を保ってください。

### 補助チェックリスト

| タイトル | 関連 CR / 設計 | 作成日 | ステータス | ファイル |
|---|---|---|---|---|
| CR-005 未カバー品質観点の確認 | CR-005 / TD-009 | 2026-12-29 | 分類・確認結果記録済み（人間レビュー前） | [qv-uncovered-review-checklist.md](./qv-uncovered-review-checklist.md) |
| TD-009 レビュー・静的確認11 QVの結果 | CR-006 / TD-009 / TR-010 | 2026-12-29 | 11件すべて判定保留・要人間レビュー | [review-static-qv-checklist-cr-005.md](../quality-model/review-static-qv-checklist-cr-005.md) |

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