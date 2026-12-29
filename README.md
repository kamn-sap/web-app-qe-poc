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
  
v1.0.0 のベースラインは確定済みです。Phase 4 の改善サイクル3件を完了し、Phase 5 の運用評価レポートを作成しました。Phase 5 は人間レビューと未決定事項の判断が残っているため進行中です。

| Phase | 状態 | 根拠 |
|---|---|---|
| Phase 0 — プロジェクト基盤 | ✅ 完了 | Instructions、Skills、Templates を整備 |
| Phase 1 — アプリ v1.0 | ✅ 完了 | `v1.0.0` タグでベースライン確定 |
| Phase 2 — 品質観点 | ✅ 完了 | 40副特性の品質観点マスターを管理 |
| Phase 3 — テスト基盤 | ✅ 完了 | Docker Compose、Playwright、CI を整備 |
| Phase 4 — 改善サイクル | ✅ 完了 | 優先度、添付制限、SQS 信頼性の3サイクルを実施 |
| Phase 5 — 仮運用・評価 | 🚧 進行中 | 運用評価レポート作成済み、人間レビュー待ち |

📄 [Phase 5 運用評価レポート](./docs/operations/operations-evaluation-v1.md) と [TR-003](./docs/operations/aws-emulator-f009-f010-test-results.md) に検証結果を記録しています。
⚠️ 仕様上の未決定事項は、各変更分析と PR に記録して残します。  
  
### 🧱 現行構成
  
| コンポーネント | 構成 |
|---|---|
| 🖥️ Frontend | React / TypeScript / Vite |
| ⚙️ Backend / Worker | Node.js 26 / TypeScript |
| 🗄️ データベース | DynamoDB Local |
| ☁️ AWS 連携 | AWS Emulator（S3 / SQS 互換） |
| 🐳 実行環境 | Docker Compose（ホストへの Node.js インストール不要） |
| 🎭 E2E | Playwright（Chromium を含むコンテナ） |
  
## 🚀 起動と検証
  
### 前提条件
  
- 🐳 Docker と Docker Compose が利用できること。Node.js や Playwright のホストインストールは不要です。
  
### 起動手順

リポジトリルートで実行します。

```sh
# 1️⃣ アプリ、DynamoDB Local、AWS Emulator をビルドして起動
docker compose up --build -d  

# 2️⃣ テストデータを投入
docker compose exec backend npm run seed  

# 3️⃣ Backend の Vitest と型検査を実行
docker compose run --rm backend npm test  
docker compose run --rm backend npm run typecheck

# 4️⃣ API の疎通確認（スモークテスト）
docker compose exec backend npm run smoke:api  
```  
  
### 🎭 Playwright E2E

Backend と Frontend が起動した状態で、リポジトリルートから実行します。Playwright と Chromium は E2E コンテナ内で利用します。

```sh
# E2E の型検査とテスト
docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm --no-deps e2e npm run typecheck
docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm --no-deps e2e npm test

# 任意: 全テストの動画を保存
docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm --no-deps -e E2E_VIDEO=on e2e
```

テスト結果と証跡は `tests/e2e/artifacts/` に保存されます。既定では失敗時のみ動画を保持し、`E2E_VIDEO=on` の場合は全テストを録画します。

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
  
現在は Phase 5 の評価と人間レビューの段階です。次の判断が必要な品質課題は、[運用評価レポート](./docs/operations/operations-evaluation-v1.md)に未決定事項として記録しています。
  
- ⏱️ 性能目標・負荷条件と追加計測の要否
- ♿ アクセシビリティの対象環境と手動確認範囲
- 🔐 セキュリティ、監査、ブラウザー対応の評価範囲
- 👀 v1.0 仕様・実装・テストと Phase 5 評価の人間レビュー
  
詳細は 📋 [plan.md](./plan.md) と [運用評価レポート](./docs/operations/operations-evaluation-v1.md) を参照してください。
