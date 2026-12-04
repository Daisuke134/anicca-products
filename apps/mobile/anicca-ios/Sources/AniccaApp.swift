import SwiftUI

@main
struct AniccaApp: App {
    @State private var state = OnboardingState()
    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(state)
        }
    }
}

struct RootView: View {
    @Environment(OnboardingState.self) private var state
    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            if state.step < OnboardingConfig.steps.count {
                OnboardingView()
            } else {
                ChatView()
            }
        }
        .animation(.easeInOut(duration: 0.25), value: state.step)
    }
}
