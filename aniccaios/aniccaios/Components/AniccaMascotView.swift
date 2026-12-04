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
    /// The white mascot needs a saturated stage to stay visible on the
    /// app's cream background. A green disc is the default stage.
    var stage: Bool = true

    private static let stageGreen = Color(red: 46 / 255, green: 160 / 255, blue: 90 / 255)

    var body: some View {
        ZStack {
            if stage {
                Circle().fill(Self.stageGreen)
            }
            Image(expression.rawValue)
                .resizable()
                .scaledToFit()
                .padding(stage ? height * 0.12 : 0)
                .accessibilityLabel(Text("Anicca"))
        }
        .frame(width: stage ? height : nil, height: height)
    }
}

#Preview {
    HStack {
        ForEach(AniccaMascotExpression.allCases, id: \.self) { expression in
            AniccaMascotView(expression: expression, height: 80)
        }
    }
}
