# 📋 requirements/ — 要件定義・改修要件  
  
> 🎯 **このディレクトリの目的**  
> アプリケーションの**承認済み要件定義書**と、変更要求ごとの**改修要件・差分分析**を管理します。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | まず `requirements-v1.0.md` でアプリの要件全体を把握するとき |  
| 📝 改修を起票する人 | 変更要求の背景・受入条件を確認するとき |  
| 🤖 Copilot / 開発者 | 改修要件から影響範囲を分析するとき |  
  
## 📄 格納ファイル一覧  
  
| ファイル | 内容 | 種別 |  
|---|---|---|  
| [requirements-v1.0.md](./requirements-v1.0.md) | v1.0 の要件定義書（基準仕様） | 📋 要件定義 |  
| [change-analysis-phase1-v1.0.md](./change-analysis-phase1-v1.0.md) | フェーズ1 変更要求の差分・影響分析 | 🔍 変更分析 |
| [change-analysis-aws-emulator-f009-f010.md](./change-analysis-aws-emulator-f009-f010.md) | F009/F010（S3/SQS 連携）の変更分析 | 🔍 変更分析 |  
| [change-analysis-cr-003.md](./change-analysis-cr-003.md) | CR-003 SQS イベント処理の信頼性改善 | 🔍 変更分析 |
| [change-analysis-cr-005.md](./change-analysis-cr-005.md) | CR-005 GitHub Pages、プロジェクト状況、品質観点カバレッジ改善 | 🔍 変更分析 |
| [change-analysis-cr-006.md](./change-analysis-cr-006.md) | CR-006 Issue運用・QV確認記録 | 🔍 変更分析 |
| [change-analysis-cr-007.md](./change-analysis-cr-007.md) | CR-007 リポジトリ内文書の日本語化 | 🔍 変更分析 |
| [change-analysis-cr-008.md](./change-analysis-cr-008.md) | CR-008 failure-analysis 用 Vally eval | 🔍 変更分析 |
| [change-analysis-cr-009.md](./change-analysis-cr-009.md) | CR-009 スキル補助スクリプトとコンテキスト活用（Issue #20、本文の CR-007 重複を記録） | 🔍 変更分析 |
  
## 🏷️ 格納ルール  
  
- 要件には **`REQ-*`** の ID を付与する  
- v1.0 の要件定義書と、変更要求ごとの改修要件を格納する  
- 変更分析では、対象要件・影響する機能（`FUNC-*`）・確認事項を記録する  
  
## 🔗 関連ディレクトリ  
  
```mermaid
flowchart LR
    REQ["📋 requirements<br/>REQ-*"] --> SPEC["⚙️ specifications<br/>FUNC-*"]
    REQ --> TD["🧪 test-design<br/>TD-*"]
```
  
| ディレクトリ | 関係 |  
|---|---|  
| [../specifications/](../specifications/) | 要件を機能仕様（`FUNC-*`）に落とし込む |  
| [../test-design/](../test-design/) | 要件・変更分析をもとにテスト設計を作成 |  