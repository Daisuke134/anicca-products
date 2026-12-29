# 1分だけ、長老と座る

[Calmの短時間体験](https://www.producthunt.com/stories/the-2b-calm-rocketship)を参考に、アプリ導入前に入力なしで体験できるようにする。公開先は `/sit/`。Next の静的出力に自社の長老の絵、日英の合成声と合成鐘、共有画像、Astryx のウェブテーマを含める。

- 端末の言語（任意で `lang=ja|en`）で表示し、ボタンで再生する。62秒で鐘が鳴る。位置が63.5秒以上になり、今回の音声要素の `played` に冒頭から鐘まで連続した再生範囲がある場合だけ、1回完了を記録して完了画面を出す。両端の丸め誤差は各0.25秒まで許容する。中断・再生拒否・エラー・飛ばし・再生範囲が不明な場合は完了を記録せず、開始画面からやり直せる。再試行では音声要素を新しくし、前回の範囲を使わない。
- 既存の `/.netlify/functions/hit` に `pageview` として開封、再生開始、完了、共有操作成功（コピーを含む）を各々 `/sit`、`/sit/start`、`/sit/done`、`/sit/share` で記録する。任意の入力や個人識別子は渡さない。
- `from=android` で入った場合は完了後のApp Storeへの誘導文・ボタン・リンクを出さず、再生、やり直し、友だちへの共有を保つ。利用者の操作なしに再生しない。
- それ以外の完了後の `/go/anicca` に通常は `ct=sit-1min`、招待リンク経由だけ `ct=sit-friend` を渡す。既存の転送記録用リストに両方の SHA-256 を登録する。
- `/.netlify/functions/stats` の `paths[path].count` の差分と `anicca_redirect_clicks[UTC日][SHA-256(ct)]` で見る。開始/開封と完了/開始の目安は各50%。7日で転送0件なら完了画面を見直す。集計欠落は未測定とし、回数から人数・ダウンロード・実践の効果を断定しない。
- 検証は `node --test apps/landing/test/sit.test.mjs` と `python3 -B design/astryx/gate.py`。公開前の通信確認はローカルだけで行う。

## 1分体験への入口と開始の計測

- トップと長老の話、Daily Dhammaから、インストールの前に座ってみる機会を作る。既存の [Calm の例](https://www.producthunt.com/stories/the-2b-calm-rocketship)と同様に、最初の操作から短い体験に入れるようにする。自社で入口を置くことによる改善は未測定。購入や効能を約束しない。
- 配備でトップを差し替えるため、既存の最終 HTML 処理 `scripts/inject-ga4.mjs` から配置する。トップ3経路（`/`、`/en`、`/ja`）と長老の話44ページ（日英の各21記事と各1一覧）が対象。既存のストアと他のリンクを維持し、ページ上部に「1分だけ、長老と座る」または「Sit with the elder for one minute」を1行だけ置く。対象外のページや2回目の実行で増やさない。
- [Daily Dhamma](https://aniccaai.com/dailydharma) のフッターでは代表者紹介に着く旧リンクを、英語の1分体験 `/sit/?lang=en&from=dailydhamma` へ差し替える。Daily Dhammaのストアリンク2本は保つ。系列サイト由来の実践は提携実演に含めず、同期・共有には入口を引き継がない。完了後は通常の `sit-1min` を使い、系列サイト別のインストール数は推定しない。
- 経路は `/sit/?lang=ja&from=elder` の形に限定する。言語は `ja` と `en`、入口は `home`、`elder`、`dailydhamma` に加え、Android用の固定入口 `android` を認める。明示された言語を優先。友だちの共有リンクへは流入元を引き継がない。友だちリンクは従来と同じ `ct=sit-friend` を優先する。
- 再生に成功した試行だけ、既存の `/sit/start` 集計に加え、利用可のときだけ [GA4のイベント](https://developers.google.com/analytics/devguides/collection/ga4/events) `sit_start` を1件送る。開いただけ、再生失敗、停止後に遅れて返った試行からは送らない。計測系が使えない場合も音声を再生できる。
- 計測はクリック数・ページの閲覧数と区別するため、仮想の `page_view` を増やさない。[GA4 Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema) の `eventName=sit_start` に絞り、`pagePathPlusQueryString` 別の `eventCount` を読む。イベントの [page_location](https://developers.google.com/analytics/devguides/collection/ga4/reference/config#page_location) は既定の公開ホストと `/sit/start?from=elder`（記事・一覧）、`/sit/start?from=home`（トップ）、`/sit/start?from=friend`（共有）、`/sit/start?from=android`（Android転送）、`/sit/start?from=dailydhamma`（Daily Dhamma）、それ以外は `/sit/start`。追加情報は固定値だけ。任意のクエリ、記事名、個人情報を計測に渡さない。入口の指定はアクセス解析の補助であり、本人や因果関係を特定できない。
- 自社の集計でも入口を読めるように、既存の `/sit`、`/sit/start`、`/sit/done`、`/sit/share` の1回の送信に限り、記事・トップ・Android転送・Daily Dhammaのとき `ref` を `sit-elder`、`sit-home`、`sit-android`、`sit-dailydhamma` のいずれかにする。友だち経由は従来の `ct=sit-friend` のまま。入口を特定できない分は未分類。GA4との合算は行わない。
- 通常の案内とAndroid転送は別に検証し、既存のカウンターの値を書き換えない。集計不能・集計待ち・試験による再生を成果としない。現行44ページとトップ3経路の公開HTML、ストアのリンク、再生操作を確認する。ローカルの試験ではGA4・転送先へ実際にアクセスしない。

## 一緒に座る同期配信

[Insight Timer の無料ライブ](https://insighttimer.com/live)は瞑想を選んでそのまま参加できる時間別の入口を用意している。自社では上の短時間体験から、誰でも一操作で同じ時間の稽古に入れる小さな配信を試す。同条件の参加率・継続率の公開値は見つからない。音声と鐘は公開中の自社版だけを使う。

- 既存の `/sit/` の開始画面に「みんなと同じ時刻に座る（録音）」を副リンクとして置く。表示言語と、単独の `from=partner`、`from=android`、`diagnostic=1` だけを固定値から再構成する。両画面で、重複した指定のどこかに `diagnostic=1` があれば計測を除外し、`ct=sit-friend` があれば提携より友達を優先する。単独の提携入口の既存集計は `sit-partner-ja` と `sit-partner-en`。先に配信を公開して確認し、その後に入口を出す。
- `/sit/live/?lang=ja` と `?lang=en` は同じ番組時刻を共有する。AIの長老の収録音声と合成鐘を繰り返していること、途中からの参加、静寂と通信による遅れを明示する。人が生出演しているように表示しない。自動再生とストア誘導は置かない。停止で通信を切り、再参加では現在の枠へ戻る。接続できない時はエラー、再試行と通常の1分体験へのリンクを出す。
- 日英の既存音声は76秒。冒頭、32秒の案内、62秒の鐘と余韻を残し、終端に無音を加えて1周76.8秒に揃える。FFmpeg で AAC に変換し MPEG-TS で静的に置く。周回で時刻が戻る fMP4 は再生時に最初の5.12秒が落ちたため、2周・158秒の実音で冒頭と鐘を確かめる。両方の `netlify.toml` でリポジトリ基準の `build.base` を `apps/landing` にそろえる。公開処理はこの配下の `netlify/edge-functions` から配信関数を読み込む。Netlify Edge がリクエスト時に `/sit/live/ja.m3u8` と `/sit/live/en.m3u8` を返す。5.12秒刻みの同一の系列番号、番組時刻、周回で連続性が切れる位置を明記する。常駐処理・定時実行・追加課金なし。端末のHLSを優先し、非対応時は [hls.js 1.7.5](https://github.com/video-dev/hls.js/releases/tag/v1.7.5)（Apache-2.0）を既存の配備に含め同一オリジンで再生する。
- 既存の匿名カウンターで `/sit/live/ja` または `/sit/live/en` の開封、各パス末尾の `/start` で実際の再生開始を比較する。開始は1回の参加で1件まで。単一の `from=partner` で、友達の `ct=sit-friend` を含まない場合だけ、同じ開封・開始の `ref` に表示言語に応じて `sit-partner-ja` または `sit-partner-en` を付ける。開封・開始の内数で、参加者の人数や参加先の証明には使わない。診断は除外し、任意の入力や個人識別子を渡さない。計測不能は未測定。通常版の完了・外部配信・本人の便益・視聴者数や24時間の実績には加算しない。
- 時刻を固定して両言語の周回、経路、操作と計測を `node --test apps/landing/test/sit-live.test.mjs` で検証し、上記のデザイン検査も通す。配備後は公開プレイリスト、両言語の音と鐘、周回をまたぐ連続再生、停止・再参加を診断モードで確認する。
