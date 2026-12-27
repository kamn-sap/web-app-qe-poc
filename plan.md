Kazさん、追加いただいた5点を踏まえると、今回のPoCは**「既存システムの仕様を起点に、GitHub Copilotが変更要求からテスト設計、実装、検証、PR作成までを担当し、人間のレビューによって品質を保証する基盤」**として設計するのが適切です。

特に、v1.0を先に確定し、その後は変更要求に基づいて改善するという順序が重要です。最初からすべてをAIに同時生成させると、仕様とテストの正しさを判断する基準が曖昧になります。

以下をCopilot向けの実装計画案とします。

Web Application Quality Engineering PoC
GitHub Copilot Implementation Plan v0.1
1. プロジェクト目標

以下を満たす検証基盤を構築する。

AWSエミュレーターと連携するWebアプリv1.0を用意する。
v1.0の要件定義書・機能仕様書を確定する。
ISO/IEC 25010:2023を基にテスト観点を体系化する。
変更要求からテスト設計、実装、テスト、PR作成までをCopilotが支援する。
人間によるレビュー・承認を必須とする。
仮運用を通じて品質・再現性・保守性を評価する。

PoCの成功条件は、アプリの完成ではなく、変更要求を起点とした品質保証サイクルが継続可能であること。

2. アーキテクチャ方針
アプリケーション構成
レイヤー	採用候補
Frontend	React + TypeScript
Backend	Spring Boot
Database	PostgreSQL
AWS Emulator	LocalStack等
AWS連携	S3、SQS
E2E	Playwright
APIテスト	Playwright
環境構築	Docker Compose
CI	GitHub Actions
AI開発	GitHub Copilot
課題管理	GitHub Issues
レビュー	GitHub Pull Requests

AWS連携は次の2機能を推奨します。

S3：タスクへのファイル添付
SQS：タスク登録時の非同期イベント処理

これにより、通常のWebアプリだけでは検証しにくい非同期処理やAWSサービス障害もテストできます。

AWS Emulatorの選定について

LocalStackは候補ですが、現在のライセンス体系では商用利用向けプランと非商用向けHobbyプランが区別されています。無料・OSS中心という方針を守るため、採用前に利用条件を確認します。

代替候補として、S3互換のMinIOやSQS互換のElasticMQなどを比較し、AWS互換性・OSSライセンス・CI実行可能性を評価します。

3. 開発フェーズ

今回は6段階に分けます。

Phase	名称	主な成果物
0	プロジェクト基盤整備	Copilot Instructions、Skills、Templates
1	ターゲットアプリv1.0	アプリ、要件定義書、機能仕様書
2	テスト観点整備	ISO品質モデル、テスト観点一覧
3	テスト基盤構築	Docker、Playwright、CI
4	改善サイクル実装	Issue・PR・レビュー運用
5	仮運用・評価	改善履歴、評価レポート

重要な依存関係は次のとおりです。

Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5

各Phaseに完了条件を設け、前段階の成果物が未承認なら次へ進めない構成にします。

4. Phase 0：Copilot開発基盤

最初にCopilotが参照するルールを整備します。

推奨リポジトリ構成
web-quality-poc/
├── .github/
│   ├── copilot-instructions.md
│   ├── instructions/
│   ├── skills/
│   │   ├── requirements-analysis/
│   │   │   └── SKILL.md
│   │   ├── test-design/
│   │   │   └── SKILL.md
│   │   ├── implementation/
│   │   │   └── SKILL.md
│   │   ├── test-execution/
│   │   │   └── SKILL.md
│   │   ├── failure-analysis/
│   │   │   └── SKILL.md
│   │   └── pr-reporting/
│   │       └── SKILL.md
│   ├── ISSUE_TEMPLATE/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
├── docs/
│   ├── requirements/
│   ├── specifications/
│   ├── quality-model/
│   ├── test-design/
│   ├── architecture/
│   └── operations/
├── templates/
├── frontend/
├── backend/
├── tests/
│   ├── e2e/
│   ├── api/
│   ├── integration/
│   └── fixtures/
├── infrastructure/
├── compose.yaml
├── AGENTS.md
└── README.md


GitHub Copilotは、.github/skills/<skill-name>/SKILL.md形式のプロジェクトスキルに対応しています。

Skillsの責務
Skill	役割
requirements-analysis	改修要件の分析、仕様との差分抽出
test-design	ISO品質観点に基づくテスト設計
implementation	アプリ改修、テストコード作成
test-execution	テスト実行、証跡収集
failure-analysis	失敗原因の分析、修正提案
pr-reporting	PR説明、結果・品質レポート作成

Skillsは作業手順を定義し、Templatesは成果物の形式を統一します。

5. Phase 1：ターゲットWebアプリv1.0

タスク管理アプリを採用します。

v1.0の機能
ID	機能
F001	ログイン
F002	ログアウト
F003	タスク一覧
F004	タスク登録
F005	タスク編集
F006	タスク削除
F007	タスク検索
F008	入力検証
F009	ファイル添付（S3）
F010	非同期イベント処理（SQS）
必須成果物
requirements-v1.0.md
functional-specifications-v1.0.md
architecture-v1.0.md
api-specification-v1.0.yaml
database-design-v1.0.md
aws-integration-v1.0.md

それぞれに要件ID・機能IDを付与します。

v1.0が完成したら、仕様と動作をレビューし、Gitタグ v1.0.0 で基準状態を確定します。

以後、改修要求がない限り、v1.0の仕様をCopilotが勝手に変更してはいけません。

6. Phase 2：ISO/IEC 25010テスト観点

