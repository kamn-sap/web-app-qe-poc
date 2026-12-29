# Phase 5 Operations Evaluation Report

- Cycle: Phase 5 — 仮運用・評価
- Change requests / PR: CR-001 / [PR #5](https://github.com/kamn-sap/web-app-qe-poc/pull/5), CR-002 / [PR #6](https://github.com/kamn-sap/web-app-qe-poc/pull/6), CR-003 / [PR #7](https://github.com/kamn-sap/web-app-qe-poc/pull/7), CR-004 / [PR #9](https://github.com/kamn-sap/web-app-qe-poc/pull/9)
- Evaluation period: 2026-12-28 から 2026-12-29（記録された実行日）
- Evaluators: Copilot SDK in VS Codeによる証跡集計。人間レビュー・承認は未実施。

## 改訂履歴

| Revision | Date | Change |
| --- | --- | --- |
| v1.0 | 2026-12-29 | Phase 5 の改善サイクル評価と初回品質観点カバレッジを記録。 |
| CR-005 | 2026-12-29 | `QV-025` をテストでカバー、`QV-034` を部分カバーに更新。その他23副特性の分類・レビュー結果を追加。詳細は [TR-009](./cr-005-test-results.md) と [確認チェックリスト](./qv-uncovered-review-checklist.md)。 |
| CR-006 | 2026-12-29 | TD-009のレビュー・静的確認11副特性について、手順・証拠・判定保留を[品質モデルのチェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)と[TR-010](./cr-006-qv-review-results.md)に記録。合否は人間レビュー待ち。 |

## 概要

3つの改善サイクルでは、仕様変更、テスト設計、実装、実行証跡がそれぞれの成果物へ記録されました。合計19件のサイクル固有TCと、既存回帰を含む実行が完了しています。工数やレビュー所要時間の一部は実績記録がないため「計測不可」とし、推測値は記載しません。

```mermaid
flowchart LR
    A["CR-001 優先度"] --> D["変更分析・テスト設計"]
    B["CR-002 添付制限"] --> D
    C["CR-003 SQS信頼性"] --> D
    D --> E["実装・TC作成"]
    E --> F["Vitest / Playwright実行"]
    F --> G["証跡・運用評価レポート"]
    G --> H{"人間レビュー"}
    H -->|"承認"| I["マージ済み改善サイクル"]
    H -->|"差し戻し"| J["修正・再検証"]
```

## 1. 改善サイクル別の実績

規模は変更分析・テスト設計の行数、実装コミットの差分統計、実行記録のTC件数を基準に記録しています。

| 項目 | CR-001 | CR-002 | CR-003 |
| --- | --- | --- | --- |
| 改善内容 / PR | タスク優先度追加 / [PR #5](https://github.com/kamn-sap/web-app-qe-poc/pull/5) | 添付制限変更 / [PR #6](https://github.com/kamn-sap/web-app-qe-poc/pull/6) | SQS信頼性改善 / [PR #7](https://github.com/kamn-sap/web-app-qe-poc/pull/7) |
| 変更分析規模 | 81行。変更分析、受入基準、影響、未決定事項を記録。 | 79行。変更分析、受入基準、影響、未決定事項を記録。 | 94行。変更分析、影響、ポリシー、残存リスクを記録。 |
| テスト設計規模 | [TD-005](../test-design/cr-001-test-design.md)、129行、TC-027〜032の6件。 | [TD-006](../test-design/cr-002-test-design.md)、134行、TC-033〜039の7件。 | [TD-007](../test-design/cr-003-test-design.md)、134行、TC-040〜045の6件。 |
| 実装規模 | 実装コミット `ecdaef9`。21ファイル、853行追加、55行削除。 | 実装コミット `ea006ee`。19ファイル、729行追加、100行削除。 | 実装コミット `b881290`。22ファイル、928行追加、65行削除。 |
| テスト実行規模 | [TR-005](./cr-001-test-results.md)、46行。サイクルTC 6件、既存E2E 9件、Backend全件を実行。 | [TR-006](./cr-002-test-results.md)、55行。サイクルTC 7件、Backend 18件、E2E 11件を実行。 | [TR-007](./cr-003-test-results.md)、39行。サイクルTC 6件、Backend 22件、E2E 12件を実行。 |
| 作成したTC数 | 6件（TC-027〜TC-032） | 7件（TC-033〜TC-039） | 6件（TC-040〜TC-045） |
| レビューでの未決定事項・質問 | 質問は変更分析で5件記録し、すべて実装方針として決定済み。未決定0件。 | 質問4件。未決定3件、レビュー/UX判断1件。詳細はCR-002の未決定事項参照。 | 質問10件。実装方針として決定8件、未決定1件、検証中だったEmulator対応は実装・テストで確認済み。 |
| 設計確認の回数 | 5回（設計方針の依頼者確認） | 1回（ブラウザー検証方針） | 1回（Emulator redriveの検証確認） |
| 初回テスト失敗件数と原因 | 0件。テスト失敗は記録されず、修正不要。 | 記録上の初回失敗5件。原因はTypeScript型、Multer境界、Emulator TLS、API smoke fixture、検証スクリプト階層。いずれも実装仕様変更ではなく修正/再設定。 | 記録上の初回失敗3件。原因はmaxReceiveCount型のテスト表現、Viteホスト名、E2E環境変数不足。アプリケーション期待値の変更なし。 |
| 修正コミット数 | 0件の失敗修正コミット。実装コミット1件、結果記録コミット2件。要件から再レビューまでの時間は計測不可。 | 0件の失敗修正コミットを履歴上特定できない。実装コミット1件、テスト/CI記録コミット2件。修正時間・再レビュー時間は計測不可。 | 0件の失敗修正コミットを履歴上特定できない。実装コミット1件、結果/CI記録コミット2件。修正時間・再レビュー時間は計測不可。 |
| CI結果 | 実装PR head `9339031`で`test`と`Markdown links`が✅成功。フォローアップコミット後の最新headチェックはTR-005で再確認保留。 | PR head `ea006ee`およびフォローアップコミット `376c702`で`test`と`Markdown links`が✅成功。 | 実装PR head `7186bf5`で`Test`と`Docs check`が✅成功。フォローアップ文書コミット後の最新head状態はTR-007で継続確認対象。 |

証跡:

- [CR-001変更分析](../requirements/change-analysis-cr-001.md)、[CR-001テスト設計](../test-design/cr-001-test-design.md)、[CR-001実行記録](./cr-001-test-results.md)
- [CR-002変更分析](../requirements/change-analysis-cr-002.md)、[CR-002テスト設計](../test-design/cr-002-test-design.md)、[CR-002実行記録](./cr-002-test-results.md)
- [CR-003変更分析](../requirements/change-analysis-cr-003.md)、[CR-003テスト設計](../test-design/cr-003-test-design.md)、[CR-003実行記録](./cr-003-test-results.md)

## 2. 品質観点カバレッジ

品質観点マスターの40副特性に対し、CR-005 までの TC 実行記録で14副特性をカバーし、3副特性に部分的な検証があります。レビュー・静的確認対象11副特性は手順と証拠を確認しましたが、適合判定は全件保留でカバレッジには算入していません。残る12副特性は現行 PoC の対象外です。CR-004 の結果は[TR-008](./cr-004-test-results.md)、CR-005 の結果と分類は[TR-009](./cr-005-test-results.md)および[確認チェックリスト](./qv-uncovered-review-checklist.md)に記録し、11件の個別確認は[品質モデルのチェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)を参照してください。

| 品質特性 | 副特性 | QV | カバレッジ | 根拠 / 未カバー理由 |
| --- | --- | --- | --- | --- |
| 機能適合性 | Functional completeness（機能網羅性） | QV-001 | ✅ カバー | TC-027〜032、TC-044などの承認済み機能フロー |
| 機能適合性 | Functional correctness（機能正確性） | QV-002 | ✅ カバー | API/VitestとE2Eで入力、状態、永続化を検証 |
| 機能適合性 | Functional appropriateness（機能適切性） | QV-003 | 🔍 要人間レビュー | 画面操作と仕様を照合。利用者評価・合格基準がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 性能効率性 | Time behaviour（時間挙動） | QV-004 | 🟡 部分カバー | TR-008で主要APIを逐次測定し、p50/p95/最大値を記録。性能目標・負荷条件、同時負荷試験は未承認・未実施 |
| 性能効率性 | Resource utilization（資源使用） | QV-005 | 未カバー | CPU/メモリ/通信量の計測基準と試験未実施 |
| 性能効率性 | Capacity（容量） | QV-006 | 未カバー | 容量目標と負荷試験未実施 |
| 互換性 | Co-existence（共存性） | QV-007 | 未カバー | 他アプリとの同時利用試験未実施 |
| 互換性 | Interoperability（相互運用性） | QV-008 | ✅ カバー | S3/SQS/DynamoDB連携とE2Eで検証 |
| 操作性 | Appropriateness recognizability（目的認識性） | QV-009 | 🔍 要人間レビュー | 画面ラベルを確認。初回利用者の識別評価はなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 操作性 | Learnability（習得性） | QV-010 | 🔍 要人間レビュー | READMEの操作案内を確認。新規利用者のタスク評価はなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 操作性 | Operability（操作性） | QV-011 | ✅ カバー | 既存E2Eと優先度/添付操作でカバー |
| 操作性 | User error protection（利用者エラー保護） | QV-012 | ✅ カバー | 入力境界、無効値、添付拒否のUI/API検証 |
| 操作性 | User engagement（利用者関与） | QV-013 | 🔍 要人間レビュー | 状態・エラー表示を確認。利用者評価はなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 操作性 | Inclusivity（包括性） | QV-014 | 🟡 部分カバー | TR-008でログイン・タスク一覧をaxe自動検査。キーボード、支援技術、手動評価、正式なWCAG適合判定は未実施 |
| 操作性 | User assistance（利用支援） | QV-015 | 🔍 要人間レビュー | ラベル・制約・エラー文言を確認。質問セットと十分性基準がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 操作性 | Self-descriptiveness（自己記述性） | QV-016 | 🔍 要人間レビュー | 見出し・ラベル・状態表示を確認。利用者理解の評価がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 信頼性 | Faultlessness（無欠陥性） | QV-017 | ✅ カバー | SQS正常処理、リトライ、重複処理を検証 |
| 信頼性 | Availability（可用性） | QV-018 | 未カバー | 稼働率目標と測定期間がなく可用性試験未実施 |
| 信頼性 | Fault tolerance（障害許容性） | QV-019 | ✅ カバー | S3停止、SQS失敗、リトライ/DLQを検証 |
| 信頼性 | Recoverability（回復性） | QV-020 | ✅ カバー | DLQ到達、エラー状態、再作成を検証。手動DLQ replayは対象外 |
| セキュリティ | Confidentiality（機密性） | QV-021 | ✅ カバー | 認証なし・他ユーザー所有データの拒否を検証 |
| セキュリティ | Integrity（完全性） | QV-022 | ✅ カバー | 不正入力、所有者、重複イベント、添付side effectを検証 |
| セキュリティ | Non-repudiation（否認防止） | QV-023 | 未カバー | 操作の否認防止証跡要件と監査ログ未実装 |
| セキュリティ | Accountability（説明責任） | QV-024 | 未カバー | 利用者/プロセス主体の監査追跡要件未実施 |
| セキュリティ | Authenticity（真正性） | QV-025 | ✅ カバー | TC-051/052で仕様上のセッションCookie属性と改変Cookie拒否を検証。対象はPoC認証契約であり、本番認証基盤・通信経路の脅威検証は未実施（[TR-009](./cr-005-test-results.md)） |
| セキュリティ | Resistance（耐性） | QV-026 | 🔍 要人間レビュー | 認証境界と実装を確認。脅威モデル・攻撃範囲がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 保守性 | Modularity（モジュール性） | QV-027 | 🔍 要人間レビュー | アーキテクチャと責務別モジュールを確認。適合基準がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 保守性 | Reusability（再利用性） | QV-028 | 🔍 要人間レビュー | 共通helperを確認。再利用範囲・基準がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 保守性 | Analysability（解析性） | QV-029 | ✅ カバー | 要件、仕様、設計、TC、TR、失敗ログが相互リンク |
| 保守性 | Modifiability（変更容易性） | QV-030 | 🔍 要人間レビュー | 変更成果物の追跡経路を確認。測定可能な合格基準がなく判定保留（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 保守性 | Testability（試験容易性） | QV-031 | ✅ カバー | Compose分離環境、再現コマンド、証跡とbounded polling |
| 柔軟性 | Adaptability（環境適応性） | QV-032 | 🔍 要人間レビュー | Chromium設定を確認。承認済み環境マトリクスがなく未評価。QVマスターのE2EとTD-009のレビュー分類の不一致も要判断（[チェックリスト](../quality-model/review-static-qv-checklist-cr-005.md)） |
| 柔軟性 | Scalability（拡張性） | QV-033 | 未カバー | 負荷拡張目標とスケール試験未実施 |
| 柔軟性 | Installability（導入性） | QV-034 | 🟡 部分カバー | TC-053でCompose設定とBackend/Frontendイメージbuildを確認。本番導入・更新・アンインストールは未検証（[TR-009](./cr-005-test-results.md)） |
| 柔軟性 | Replaceability（置換性） | QV-035 | 未カバー | エミュレーター以外への置換検証未実施 |
| 安全性 | Operational constraint（運用制約） | QV-036 | 未カバー | 本PoCに安全運用制約の承認要件なし |
| 安全性 | Risk identification（リスク識別） | QV-037 | 未カバー | 人・資産・環境への危害リスク分析を承認範囲として未実施 |
| 安全性 | Fail safe（フェイルセーフ） | QV-038 | 未カバー | 安全状態への遷移要件が承認されていない |
| 安全性 | Hazard warning（危険警告） | QV-039 | 未カバー | 危険警告要件なし、E2E対象外 |
| 安全性 | Safe integration（安全な連携） | QV-040 | ✅ カバー | 基盤テストで外部連携の停止/回復を一部検証 |

CR-005 は初回評価で未カバーだった25副特性（部分カバーの `QV-004` / `QV-014` を除く）を分類しました。2件は自動化可能として TC を実装・実行し、11件はレビュー・静的確認の手順と結果を記録、12件は根拠を明記して現行 PoC の対象外としました。未評価・人間判断待ちの項目を合格扱いにはしていません。

## 3. AIによる変更作業の品質評価

| 評価項目 | 判定 | 根拠 |
| --- | --- | --- |
| 仕様書と実装の整合性 | ✅ 継続維持 | CRごとに要件・機能・API・DB/AWS仕様を更新し、実装・TC・TRを相互参照。TR-005〜007で仕様契約に合う実結果を記録。 |
| テスト設計の実装先行 | ✅ 継続維持 | [TD-005](../test-design/cr-001-test-design.md)、[TD-006](../test-design/cr-002-test-design.md)、[TD-007](../test-design/cr-003-test-design.md)が実装コミットより先に期待値を仕様から定義。 |
| 証跡の正直な記録 | ✅ 継続維持 | 初回失敗、環境エラー、未実行項目、フォローアップCIの未確認状態をTRへ保持。失敗テストを削除・スキップ・弱めていない。 |
| 人間への質問・確認 | ✅ 適切 | 設計確認はCR-001〜003で計7回記録（CR-001 5回、CR-002 1回、CR-003 1回）。未決定事項はPRレビューへ残した。 |

## 4. 検証基盤の品質評価

| 項目 | 評価 | 証跡 / 対応 |
| --- | --- | --- |
| Docker Compose再現性 | ✅ 良好 | Compose設定、サービス起動、初期化、Backend/Frontend/E2Eの実行が記録済み。E2Eは専用overlayと固定イメージを使用。 |
| テスト独立性 | ✅ 良好 | ユニークタスクID/marker、テストごとのcleanup、isolated Compose projectを採用。固定seedをE2E本体で使わない運用へ変更。 |
| CI自動化 | ✅ 修正後CI成功 | 文書リンク修正後の [`test`](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52364907668) と [`Markdown links`](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52364907439) が成功。認証必須artifact直リンクによる初回Markdown check失敗（run 52364050353）はリンク修正後に解消。 |
| 証跡取得 | ✅ CI artifact取得済み | [Actions run](https://github.com/kamn-sap/web-app-qe-poc/actions/runs/52363185795)から `e2e-videos-52363185795-1`（15件）と `e2e-evidence-52363185795-1`（APIログ等）をダウンロードし、動画をWebM形式と確認。動画は3日、通常証跡は14日保持。 |
| DynamoDB権限問題 | ✅ 対応済み | CIでDynamoDB LocalのSQLite書込先所有権がコンテナUIDと不一致となる問題を確認し、ディレクトリ作成・所有者設定を修正。 |
| Emulator TLS問題 | ✅ 対応済み | 証明書がlocalhost向けでCompose DNS名と一致しない問題を、Trusted CAとSNI設定で扱った。証明書検証は無効化せず停止時/再作成時を検証。 |
| Emulator redrive | ✅ 対応済み | CR-003で`maxReceiveCount=3`、visibility 10秒、DLQ retentionを実測し、TC-040〜043として記録。 |

## 5. 残存リスク・今後の課題

| 項目 | 元ID / 記録 | 状態 | レビュー判断 |
| --- | --- | --- | --- |
| 既存添付のgrandfathering方針 | CR-002 | 未決定 | 既存の大容量/非許可Content-Typeを移行、拒否、または既存操作で扱うか決定する。 |
| 添付のファイル署名検査 | CR-002 | 未決定 | declared Content-Typeのみとするか、ファイル内容を検査するか決定する。 |
| Content-Type正規化 | CR-002 | 未決定 | 大文字小文字、`charset`等のパラメーターを許可するか決定する。 |
| ブラウザー事前検証 | CR-002 | レビュー必要 | クライアント事前拒否とサーバー正規検証のUX方針を承認する。 |
| タスク削除後のSQSイベント処理 | CR-003 | 未決定 | 削除後にメッセージをどう扱うか、status更新/acknowledgmentをどうするか決定する。 |
| DLQ status更新失敗時の不整合 | CR-003 | 残存リスク | DynamoDB update失敗時にDLQとtask statusが一致しないケースの補正方法を決定する。 |
| タスク削除時の添付残存とトランザクション | CR-002/既存仕様 | 未検証 | task削除とS3削除の原子的保証は未検証。 |
| 性能目標・負荷試験 | plan Phase 2/3、QV-004〜006 | 部分検証 | TR-008の逐次ベースラインと閾値案をレビューし、目標・同時負荷・CPU/メモリ・容量を承認して検証する。 |
| アクセシビリティ | plan品質観点/QV-014 | 部分検証 | axeはログイン・タスク一覧の自動検査のみ。審査対象、支援技術、WCAG基準、ブラウザーを決め、手動監査する。 |
| 操作性の利用者評価 | QV-009、QV-010、QV-013、QV-015、QV-016 | 未検証 | 初回利用者の認識性・習得性・関与、ヘルプ/エラー案内、自己記述性を利用者と評価する。 |
| ブラウザマトリクス | plan/QV-032 | 未検証 | 対象ブラウザー、OS、画面幅を承認する。 |
| 手動DLQ replay/retention運用 | CR-003 | 対象外 | 運用手順、権限、保持期限、再処理後の状態を別途設計する。 |
| 本番AWS fidelity/IAM/security | TR-003/TR-004 | 未検証 | エミュレーター検証から本番AWS契約への適合性を別途検証する。 |

### plan.md評価指標との対照

plan.mdの「各Cycleで測定する項目」は [§10](../../plan.md) にあり、「重要事項」は [§11](../../plan.md) にあります。以下は記録可能な範囲を判定しています。

| 指標 | 判定 | 根拠 / 不足 |
| --- | --- | --- |
| 要件分析に要した時間 | 未検証 | 要件分析開始/終了時刻が成果物に記録されていない。計測不可。 |
| 修正から再レビューまでの時間 | 未検証 | PRレビュー時刻と再レビュー時刻の証跡がない。計測不可。 |
| テスト設計の品質 | 達成 | 変更分析からTDへ要件/QV/TCをトレースし、実装前に期待値を定義。 |
| テスト項目の妥当性 | 達成 | 19件のサイクルTCと既存回帰の結果がTR-005〜007へ記録。 |
| 仕様と実装の整合性 | 達成 | 受入基準、API/DB/AWS仕様、実装、実行結果の整合を確認。 |
| Copilot実装回数 | 達成 | 各サイクルの実装コミットは各1件。失敗修正コミットは0件として履歴上特定できない。 |
| CI成功率 | 部分達成 | 実装PR headで全サイクルの必須CIが成功。フォローアップコミットの最新head再確認はCR-001/003で記録不足。 |
| レビュー指摘件数 | 未検証 | 人間レビュー指摘の件数は記録されていない。計測不可。 |
| v1.0品質を人間レビューで基準確定 | 未達成 | Phase 1以降の成果物はあるが、v1.0仕様・実装・基本テストの人間承認記録がない。 |
| テスト設計と実装の分離 | 達成 | TDが実装コミットより先に作成され、仕様由来の期待値を記録。 |
| 40副特性マスターの維持 | 達成 | YAMLのQV-001〜040を維持し個別カバレッジを評価。 |

## 結論

CR-005 のテスト実行後、40副特性のうち14件をTCでカバーし、`QV-004` / `QV-014` / `QV-034` の3件を部分カバーとしました。TD-009のレビュー・静的確認11件は手順・証拠を記録しましたが、適合判定はすべて保留でカバレッジには算入していません。残る12件は現行PoC対象外として記録しています。詳細は [TR-009](./cr-005-test-results.md)、[確認チェックリスト](./qv-uncovered-review-checklist.md)、[11件の個別確認](../quality-model/review-static-qv-checklist-cr-005.md)を参照してください。PR #9 の `test` と `Markdown links` は当時の最新headで成功し、CI artifactも取得済みです。性能は単一利用者の逐次測定であり、提案閾値は未承認です。アクセシビリティは指定ルールの自動検査であり、適合表明ではありません。ブラウザマトリクス、手動/支援技術のアクセシビリティ評価、残る利用者中心の操作性評価、セキュリティ監査、本番AWS運用は今後の課題です。

このレポートは証跡に基づく事実のみを記録し、未計測項目を推測していません。人間レビューで未決定事項を判断し、承認の可否を決定してください。
