# CR-005 テスト実行結果

- 結果 ID: `TR-009`
- 実行日: 2026-12-29
- 変更要求: [CR-005](../requirements/change-analysis-cr-005.md)
- テスト設計: [TD-009](../test-design/cr-005-test-design.md)
- QV 確認チェックリスト: [未カバー品質観点の確認](./qv-uncovered-review-checklist.md)
- 実装コミット: `3e84a3e`（認証契約テスト。文書/Pages は本 PR ブランチの後続コミット）
- PR CI 確認 head: `a18b40e`
- ステータス: ローカル検証と PR build/test CI 成功。Pages の本番デプロイは未実施（PR 時は意図的に deploy job を skip）。

## テスト環境

- Linux、Docker Compose v5.1.4、Docker Engine 29.6.0。
- Backend Vitest は Docker Compose の Backend コンテナで実行。
- Compose 構成・Backend / Frontend イメージはプロジェクトの既存 Dockerfile からビルド。
- Pages 静的チェックは Python 3 標準ライブラリを使用。描画確認は既存の Playwright Chromium コンテナからローカル HTTP サーバーへアクセス。
- 自動テストに本番資格情報や追加サービスは使用しない。

## テストケース結果

| テスト ID (`TC-*`) | 状態 | 実結果 | 証跡 |
|---|---|---|---|
| `TC-051` | ✅ 合格 | login は204、応答本文なし。セッションCookieに `HttpOnly` と `SameSite=Strict` を確認。 | Backend `auth.test.ts` |
| `TC-052` | ✅ 合格 | Cookie値を改変した `/api/auth/me` は401。OpenAPI の Unauthorized エラー形状を確認し、ユーザー情報は返らない。 | Backend `auth.test.ts` |
| `TC-053` | ✅ 合格 | Compose 設定検証、および Backend / Frontend イメージのビルドが成功。 | Docker Compose 出力 |
| `TC-054` | ✅ 合格 | Pages 内の45個のリンクは `blob/main` 形式でローカルファイルに対応。Mermaid CDN と描画 hook を検出。Chromium で Mermaid SVG 1件を描画。 | `python3 scripts/check-pages.py`、Playwright Chromium |

## 実行コマンドと結果

| 正確なコマンド / 確認 | 終了コード | 結果 |
|---|---:|---|
| `docker compose run --build --rm backend npm run typecheck` | 0 | Backend TypeScript 型検査成功。 |
| `docker compose run --build --rm backend npm test -- test/auth.test.ts` | 0 | Vitest 1ファイル4/4合格。既存 TC-002 / TC-009 を含む。TC-009 の依存障害ログは期待されたテスト出力で、テスト失敗ではない。 |
| `docker compose config --quiet` | 0 | Compose 設定 valid。 |
| `docker compose build backend frontend` | 0 | Backend / Frontend イメージのビルド成功。 |
| `python3 scripts/check-pages.py` | 0 | 45リンク、GitHub `blob/main` URL、ローカル対象ファイル、Mermaid CDN/描画 hook を確認。 |
| `python3 -m http.server 8765 --bind 0.0.0.0 --directory site` と `curl --fail --silent --show-error http://127.0.0.1:8765/ \| head -n 8` | 0 | ローカル静的ページが HTTP 応答。 |
| `docker run --rm --network host --entrypoint node web-app-qe-poc-e2e --input-type=module -e 'import { chromium } from "playwright"; const browser = await chromium.launch({ headless: true }); const page = await browser.newPage(); const errors = []; page.on("console", message => { if (message.type() === "error") errors.push(message.text()); }); await page.goto("http://127.0.0.1:8765/", { waitUntil: "networkidle" }); await page.waitForFunction(() => document.querySelector("pre.mermaid svg"), null, { timeout: 20000 }); console.log(JSON.stringify({ title: await page.title(), linkCount: await page.locator("a[href^=\"https://github.com/kamn-sap/web-app-qe-poc/blob/main/\"]").count(), renderedSvg: await page.locator("pre.mermaid svg").count(), errors })); await browser.close();'` | 0 | Chromium の title は PoC 名、45件のGitHubリンク、`pre.mermaid svg` 1件を確認。console error なし。 |
| `git diff --check` | 0 | 対象差分の whitespace 検査成功。 |
| [GitHub Actions `test`](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52421442559) | 0 | PR head `a18b40e` で成功（3分39秒）。 |
| [GitHub Actions `Markdown links`](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52421442301) | 0 | PR head `a18b40e` で成功（9秒）。 |
| [GitHub Pages workflow `build`](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52421442466) | 0 | PR head `a18b40e` で build 成功（6秒）。PR 用に `deploy` job は skip。 |
| Pages 公開 URL | 未実行 | `main` へのマージ後の GitHub Actions deployment でのみ確認可能。 |

## 失敗・逸脱・未検証事項

- GitHub Pages 本番環境は未デプロイ。マージ後、`GitHub Pages` workflow の `deploy` job が成功し、`https://kamn-sap.github.io/web-app-qe-poc/` を開けることを確認する。
- PR 時のテストは `.github/workflows/pages.yml` の build のみを実行し、`deploy` job は `push` かつ `refs/heads/main` に限定。
- `blob/main` の新規成果物リンクはマージ後に `main` から解決可能になる。ローカルの全ターゲット存在は TC-054 で確認した。
- Mermaid は CDN 配信に依存する。オフライン時や CDN 障害時の描画は未検証。
- `QV-025` のテストは v1.0 の認証Cookie契約に限定し、本番認証基盤、通信経路、トークン有効期限、暗号方式、セキュリティヘッダーの未承認要件を検証・追加していない。
- `QV-034` は Compose 設定とコンテナビルドまでの部分確認。導入後の更新・アンインストールや本番デプロイは未実施。
- UI 利用者評価、正式なアクセシビリティ適合、脅威分析、性能/容量/可用性目標、監査・安全性要件は未検証または PoC スコープ外。根拠と確認事項はチェックリストに記録した。
