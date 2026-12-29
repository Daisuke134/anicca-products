# 週の法話をまかせる前の説明

[端末の仕様](https://github.com/Daisuke134/anicca/blob/4416745962cf8afe2c02f427be0d6b0bd1b25a63/docs/superpowers/specs/elder-week.md)と[サーバーの処理](https://github.com/Daisuke134/anicca-manager-product/pull/108)に合わせ、日英のプライバシーポリシーだけを更新する。週次を有効にする変更は含めない。

- 第3項で提供後の新しい同意、本人が選んだ日は端末で選び、翌日以降に依頼を始めること、送る内容、停止方法を示す。既存の日次の説明を残す。
- 第6項で日次と週次の送信範囲を分け、[提供先の制限](https://github.com/Daisuke134/anicca-manager-product/pull/109)とモデルに渡る情報を示す。
- 第9項で7日の有効期間、サーバーの予約・計画、端末内だけの比較、費用と月別人数の記録を分ける。実際に削除する時点と本人による消去の範囲を示す。

日英の各項目を照合し、既存の表示検査と git diff --check を通す。配布前にAI提供元が実際の設定と一致することを確認する。
