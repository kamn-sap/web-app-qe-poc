# 🧪 Web Application Quality Engineering PoC  
  
> 📖 **このリポジトリは何？**  
> 既存システムの仕様を起点に、**変更要求 → テスト設計 → 実装 → 検証 → PR作成** までを AI（GitHub Copilot）が支援し、**人間のレビューで品質を保証する**仕組みを検証する PoC です。  
> 全体方針とフェーズの詳細は 📋 [plan.md](./plan.md) を参照してください。  
  
## 🗺️ このドキュメントの読み方  
  
| 読みたい人 | 読むセクション |  
|---|---|  
| 🔰 初めて触る人 | 「📦 現在の状態」→「🚀 起動と検証」 |  
| 🛠️ 開発に参加する人 | 「📚 開発時の参照先」→「🔄 改善サイクル」 |  
| 🔍 成果物を追いたい人 | 「🏷️ 成果物 ID」 |  
  
## 📦 現在の状態  
  
✅ **Phase 1 完了**：タスク管理 Web アプリ v1.0 を実装済みです。  
  
| コンポーネント | 状態 | 起動方法 |  
|---|---|---|  
| 🖥️ アプリ本体（Frontend/Backend） | ✅ 動作可能 | Docker Compose |  
| 🗄️ DynamoDB Local | ✅ 動作可能 | Docker Compose（AWS 公式） |  
| ☁️ AWS Emulator（S3/SQS） | ✅ 動作可能 | Docker Compose（Dockerfile ビルド） |  
  
📄 S3/SQS の実連携・worker 処理・依存サービス停止時の挙動は [TR-003](./docs/operations/aws-emulator-f009-f010-test-results.md) に記録しています。  
⚠️ 仕様上の未決定事項は、各変更分析と PR に記録して残します。  
  
## 🚀 Phase 1 の起動と検証  
  
### 前提条件  
  
- 🐳 Docker と Docker Compose がインストールされていること  
  
### 起動手順  
  
リポジトリルートで、上から順に実行します。  
  
```sh  
# 1️⃣ 全コンテナをビルドして起動  
docker compose up --build -d  
  
# 2️⃣ テストデータを投入  
docker compose exec backend npm run seed  
  
# 3️⃣ テストを実行  
docker compose run --rm backend npm test  
  
# 4️⃣ API の疎通確認（スモークテスト）  
docker compose exec backend npm run smoke:api  
```  
  
### ☁️ AWS Emulator について  
  
| 項目 | 内容 |  
|---|---|  
| 🪣 S3 バケット | `task-attachments`（起動時に自動作成） |  
| 📨 SQS キュー | `task-created-events`（起動時に自動作成） |  
| ⚠️ 注意 | リソースは**メモリ上**にあり、Emulator 再起動で消えます |  
  
### 🧯 S3/SQS 停止時の動作確認  
  
通常の smoke 完了後に、次の手順で確認します。  
  
```mermaid  
flowchart LR  
    A["1️⃣ Emulator 停止"] --> B["2️⃣ smoke 実行<br/>upload=503 / event=failed を確認"]  
    B --> C["3️⃣ Compose 全体を再作成<br/>新しい credential と CA を読み込む"]  
```  
  
```sh  
docker compose stop aws-emulator  
docker compose exec backend env EXPECT_EMULATOR_UNAVAILABLE=1 npm run smoke:api  
docker compose up --build -d --force-recreate  
```  
  
📚 詳細な構成と検証範囲：  
  
| ドキュメント | 内容 |  
|---|---|  
| [AWS 連携仕様](./docs/architecture/aws-integration-v1.0.md) | S3/SQS 連携の設計 |  
| [TD-003](./docs/test-design/aws-emulator-f009-f010-test-design.md) | テスト設計 |  
| [TR-003](./docs/operations/aws-emulator-f009-f010-test-results.md) | テスト結果 |  
  
## 📚 開発時の参照先  
  
| 参照先 | 用途 |  
|---|---|  
| 📏 [Copilot instructions](./.github/copilot-instructions.md) | リポジトリ全体の開発・品質ルール |  
| 🧰 [.github/skills/](./.github/skills/) | 作業ごとの Copilot 手順 |  
| 📝 [Issue テンプレート](./.github/ISSUE_TEMPLATE/change-request.yml) | 改修要求の起票 |  
| 🔀 [PR テンプレート](./.github/PULL_REQUEST_TEMPLATE.md) | 変更と検証結果のレビュー |  
| 📐 [templates/](./templates/) | 仕様・テスト・運用成果物のひな型 |  
  
## 🔄 改善サイクル  
  
```mermaid  
flowchart TD  
    A["📝 1. 変更要求と受入条件を Issue に記録"] --> B["🔍 2. 要件・仕様との差分と影響範囲を分析"]  
    B --> C["🧪 3. 実装前にテスト設計を作成<br/>要件・品質観点との対応を記録"]  
    C --> D["💻 4. 実装とテスト<br/>結果と証跡を PR に添付"]  
    D --> E["👀 5. 人間が PR をレビュー<br/>承認後にマージ"]  
    E --> F{"📄 仕様が変わる？"}  
    F -->|はい| G["6. 仕様書と関連成果物を更新"]  
    F -->|いいえ| H["✅ 完了"]  
    G --> H  
```  
  
### ⚠️ 守るべきルール  
  
| 🚫 禁止事項 | 理由 |  
|---|---|  
| 仕様が曖昧なまま推測で振る舞いを確定する | 確認事項と影響を記録して残すこと |  
| 失敗したテストを削除・スキップする | テストの失敗を隠すことになるため |  
| 期待結果を実装に合わせて変更する | テストが品質保証の意味を失うため |  
  
## 🏷️ 成果物 ID  
  
変更要求から実行結果まで追跡できるよう、成果物ごとに ID を付けます。**ID は各成果物内で一意**にしてください。  
  
| ID プレフィックス | 成果物 | 例 |  
|---|---|---|  
| `REQ-*` | 📋 要件 | `REQ-001` |  
| `FUNC-*` | ⚙️ 機能 | `FUNC-001` |  
| `QV-*` | 🎯 品質観点 | `QV-001` |  
| `TD-*` | 🧪 テスト設計 | `TD-001` |  
| `TC-*` | ✅ テスト項目 | `TC-001` |  
| `TR-*` | 📊 実行結果 | `TR-001` |  
  
```mermaid  
flowchart LR  
    REQ["📋 REQ"] --> FUNC["⚙️ FUNC"] --> QV["🎯 QV"] --> TD["🧪 TD"] --> TC["✅ TC"] --> TR["📊 TR"]  
```  
  
## ⏭️ 次のフェーズ  
  
Phase 1 に着手する前に、以下を決定し、対応する成果物をレビューしてください。  
  
- 🛠️ アプリの技術スタック  
- 📋 v1.0 の要件・機能仕様  
- ☁️ AWS 連携方式  
  
詳細は 📋 [plan.md](./plan.md) を参照してください。  