# 1分だけ、長老と座る

[Calmの短時間体験](https://www.producthunt.com/stories/the-2b-calm-rocketship)を参考に、アプリ導入前に入力なしで体験できるようにする。公開先は `/sit/`。Next の静的出力に自社の長老の絵、日英の合成声と合成鐘、共有画像、Astryx のウェブテーマを含める。

- 端末の言語（任意で `lang=ja|en`）で表示し、ボタンで再生する。62秒で鐘が鳴る。位置が63.5秒以上になり、今回の音声要素の `played` に冒頭から鐘まで連続した再生範囲がある場合だけ、1回完了を記録して完了画面を出す。両端の丸め誤差は各0.25秒まで許容する。中断・再生拒否・エラー・飛ばし・再生範囲が不明な場合は完了を記録せず、開始画面からやり直せる。再試行では音声要素を新しくし、前回の範囲を使わない。
- 既存の `/.netlify/functions/hit` に `pageview` として開封、再生開始、完了、共有操作成功（コピーを含む）を各々 `/sit`、`/sit/start`、`/sit/done`、`/sit/share` で記録する。任意の入力や個人識別子は渡さない。
- `from=android` で入った場合は完了後のApp Storeへの誘導文・ボタン・リンクを出さず、再生、やり直し、友だちへの共有を保つ。利用者の操作なしに再生しない。
- それ以外の完了後の `/go/anicca` に通常は `ct=sit-1min`、招待リンク経由だけ `ct=sit-friend` を渡す。既存の転送記録用リストに両方の SHA-256 を登録する。
- `/.netlify/functions/stats` の `paths[path].count` の差分と `anicca_redirect_clicks[UTC日][SHA-256(ct)]` で見る。開始/開封と完了/開始の目安は各50%。7日で転送0件なら完了画面を見直す。集計欠落は未測定とし、回数から人数・ダウンロード・実践の効果を断定しない。
- 検証は `node --test apps/landing/test/sit.test.mjs` と `python3 -B design/astryx/gate.py`。公開前の通信確認はローカルだけで行う。

## 1分体験への入口と開始の計測

- トップと長老の話から、インストールの前に座ってみる機会を作る。既存の [Calm の例](https://www.producthunt.com/stories/the-2b-calm-rocketship)と同様に、最初の操作から短い体験に入れるようにする。自社で入口を置くことによる改善は未測定。購入や効能を約束しない。
- 配備でトップを差し替えるため、既存の最終 HTML 処理 `scripts/inject-ga4.mjs` から配置する。トップ3経路（`/`、`/en`、`/ja`）と長老の話44ページ（日英の各21記事と各1一覧）が対象。既存のストアと他のリンクを維持し、ページ上部に「1分だけ、長老と座る」または「Sit with the elder for one minute」を1行だけ置く。対象外のページや2回目の実行で増やさない。
- 経路は `/sit/?lang=ja&from=elder` の形に限定する。言語は `ja` と `en`、入口は `home` と `elder` に加え、Android用の固定入口 `android` を認める。明示された言語を優先。友だちの共有リンクへは流入元を引き継がない。友だちリンクは従来と同じ `ct=sit-friend` を優先する。
- 再生に成功した試行だけ、既存の `/sit/start` 集計に加え、利用可のときだけ [GA4のイベント](https://developers.google.com/analytics/devguides/collection/ga4/events) `sit_start` を1件送る。開いただけ、再生失敗、停止後に遅れて返った試行からは送らない。計測系が使えない場合も音声を再生できる。
- 計測はクリック数・ページの閲覧数と区別するため、仮想の `page_view` を増やさない。[GA4 Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema) の `eventName=sit_start` に絞り、`pagePathPlusQueryString` 別の `eventCount` を読む。イベントの [page_location](https://developers.google.com/analytics/devguides/collection/ga4/reference/config#page_location) は既定の公開ホストと `/sit/start?from=elder`（記事・一覧）、`/sit/start?from=home`（トップ）、`/sit/start?from=friend`（共有）、`/sit/start?from=android`（Android転送）、それ以外は `/sit/start`。追加情報は固定値だけ。任意のクエリ、記事名、個人情報を計測に渡さない。入口の指定はアクセス解析の補助であり、本人や因果関係を特定できない。
- 自社の集計でも入口を読めるように、既存の `/sit`、`/sit/start`、`/sit/done`、`/sit/share` の1回の送信に限り、記事・トップ・Android転送のときだけ `ref` を `sit-elder`、`sit-home`、`sit-android` のいずれかにする。友だち経由は従来の `ct=sit-friend` のまま。入口を特定できない分は未分類。GA4との合算は行わない。
- 通常の案内とAndroid転送は別に検証し、既存のカウンターの値を書き換えない。集計不能・集計待ち・試験による再生を成果としない。現行44ページとトップ3経路の公開HTML、ストアのリンク、再生操作を確認する。ローカルの試験ではGA4・転送先へ実際にアクセスしない。
