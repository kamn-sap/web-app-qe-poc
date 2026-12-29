# AWS Emulator F009/F010 テスト実行結果

- 実行 ID: `TR-003`
- 実行日: 2026-12-27
- 変更要求 / PR: `AWS-EMULATOR-F009-F010` / [#3](https://github.com/kamn-sap/web-app-qe-poc/pull/3)
- テスト設計: [TD-003](../test-design/aws-emulator-f009-f010-test-design.md)
- 基準実行記録: [TR-002](./phase1-test-results.md) (過去の記録。このレポートに後続の F009/F010 結果を追加)
- 要件 / 機能: `REQ-002`、`REQ-005`、`REQ-006`、`REQ-007`、`FUNC-004`、`FUNC-006`、`FUNC-009`、`FUNC-010`
- 検証した source commit: [`f2b49f8a516929a0adf7cceaf9a83d1089874bd7`](https://github.com/kamn-sap/web-app-qe-poc/commit/f2b49f8a516929a0adf7cceaf9a83d1089874bd7)
- 環境: Linux、Docker Compose `2.40.3+ds1-0ubuntu1`、Node.js `v26.15.0`、AWS Emulator package `1.0.1405-1.x86_64` (upstream commit `b312b609ac38acca148809c90535b4408e5b9e99`)、Vitest `3.2.4`、Vite `6.3.5`。

| テスト ID (`TC-*`) | 状態 | 実際の結果 | 証跡 |
| --- | --- | --- | --- |
| `TC-012` | 成功 | Compose 設定は有効。Frontend、backend、worker、DynamoDB Local、AWS Emulator が起動した。initializer が `task-attachments` と `task-created-events` を作成し、後続の API 結合テストと smoke で両 resource を正常に使用した。`--force-recreate` で再起動しても初期化が完了した。 | 以下の command、`docker compose ps`、backend/S3/SQS 結合テスト |
| `TC-013` | 成功 | 10 MiB + 1 byte の upload は `400` で拒否され、有効な添付 2 件を upload、バイト列を完全一致で読み戻し、削除した。Vitest 結合テストでメタデータ削除と削除後 `404` を確認した。smoke でも S3 upload/download/delete を確認した。 | `docker compose run --rm backend npm test`、`docker compose exec backend npm run smoke:api` |
| `TC-014` | 成功 | タスク作成 message が worker により処理され、期限付きポーリングで API が `processed` を返した。 | Vitest 結合テストと成功した API smoke |
| `TC-015` | 成功 | `aws-emulator` のみ停止した状態でも backend に到達できた。S3 upload は `503` を返し、添付メタデータは追加されなかった。 | 以下の emulator 停止 smoke command、Vitest 障害テスト |
| `TC-016` | 成功 | `aws-emulator` 停止中もタスク作成は成功し、イベント状態は `failed` になった。smoke で S3 `503` 経路も確認した。 | 以下の emulator 停止 smoke command、queue 不在時の Vitest test |
| `TC-017` | 成功 | Backend typecheck、Vitest 8 tests (3 files)、frontend production build、API smoke が成功した。テストの skip や削除はない。 | 以下の command |

## 検査

以下の全コマンドは検証対象 source commit `f2b49f8a516929a0adf7cceaf9a83d1089874bd7` に対して実行し、終了コードはすべて `0`。

| 正確なコマンド / 検査 | 終了 status | 結果 |
| --- | --- | --- |
| `docker compose config --quiet` | 0 | Compose 設定は有効 |
| `docker compose up --build -d` | 0 | service が build・起動し、AWS Emulator の health check と resource 初期化が完了 |
| `docker compose run --rm backend npm run typecheck` | 0 | TypeScript 検査が成功 |
| `docker compose run --rm backend npm test` | 0 | Vitest: 3 test files、8 tests が成功 |
| `docker compose run --rm --no-deps frontend npm run build` | 0 | TypeScript build と Vite production build が成功 |
| `docker compose exec backend npm run smoke:api` | 0 | Login、validation、task CRUD、search、`processed` event、S3 upload/download/delete、logout が成功 |
| `docker compose stop aws-emulator` | 0 | Emulator を停止。backend と DynamoDB は稼働継続 |
| `curl -fsS http://localhost:3000/api/health` | 0 | Backend health は `200` / `{"status":"ok"}` のまま |
| `docker compose exec backend env EXPECT_EMULATOR_UNAVAILABLE=1 npm run smoke:api` | 0 | Task event が `failed` になり、添付 upload は `503` を返し、smoke が成功 |
| `docker compose up --build -d --force-recreate` | 0 | service が復旧し、credential/CA の更新後に emulator health check と初期化が完了 |
| `docker compose exec backend npm run smoke:api` | 0 | 復旧後の S3/SQS smoke が成功 |
| `docker compose exec aws-emulator rpm -q aws-emulator` | 0 | `aws-emulator-1.0.1405-1.x86_64` |
| `git diff --check` | 0 | 実装 commit 前に whitespace error なし |

## 失敗、差異、未検証範囲

- 初回の初期化は、initializer が queue を作る前に共有 config wrapper が SQS queue URL を要求したため失敗した。initializer を専用 mode で実行し、backend/worker 起動前に queue を作成して URL を書き込むよう変更した。その後の Compose 初期化と結合検査は成功した。
- 初期の worker 実行で `SQSClient` import の不足が判明した。import を追加し、その後 typecheck/Vitest が成功した。
- emulator certificate は Compose service DNS name ではなく `localhost`/loopback 向けに発行される。network namespace を共有する方式では emulator 停止時に API へ到達できなくなった。最終 Compose network では API を独立させ、既存 AWS SDK endpoint injection を維持し、emulator CA を信頼し、certificate/hostname 検証を無効にせず TLS SNI を `localhost` に設定した。実際の emulator 停止検査は成功した。
- emulator 停止中の smoke では、正常停止時に emulator が CA file を削除するため Node が mount 済み CA file 不在の warning を出した。この一回の smoke は停止動作を確認して終了コード `0` で完了した。Compose 全体の再作成で CA が再生成され、通常の smoke 成功経路も復旧した。
- image build では Docker Buildx が利用できないという非致命的 warning が出た。RPM install でも非致命的 `NOKEY` warning が出た。image build、service 起動、テストは成功した。
- 未実行: browser E2E、性能/負荷、AWS IAM policy/セキュリティ検証、実行した操作を超える AWS と emulator の忠実性比較。AWS Emulator の文書はセキュリティテストを対象外とし、v1.0 にもこれらの受入基準はない。
- 未決事項: emulator release の厳密な pinning (現状は公式 guide の `LTS/latest` を使用)、SQS 再試行/DLQ/冪等性/visibility-timeout の方針、S3/DynamoDB 部分成功時の回復/補償。検証済みとは主張しない。