ISO/IEC 25010:2023は、製品品質を9つの品質特性と副特性に分類するモデルです。

今回は40副特性をマスターとして管理します。

品質特性	副特性数	Webアプリでの検証例
機能適合性	3	要件充足、計算・処理の正確性
性能効率性	3	応答時間、リソース使用
互換性	2	ブラウザ、外部サービス連携
インタラクション容易性	8	操作性、アクセシビリティ
信頼性	4	障害復旧、可用性
セキュリティ	6	認証、認可、データ保護
保守性	5	モジュール性、テスト容易性
柔軟性	4	環境適応、拡張
安全性	5	危険状態の回避など
合計	40	

分類は2023年版に基づきます。

テスト観点マスター

quality-viewpoints.yamlを作成します。

各観点には以下を定義します。

品質特性ID
副特性ID
Webアプリ向けの具体的な観点
検証方法
適用条件
優先度
自動化可否
合格基準
関連要件ID

40副特性すべてを管理しますが、すべてをE2Eテストで検証するわけではありません。

静的解析、APIテスト、負荷テスト、レビューなどを適切に使い分けます。

7. Phase 3：テスト基盤
テストレイヤー
レイヤー	内容
Unit	単体ロジック
Integration	DB・S3・SQS連携
API	API仕様、認証、異常系
E2E	画面からの業務操作
Non-functional	性能、セキュリティ等
基盤の必須機能
Docker Composeによる環境起動
テストデータの初期化
AWS Emulatorのリソース初期化
テスト実行環境の分離
スクリーンショット保存
Playwright Trace保存
JUnit XML出力
HTMLレポート生成
GitHub Actions連携
失敗時のログ収集

特にAWS連携テストでは、SQSの非同期処理を固定時間の待機で判定せず、期限付きポーリングなどで状態を確認します。

8. Phase 4：改善サイクル

Kazさんが指定した運用フローを、そのまま基盤の中心に据えます。

flowchart TD
    A["改修要件 Issue"] --> B["要件・仕様差分分析"]
    B --> C["ISO品質観点からテスト設計"]
    C --> D["実装・テスト項目作成"]
    D --> E["テスト実行"]
    E --> F["PR作成・結果レポート"]
    F --> G{"Kazさんのレビュー"}
    G -->|承認| H["マージ"]
    G -->|改善が必要| I["PR指摘"]
    I --> J["Copilot修正"]
    J --> E
    H --> K["成果物・仕様の更新"]
    K --> L["次の改修要件"]

Copilotに課すルール
改修要件から関連する仕様を特定する。
テスト設計を実装前に作成する。
ISO品質観点との対応を記録する。
テスト項目とコードを紐付ける。
テスト結果をPRへ添付する。
失敗したテストを無断で削除・スキップしない。
仕様変更を伴う場合は仕様書も更新する。
レビュー指摘への対応履歴を残す。
人間の承認なしにマージしない。

テスト設計段階での人間の承認は必須にせず、最終PRレビューでまとめて確認できる設計とします。ただし、仕様が曖昧な場合はCopilotが推測で確定せず、確認事項として残します。

9. 成果物テンプレート

最低限、次のテンプレートを作成します。

テンプレート	主な項目
改修要件	背景、変更内容、受入条件
要件定義	要件ID、内容、制約
機能仕様	機能ID、画面/API、正常・異常動作
テスト設計	対象要件、品質観点、検証方針
テスト項目	テストID、前提条件、操作、期待結果
テスト結果	実行環境、結果、証跡
PRレポート	変更概要、影響範囲、テスト結果
レビュー記録	指摘内容、対応、再確認結果
運用評価	工数、品質、課題、改善案
トレーサビリティ

すべての成果物をIDで関連付けます。

例：

要件：REQ-001
機能：FUNC-001
品質観点：QV-001
テスト設計：TD-001
テスト項目：TC-001
実行結果：TR-001

これにより、改修時にCopilotが影響範囲を追跡できます。

10. Phase 5：仮運用

3つの改善サイクルを実施します。

Cycle	改修内容	主な評価
1	タスク優先度の追加	通常の機能改修
2	S3添付ファイルの制限変更	AWS連携・異常系
3	SQS処理失敗時のリトライ改善	非同期処理・信頼性

各Cycleで次を測定します。

要件分析に要した時間
テスト設計の品質
テスト項目の妥当性
Copilotによる実装・修正回数
CI成功率
レビュー指摘件数
修正から再レビューまでの時間
仕様と実装の整合性
11. Copilotへの実装指示

以下を最上位の実装計画として扱います。

12. 実装前に決めておきたい重要事項

この計画で特に重要なのは、次の3点です。

① v1.0の品質保証

Copilotが作ったv1.0を、その後のCopilotが無条件に正しいものとして扱うのは危険です。

v1.0の仕様・実装・基本テストを人間がレビューし、基準状態を確定する必要があります。

② テスト設計とテスト実装の分離

テストコードを作る前に、期待結果を仕様から導出します。

実装結果に合わせて期待値を変更することは禁止します。

③ 品質モデルの維持

ISOの40副特性をマスターとして維持しつつ、Webアプリに適用できる具体的なテスト観点を別階層で管理します。

これにより、将来ほかのWebアプリにも基盤を転用しやすくなります。

私の推奨

今回のPoCは、v1.0を固定した後の「改修要件 → テスト設計 → 実装 → 検証 → PR → レビュー」の再現性を最重要評価項目にするのがよいと考えます。

次の設計作業では、特にISO品質観点の具体化と、Skills・Templatesの責務分離を詳細化することを推奨します。

この計画はv0.1の設計案であり、まだCopilotによる実装・実行検証は行っていません。