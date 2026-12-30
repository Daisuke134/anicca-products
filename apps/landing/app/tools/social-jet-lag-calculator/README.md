# Sleep Reset 計算ページから無料スコアへ

[公開ページ](https://aniccaai.com/tools/social-jet-lag-calculator) のストア案内は解説とFAQの下にある。12/21〜27のApple週報は表示53、App Units 0。ページ別流入と離脱は未測定で、原因は特定できない。

[RISE の睡眠計算記事](https://www.risescience.com/blog/sleep-calculator) は本文の長い説明に入る前にアプリの無料入口を置く。同社掲載の評価件数は75,829。記事経由の獲得実績は不明なので、配置だけを小さく試す。

計算2つの直後、解説より前に既存の案内を一度だけ置く。[米国ストア](https://apps.apple.com/us/app/id6762143790) の無料スコア・見通しと有料プランを区別し、アプリで質問に答えることを伝える。計算結果や入力値は渡さない。既存の web_tool_sjl と製品IDを保持し、計算・課金・配信設定には触れない。

受入は GET のHTMLで位置、リンク一意性、固定URL、無料と有料の区分を確認する。反映前後の各14日で同キャンペーンの製品ページ閲覧と初回DLを比較する。Appleの表示条件を満たさない値は未測定とし、支払い発生やMRRとは分ける。

## 公開時の応答形式

計算ページは静的出力で拡張子が付かず、公開URLのGETが200でも `text/plain` では計算欄やストアリンクを操作できない。Netlifyのリポジトリ直下と配布元 apps/landing の両設定で正規パス `/tools/social-jet-lag-calculator` だけに `Content-Type: text/html; charset=UTF-8` を指定する。ほかのツールの応答は変えない。反映後は公開GETで200・HTML形式・案内位置・既存リンクを確認する。
