# 🏗️ architecture/ — アーキテクチャ・技術仕様  
  
> 🎯 **このディレクトリの目的**  
> アーキテクチャ、API、DB、AWS 連携の**承認済み技術仕様**を管理します。  
  
## 📖 ここを読むべき人  
  
| 読者 | 読むタイミング |  
|---|---|  
| 🔰 初めての人 | システム全体の構成を把握したいとき（まず `architecture-v1.0.md`） |  
| 💻 実装する人 | API・DB・AWS 連携の具体的な設計を確認するとき |  
| 🧪 テスト設計者 | 連携部分の異常系・障害時の振る舞いを確認するとき |  
  
## 📄 格納ファイル一覧  
  
| ファイル | 内容 |  
|---|---|  
| [architecture-v1.0.md](./architecture-v1.0.md) | システム全体構成 |  
| [api-specification-v1.0.yaml](./api-specification-v1.0.yaml) | API 仕様（OpenAPI） |  
| [database-design-v1.0.md](./database-design-v1.0.md) | DB 設計（DynamoDB） |  
| [aws-integration-v1.0.md](./aws-integration-v1.0.md) | S3/SQS 連携仕様 |  
  
## 🏷️ 格納ルール  
  
- v1.0 の各仕様を格納する  
- 対象要件（`REQ-*`）・機能（`FUNC-*`）と**相互に参照できる**ようにする  
  
## 🔗 関連ディレクトリ  
  
```mermaid  
flowchart LR  
    SPEC["⚙️ specifications<br/>FUNC-*"] --> ARCH["🏗️ architecture"]  
    ARCH --> TD["🧪 test-design<br/>TD-*"]  
```  
  
| ディレクトリ | 関係 |  
|---|---|  
| [../specifications/](../specifications/) | 技術仕様が実現する機能 |  
| [../test-design/](../test-design/) | AWS 連携のテスト設計（TD-003 など） |  
| [../operations/](../operations/) | 連携動作の検証結果（TR-003 など） |  