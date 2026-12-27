# Phase 1 変更分析

- 変更 ID: `PHASE1-V1.0`
- 依頼: タスク管理 Web アプリ v1.0 と仕様書群の作成
- 日付: 2026-12-27
- 状態: Draft
- 要件: [requirements-v1.0.md](./requirements-v1.0.md)
- 機能仕様: [functional-specifications-v1.0.md](../specifications/functional-specifications-v1.0.md)
- テスト設計: [TD-002](../test-design/v1.0-test-design.md)
- PR: [#2](https://github.com/kamn-sap/web-app-qe-poc/pull/2)（Draft）

> 履歴スナップショット: 以下の S3/SQS 未確認事項は PR #2 時点の記録です。現在の対応状況は [AWS Emulator 変更分析](./change-analysis-aws-emulator-f009-f010.md) と [TR-003](../operations/aws-emulator-f009-f010-test-results.md) を参照してください。PR #2 の当時の判断・結果は変更しません。

## 背景と変更

Phase 0 ではアプリの技術・要件・AWS 連携方式が未確定だった。本依頼でスタック、F001〜F010、データ所有者制約、Compose、仕様書・テスト設計・実行記録の作成が指定された。Phase 1 の文書は人間レビュー前の Draft とする。

作業依頼者は次の v1.0 暫定値を承認した: タイトル1〜120文字、説明は任意で最大2,000文字、タイトル・説明の大文字小文字を区別しない部分一致検索、seed 資格情報は環境変数で供給、タスクごとに複数添付可、各添付最大10 MiB・形式制限なし、作成イベントをワーカーが処理して処理済み状態を API から参照可能。

## 受入条件

| ID | 条件 | 成果物 |
| --- | --- | --- |
| AC-001 | REQ-001〜REQ-009 と FUNC-001〜FUNC-010 を相互参照できる。 | 要件・機能仕様 |
| AC-002 | API、アーキテクチャ、DynamoDB キー/GSI、AWS 連携名とエラー条件を明記する。 | Architecture 配下仕様 |
| AC-003 | TD-002 が正常系、異常系、認可、AWS 障害時を REQ/FUNC/QV/TC と対応付け、実装前に作成される。 | test-design |
| AC-004 | Docker Compose の再現手順と実行済み/未実行項目を TR-002 に記録する。 | operations |
| AC-005 | AWS 公式 S3/SQS ローカルエミュレーターが利用できない場合、代替を推測・採用せず PR の未決定事項として残す。 | AWS 連携仕様・PR |
| AC-006 | 人間のレビュー前にマージしない。 | PR |

## トレーサビリティと影響

- 要件: `REQ-001`〜`REQ-009`
- 機能: `FUNC-001`〜`FUNC-010`
- 品質観点: `QV-001`、`QV-002`、`QV-008`、`QV-011`、`QV-012`、`QV-017`、`QV-019`、`QV-021`、`QV-022`、`QV-029`、`QV-031`
- 対象仕様: v1.0 requirements、functional specifications、architecture、OpenAPI、database design、AWS integration、test design
- 回帰領域: 認証 cookie、利用者別アクセス制御、入力検証、DynamoDB データ整合性、AWS 連携エラー、Compose 起動・seed

## 既存方針との整合・差分

- [plan.md](../../plan.md) は Phase 1 の候補として Spring Boot、PostgreSQL、LocalStack 等を記載する一方、AWS Emulator を選定前としている。本依頼で指定された Node.js 26、DynamoDB Local、LocalStack 不使用を v1.0 の制約として優先する。既存 plan は編集しない。
- 既存 v1.0 の要件・機能・API・データ・AWS 仕様はない。既存ファイルは削除・上書きしない。
- 既存品質観点 [quality-viewpoints.yaml](../quality-model/quality-viewpoints.yaml) の `QV-*` を使用し、新しい品質 ID は作らない。

## 未決定事項と制約

| 問い / 制約 | 未解決の場合の影響 | 状態 |
| --- | --- | --- |
| AWS 公式ローカルエミュレーターの S3 互換・SQS 互換サービス可否 | F009/F010 と全サービス Compose 起動の完了判断ができない。 | 未確認。AWS 公式 DynamoDB Local 文書は DynamoDB Local を説明するが、S3/SQS のローカルエミュレーターを確認できていない。 |
| S3/SQS が利用できない場合の代替または機能保留 | 添付と非同期シナリオの実行可能性が決まらない。 | 依頼者の承認待ち。代替を選定しない。 |
| 外部接続の信頼性・再試行・重複イベントの業務要件 | AWS 障害時の回復保証とワーカー再処理仕様が限定される。 | v1.0 の業務保証としては未定義。 |

## 検証方針

- `TD-002` の TC-001〜TC-011 を実行する。
- DynamoDB Local を含む Compose 起動、認証・CRUD・検索・入力制約・seed を検証する。
- S3/SQS の接続先が確定しない限り、F009/F010 の AWS 結合動作を pass と記録しない。
- 実行コマンド・終了状態・未実行条件を [TR-002](../operations/phase1-test-results.md) に残す。
