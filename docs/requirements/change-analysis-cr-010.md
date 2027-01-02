# 変更分析

- 変更要求 ID: `CR-010`
- 起点 Issue: [#22](https://github.com/kamn-sap/web-app-qe-poc/issues/22)
- Issue 内記載の変更要求 ID: `CR-008`
- 依頼者: User
- 日付: 2027-01-02
- 状態: 草案 — 人間レビュー前
- テスト設計: [TD-014](../test-design/cr-010-test-design.md)

## 背景と課題

Copilot coding agent に Issue をアサインして自律的に PR を作成する運用では、検証環境のセットアップ手順をエージェントが再現できる必要がある。現状は `.github/workflows/copilot-setup-steps.yml` がなく、Compose スタック、AWS Emulator の healthcheck、AWS Emulator 初期化、テストデータ投入、API smoke の順序と検証方法が定義されていない。

## 変更内容と受入基準

- `.github/workflows/copilot-setup-steps.yml` を新規作成する。
- job 名を `copilot-setup-steps` とする。
- `workflow_dispatch`、`push`、`pull_request` のトリガーを定義し、`push` と `pull_request` はセットアップに影響するパスに限定する。
- ワークフローで `docker compose up --build -d` を実行し、Compose の依存関係により AWS Emulator の healthcheck と初期化完了を待つ。
- ワークフローで `docker compose exec -T backend npm run seed` と `docker compose exec -T backend npm run smoke:api` を実行する。
- セットアップ後、backend の `npm test` と `npm run typecheck` を実行できる状態を維持する。
- `tests/e2e/compose.e2e.yaml` をセットアップワークフローに含めない。

受入基準は Issue #22 を正とする。

## トレーサビリティと影響

- 関連要件 (`REQ-*`): 該当なし。アプリケーションの画面・API・データ・業務振る舞いは変更しない。
- 関連機能 (`FUNC-*`): 該当なし。既存アプリケーション機能は変更しない。
- 影響を受ける仕様: `.github/workflows/copilot-setup-steps.yml` と Copilot coding agent の環境セットアップ手順。
- 該当する品質観点 (`QV-*`): `QV-029`（分析可能性）、`QV-030`（変更容易性）、`QV-031`（テスト容易性）。
- 回帰確認領域: workflow の構文とジョブ名、トリガー条件、Compose 起動順、seed、API smoke、backend テスト実行の再現性、E2E Compose の除外。

## 未解決の質問と制約

| 質問・制約 | 未解決の場合の影響 | 判断・担当者 |
| --- | --- | --- |
| コーディング agent の setup 実行時間上限内に初回 Docker ビルドが収まるか不明。 | 初回ビルドが上限を超える場合、GHCR 等への事前公開が別途必要になる。 | 人間レビュー。実際の GitHub Actions 実行時間を確認 |
| setup 完了後にエージェントが実行すべき検査コマンドを instructions または skill に追記するか。 | 本変更ではワークフローの実行可能状態を確保し、検査コマンドは既存 README と workflow の運用を参照する。 | Issue #22 のスコープ外。人間レビュー |
| Issue本文の `CR-008` は既存の Issue #18 / CR-008 と重複するため、この作業は issue 番号を正とし `CR-010` を採用する。 | Issue本文との表示上の差異は人間レビューで解消する必要がある。 | 人間レビュー |

## 検証方針

- 実装前に [TD-014](../test-design/cr-010-test-design.md) と TC-070〜TC-072 を記録する。
- GitHub Actions workflow の静的検査でジョブ名、トリガー、Compose コマンド、E2E Compose の除外を確認する。
- ローカル環境で Docker Compose を起動し、seed、API smoke、backend npm test / typecheck を検証する。
- この環境で Actions を実行できない場合、GitHub Actions 実行と初回ビルド時間の検証は未実行として記録する。
