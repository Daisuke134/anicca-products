# Anicca iOS (v13 onboarding)

チャット1画面のツイン育成アプリ。オンボーディングv13(デザイン承認済み 2026-12-04)。

- 画面定義・勝者対応表: https://github.com/Daisuke134/anicca-ops/blob/main/files/design/onboarding-v13/screens.md
- モック: https://daisuke134.github.io/anicca-twin-onboarding-mock/v13.html
- 文言・選択肢・画面順・価格など体験要素は `Sources/OnboardingConfig.swift` に変数化(体験練り込み変更に対応するため)
- 未決(Issue): 提出先(新規/既存刷新)、18歳未満の扱い、価格・無料期間 → 決まるまで変数のまま

## ビルド

XcodeGenが必要: `brew install xcodegen && xcodegen` で Anicca.xcodeproj を生成。
CIは .github/workflows/anicca-ios-build.yml(macos-26、シミュレータビルド)。

## Maestro

e2eフローは maestro/v13/。
