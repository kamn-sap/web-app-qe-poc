# Web Application Quality Engineering PoC

既存システムの仕様を起点に、変更要求からテスト設計・実装・検証・PR作成までを支援し、人間のレビューで品質を保証するための PoC です。全体方針とフェーズは [plan.md](./plan.md) を参照してください。

## 現在の状態

Phase 1 のタスク管理 Web アプリ v1.0 を実装し、AWS 公式 DynamoDB Local と AWS Emulator の S3/SQS を Docker Compose で起動できます。S3/SQS の実連携、worker 処理、依存サービス停止時の挙動は [TR-003](./docs/operations/aws-emulator-f009-f010-test-results.md) に記録します。仕様上の未決定事項は各変更分析と PR に残します。

## Phase 1 の起動と検証

Docker と Docker Compose を用意し、リポジトリルートで次を実行します。

```sh
docker compose up --build -d
docker compose exec backend npm run seed
docker compose run --rm backend npm test
docker compose exec backend npm run smoke:api
```

AWS Emulator は公式手順に従い Dockerfile からビルドします。起動時に S3 bucket `task-attachments` と SQS queue `task-created-events` を初期化します。Emulator の S3/SQS リソースはメモリ上にあり、Emulator 再起動で失われます。停止後は下記の `--force-recreate` で再初期化し、Backend/Worker に新しい credential と CA を読み込ませます。

S3/SQS の停止時動作は、通常の smoke 完了後に次の手順で確認します。停止中は添付 upload が `503`、タスク作成イベントが `failed` となることを確認します。Emulator を起動し直した後は Emulator の認証情報が更新されるため、Compose 全体を再作成して接続を再初期化します。

```sh
docker compose stop aws-emulator
docker compose exec backend env EXPECT_EMULATOR_UNAVAILABLE=1 npm run smoke:api
docker compose up --build -d --force-recreate
```

詳細な構成と検証範囲は [AWS 連携仕様](./docs/architecture/aws-integration-v1.0.md)、[TD-003](./docs/test-design/aws-emulator-f009-f010-test-design.md)、[TR-003](./docs/operations/aws-emulator-f009-f010-test-results.md) を参照してください。

## 開発時の参照先

- [Copilot instructions](./.github/copilot-instructions.md): リポジトリ全体の開発・品質ルール
- [.github/skills/](./.github/skills/): 作業ごとの Copilot 手順
- [Issue テンプレート](./.github/ISSUE_TEMPLATE/change-request.yml): 改修要求の起票
- [PR テンプレート](./.github/PULL_REQUEST_TEMPLATE.md): 変更と検証結果のレビュー
- [templates/](./templates/): 仕様・テスト・運用成果物のひな型

## 改善サイクル

1. 変更要求と受入条件を Issue に記録する。
2. 要件・仕様との差分と影響範囲を分析する。
3. 実装前にテスト設計を作成し、要件・品質観点との対応を記録する。
4. 実装とテストを行い、テスト結果と証跡を PR に添付する。
5. 人間が PR をレビューし、承認後にマージする。
6. 仕様が変わる場合は仕様書と関連成果物を更新する。

仕様が曖昧な場合は、推測で振る舞いを確定せず、確認事項と影響を記録してください。テストの失敗を隠すために、テストを削除・スキップしたり期待結果を実装に合わせたりしてはいけません。

## 成果物 ID

要件 `REQ-*`、機能 `FUNC-*`、品質観点 `QV-*`、テスト設計 `TD-*`、テスト項目 `TC-*`、実行結果 `TR-*` を使い、変更要求から実行結果まで追跡できるようにします。ID は各成果物内で一意にしてください。

## 次のフェーズ

Phase 1 に着手する前に、アプリの技術スタック、v1.0 の要件・機能仕様、および AWS 連携方式を決定し、対応する成果物をレビューしてください。詳細は [plan.md](./plan.md) を参照してください。
