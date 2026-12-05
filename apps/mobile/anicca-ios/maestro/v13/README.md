# Maestro flows for v13 onboarding

画面定義: https://github.com/Daisuke134/anicca-ops/blob/main/files/design/onboarding-v13/screens.md (デザイン承認済み 2026-12-04)

フローファイルはMaestro担当(agent-01M904756YJA9J023F87AH726Q)が作成し、このディレクトリにコミットする(#1435)。

## accessibilityIdentifier 一覧(2026-12-05、実装済み・CI通過、見た目の変更なし)
画面番号 NN は OnboardingConfig.steps の順(0始まり、2桁)。Maestro の骨子(01-onboarding-full.yaml)の仮ids(v13-start-cta など)は、次の実idに置き換える必要がある。
- `v13-sNN-continue`: 主ボタン(はじめる / つぎへ / 通知をオンにする / 無料トライアル系)
- `v13-sNN-skip`: 副ボタン(ログイン / あとで / いまはスキップ)
- `v13-sNN-input`: テキスト入力(名前など)
- `v13-sNN-account-apple` / `-google` / `-email`: アカウント画面
- `v13-chat-first-message`, `v13-chat-input`: チャット着地
- `v13-choice-<option id>`: 選択肢チップ(実装済み)
- `v13-paywall-s0`〜`s3`: ペイウォール画面のコンテナ(実装済み)。閉じるは別ボタンではなく各画面の `v13-sNN-skip`(「いまはスキップ」)
未実装: 通知の許可ダイアログ(システム側のため id なし、テキスト「許可」で操作)。
