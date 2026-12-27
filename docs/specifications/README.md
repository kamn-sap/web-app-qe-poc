# ⚙️ specifications/ — 機能仕様書  
  
> 🎯 **このディレクトリの目的**  
> アプリケーションの**承認済み機能仕様書**を管理します。要件（`REQ-*`）を、画面・API・振る舞いレベルの機能（`FUNC-*`）に落とし込んだものです。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | アプリが「何をするか」を機能単位で知りたいとき |  
| 💻 実装する人 | 正常系・異常系の期待動作を確認するとき |  
| 🧪 テスト設計者 | 期待結果を仕様から導出するとき |  
  
## 📄 格納ファイル一覧  
  
| ファイル | 内容 |  
|---|---|  
| [functional-specifications-v1.0.md](./functional-specifications-v1.0.md) | v1.0 の機能仕様書（F001〜F010） |  
  
## 🏷️ 格納ルール  
  
- 機能には **`FUNC-*`** の ID を付与する  
- 各機能に**関連する要件 ID（`REQ-*`）を記録**し、要件との対応を追跡可能にする  
- 仕様変更を伴う改修では、実装と同じ PR で仕様書も更新する  
  
## 🔗 関連ディレクトリ  
  
```mermaid  
flowchart LR  
    REQ["📋 requirements<br/>REQ-*"] --> SPEC["⚙️ specifications<br/>FUNC-*"]  
    SPEC --> ARCH["🏗️ architecture"]  
    SPEC --> TD["🧪 test-design<br/>TD-*"]  
```  
  
| ディレクトリ | 関係 |  
|---|---|  
| [../requirements/](../requirements/) | 機能の根拠となる要件 |  
| [../architecture/](../architecture/) | 機能を実現する技術構成・API・DB |  
| [../test-design/](../test-design/) | 機能仕様から導出するテスト設計 |  