# CR-011 テスト実行結果

- 実行結果 ID: `TR-015`
- 実行日: 2027-01-02
- 変更要求 / Issue: `CR-011` / [#24](https://github.com/kamn-sap/web-app-qe-poc/issues/24)
- 環境・バージョン: Linux、Docker Compose、Node.js 26、Vitest 3.2.4、Playwright 1.56.1
- テスト設計: [TD-015](../test-design/cr-011-test-design.md)

| テスト ID (`TC-*`) | 状態（成功 / 失敗 / 未実行） | 実際の結果 | 証跡へのリンク |
| --- | --- | --- | --- |
| `TC-073` | 成功 | sort省略時はdesc、asc/descで作成日時順を返す。対象テストスイートで成功。 | [tr-015-api-log.txt](./tr-015-api-log.txt) |
| `TC-074` | 成功 | 無効値・複数指定は400で拒否する。対象テストスイートで成功。 | [tr-015-api-log.txt](./tr-015-api-log.txt) |
| `TC-075` | 成功 | createdAt欠落はepoch0として補われ、asc先頭・desc末尾になる。対象テストスイートで成功。 | [tr-015-api-log.txt](./tr-015-api-log.txt) |
| `TC-076` | 成功 | search・priority・sortのANDと所有者スコープを維持する。 | [tr-015-api-log.txt](./tr-015-api-log.txt) |
| `TC-077` | 成功 | Playwrightでasc/desc切替と選択状態が一覧へ反映された。 | [tr-015-log.txt](./tr-015-log.txt) |

## 検査

| 正確なコマンド / 確認内容 | 終了コード | 結果 | 出力 / 成果物 |
| --- | --- | --- | --- |
| `docker compose exec -T backend npm test -- task-priority.test.ts` | 0 | 成功、対象テストスイートが成功 | [tr-015-api-log.txt](./tr-015-api-log.txt) |
| `docker compose exec -T backend npm run typecheck` | 0 | 成功 | [tr-015-api-log.txt](./tr-015-api-log.txt) |
| `docker compose -f compose.yaml -f tests/e2e/compose.e2e.yaml run --rm e2e npm test -- -g "TC-077"` | 0 | 成功、1テストが成功 | [tr-015-log.txt](./tr-015-log.txt) |
| `docker compose exec -T backend npm test` | 1 | 全28テスト中22成功・6失敗。CR-011対象は成功した。 | [tr-015-full-suite-log.txt](./tr-015-full-suite-log.txt) |

## 失敗・差異・未検証の範囲

- 全バックエンドスイートでは、既存のS3/SQS実連携テスト6件が環境依存により失敗した。
- 失敗内容は real S3 upload と SQS queue/DLQ設定で、TC-073〜TC-076およびTC-077の対象検査には影響がない。
- 未検証: AWS Emulator実S3/SQSの実連携に依存する既存テストは、今回のCompose実行環境で資格情報・接続を確立できなかったため失敗として記録した。
