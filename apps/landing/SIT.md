# 1分だけ、長老と座る

[Calmの短時間体験](https://www.producthunt.com/stories/the-2b-calm-rocketship)を参考に、アプリ導入前に入力なしで体験できるようにする。公開先は `/sit/`。Next の静的出力に自社の長老の絵、日英の合成声と合成鐘、共有画像、Astryx のウェブテーマを含める。

- 端末の言語（任意で `lang=ja|en`）で表示し、ボタンで再生する。62秒で鐘が鳴る。位置が63.5秒以上になり、今回の音声要素の `played` に冒頭から鐘まで連続した再生範囲がある場合だけ、1回完了を記録して完了画面を出す。両端の丸め誤差は各0.25秒まで許容する。中断・再生拒否・エラー・飛ばし・再生範囲が不明な場合は完了を記録せず、開始画面からやり直せる。再試行では音声要素を新しくし、前回の範囲を使わない。
- 既存の `/.netlify/functions/hit` に `pageview` として開封、再生開始、完了、共有操作成功（コピーを含む）を各々 `/sit`、`/sit/start`、`/sit/done`、`/sit/share` で記録する。任意の入力や個人識別子は渡さない。
- 完了後の `/go/anicca` に通常は `ct=sit-1min`、招待リンク経由だけ `ct=sit-friend` を渡す。既存の転送記録用リストに両方の SHA-256 を登録する。
- `/.netlify/functions/stats` の `paths[path].count` の差分と `anicca_redirect_clicks[UTC日][SHA-256(ct)]` で見る。開始/開封と完了/開始の目安は各50%。7日で転送0件なら完了画面を見直す。集計欠落は未測定とし、回数から人数・ダウンロード・実践の効果を断定しない。
- 検証は `node --test apps/landing/test/sit.test.mjs` と `python3 -B design/astryx/gate.py`。公開前の通信確認はローカルだけで行う。
