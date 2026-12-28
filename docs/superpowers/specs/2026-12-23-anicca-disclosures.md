# Aniccaのチャット・通話・研究利用の説明

日英のプライバシーポリシーと利用規約で、入力内容の行き先と、利用者が何を止められるかを示す。[旧案](https://github.com/Daisuke134/anicca-products/pull/1045)から、毎回の全プロフィール送信や端末削除による全消去の保証は採用しない。料金、権限、送信処理は変えない。

- [iOS 2055の通常チャット](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/ChatView.swift#L877-L880)は入力文、言語、直近の会話を送る。[プロフィール同期](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/ChatView.swift#L346-L359)は別に行い、その情報を使う機能に限って個別化を説明する。テキストのゲスト利用、AIへの送信同意、AI出力の限界を示す。
- [音声通話](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/VoiceDuet.swift#L358-L371)は提供時の条件を記す。Appleでのサインイン、マイク許可と別途の同意、OpenAIへの音声送信、周囲の人への配慮、通話終了と同意撤回の違い、記録の用途を示す。
- [研究記録](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/DecisionRecorder.swift#L91-L126)は初期オフ。判断と通知、任意の感想、識別子、端末の送信待ちと撤回の範囲を記す。研究記録に本文は含まれないが、[面談の目標](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/InterviewView.swift#L242-L253)もハッシュの計算に使う版がある。[選択肢限定の変更](https://github.com/Daisuke134/anicca/pull/10281)を全員に適用済みとは扱わない。

[通話の開始](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/VoiceDuet.swift#L73)にはAIチャットへの同意も必要。音声送信への同意を取り消すと端末で通話が止まり、アカウントへの反映には通信を要する。[研究停止](https://github.com/Daisuke134/anicca/blob/6d5a9fce1487f338d259cb8206b7ede0038e9e7e/apps/mobile/anicca-ios/aniccaios/V13/DecisionRecorder.swift#L315-L344)は対象のアカウントまたはゲストに限る。

検査は `node --test apps/landing/test/anicca-disclosures.test.mjs`。両言語の要点、撤回と削除の区別、規約から同言語のポリシーへのリンク、表示と構造化データの改定日を確認する。実際の配信状況、提供元の保持設定、サーバー上の保存期間や全消去はこの変更では検証しない。

## 長老の部屋の振り返り

通常版と一般のTestFlightは7日目・30日目の振り返りを端末内で扱う。この問いの表示記録と回答をMixpanelへ送らない。1.13.0以降の普段の実践記録・導入時のタップ、旧版の研究参加・音声通話とは区別する。新しい振り返りの機能がある版について説明し、未配布の検証機能を全員が利用できるとは書かない。

検証専用版ではその回に本人が端末内だけで続けるか表示記録を共有するかを選ぶ。表示を共有すると、回答を見送っても表示記録と利用者ID・セッション・版・言語・地域等がMixpanelへ送られる。回答の共有は別で初期オフ。どちらを選んでも同じ問いと返事を使える。表示済みの印と「重くなった」を選んだ日の扱い、端末の記録消去と送信済みデータの削除請求を区別し、日英で同じ意味にする。回答は効果の証明に使わない。

既存の日英の検査で通常版、任意共有、削除の違いを守る。配備後に両方の公開ページで確かめる。
