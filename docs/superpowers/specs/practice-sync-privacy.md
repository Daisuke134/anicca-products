# 本人の実践記録と利用分析の説明

日英の /privacy 第3・6・7項を対象とする。サーバー対応だけで全員のアプリが変わったと読めないよう、機能の有無で説明を分ける。実装、配信、審査申告は変更しない。

- [1.15.5の計時処理](https://github.com/Daisuke134/anicca/blob/ab53369535/apps/mobile/anicca-ios/aniccaios/V13/Elder/ElderWorks.swift)は合図への反応や未回答を利用分析に含める。[分析経路](https://github.com/Daisuke134/anicca/blob/ab53369535/apps/mobile/anicca-ios/aniccaios/V13/V13Analytics.swift)の五戒の数と、同期で保存する個々の回答を区別する。
- [1.15.31の開示](https://github.com/Daisuke134/anicca/blob/main/docs/app-store/1.15.31-privacy-notes.md)と[学習許可](https://github.com/Daisuke134/anicca/pull/10637)に沿って、同期の初期値、過去分、本人との紐付け、時刻の精度、送信待ち、消去と撤回を説明する。学習は任意で、旧版の研究参加と独立する。
- [本人用集計](https://github.com/Daisuke134/anicca-manager-product/pull/131)に対応する版では、日誌と計時、完了と中断、合図からの時間・先押し・未回答と平均の対象を分ける。学習向けの五戒個別回答の除外を明記する。画面への表示や配布時期は保証しない。
- 集計の末日は指定日、指定がなければ最新の記録日。その日を含む7日間とその前の7日間を比べる。
- [日英の既存提案](https://github.com/Daisuke134/anicca-products/pull/1503)に沿い、[初回の紹介元質問](https://github.com/Daisuke134/anicca/blob/ab53369535/apps/mobile/anicca-ios/aniccaios/V13/Elder/ElderFirstMinuteView.swift)と[通知の受信・開封計測](https://github.com/Daisuke134/anicca/blob/ab53369535/apps/mobile/anicca-ios/aniccaios/Notifications/NotificationEngagementTracker.swift)および[識別子の統合](https://github.com/Daisuke134/anicca/blob/ab53369535/apps/mobile/anicca-ios/aniccaios/Notifications/PostHogIdentity.swift)を説明する。現行の依存にないSuperwallは外す。[1.12.9の記録](https://github.com/Daisuke134/anicca/blob/main/docs/app-store/1.12.9-privacy.md)が確認したSingular SDKの削除に限って記載し、事業者間の転送については断定しない。[iOS申告修正](https://github.com/Daisuke134/anicca/pull/10614)と先行PR本体は変更しない。

両言語の説明を `node --test apps/landing/test/practice-privacy.test.mjs` で検査する。
