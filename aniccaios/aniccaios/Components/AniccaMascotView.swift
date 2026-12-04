import SwiftUI

/// The Anicca mascot. Art ported from Daisuke134/anicca
/// (apps/mobile/anicca-ios/Assets.xcassets, formerly Poyo*.imageset) — same art,
/// renamed to the mascot's real name. Never label this character "Poyo" in UI.
enum AniccaMascotExpression: String, CaseIterable {
    case canonical = "AniccaMascotCanonical"
    case happy = "AniccaMascotHappy"
    case excited = "AniccaMascotExcited"
    case laughing = "AniccaMascotLaughing"
    case sad = "AniccaMascotSad"
    case sleepy = "AniccaMascotSleepy"
}

struct AniccaMascotView: View {
    let expression: AniccaMascotExpression
    var height: CGFloat = 180

    var body: some View {
        Image(expression.rawValue)
            .resizable()
            .scaledToFit()
            .frame(height: height)
            .accessibilityLabel(Text("Anicca"))
    }
}

#Preview {
    HStack {
        ForEach(AniccaMascotExpression.allCases, id: \.self) { expression in
            AniccaMascotView(expression: expression, height: 80)
        }
    }
}
