import SwiftUI

/// Digital twin flow, shown once right after the onboarding questions finish.
///
/// Flow: intro ("Anicca is building your twin") -> working (the per-user simulation
/// runs via POST /api/mobile/sim) -> result (the chosen intervention, mascot-forward).
/// The server picks exactly one decision; the working screen is up while that call is
/// in flight, so nothing here pretends more happened than the API actually did.
struct TwinFlowView: View {
    let onFinish: () -> Void

    @EnvironmentObject private var appState: AppState
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var phase: Phase = .intro
    @State private var decision: TwinDecision?
    @State private var dotCount = 1

    private enum Phase {
        case intro, working, result, error
    }

    var body: some View {
        ZStack {
            AppBackground()
            switch phase {
            case .intro: introView
            case .working: workingView
            case .result: resultView
            case .error: errorView
            }
        }
    }

    // MARK: - Intro

    private var introView: some View {
        VStack(spacing: 24) {
            Spacer()
            AniccaMascotView(expression: .happy, height: 200)
            Text(String(localized: "twin_intro_title"))
                .font(.title.bold())
                .multilineTextAlignment(.center)
                .foregroundStyle(AppTheme.Colors.label)
            Text(String(localized: "twin_intro_subtitle"))
                .font(.body)
                .multilineTextAlignment(.center)
                .foregroundStyle(AppTheme.Colors.secondaryLabel)
                .padding(.horizontal, 32)
            Spacer()
            Button(action: startSimulation) {
                Text(String(localized: "twin_intro_cta"))
                    .font(.headline)
                    .foregroundStyle(AppTheme.Colors.buttonTextSelected)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 16)
                    .background(AppTheme.Colors.accent)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 40)
            .accessibilityIdentifier("twin-build-button")
        }
    }

    // MARK: - Working (sim call in flight)

    private var workingView: some View {
        VStack(spacing: 24) {
            Spacer()
            AniccaMascotView(expression: .excited, height: 200)
            Text(String(localized: "twin_working_title") + String(repeating: ".", count: dotCount))
                .font(.title2.bold())
                .multilineTextAlignment(.center)
                .foregroundStyle(AppTheme.Colors.label)
                .padding(.horizontal, 32)
            ProgressView()
                .progressViewStyle(.circular)
            Spacer()
        }
        .task(id: phase) {
            guard phase == .working else { return }
            await runSimulation()
        }
        .onAppear {
            guard !reduceMotion else { return }
            Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { timer in
                if phase == .working {
                    dotCount = dotCount % 3 + 1
                } else {
                    timer.invalidate()
                }
            }
        }
    }

    // MARK: - Result

    private var resultView: some View {
        VStack(spacing: 24) {
            Spacer()
            AniccaMascotView(expression: .laughing, height: 180)
            Text(String(localized: "twin_result_title"))
                .font(.title.bold())
                .multilineTextAlignment(.center)
                .foregroundStyle(AppTheme.Colors.label)
            if let decision {
                VStack(spacing: 12) {
                    Text(decision.firstLine)
                        .font(.title3)
                        .multilineTextAlignment(.center)
                        .foregroundStyle(AppTheme.Colors.label)
                    Text(String(format: String(localized: "twin_result_arrives"), decision.deliveryAtLocal))
                        .font(.subheadline)
                        .foregroundStyle(AppTheme.Colors.secondaryLabel)
                    Text(String(format: String(localized: "twin_result_nudges"), decision.nudgesPerDay))
                        .font(.subheadline)
                        .foregroundStyle(AppTheme.Colors.secondaryLabel)
                    Text(String(localized: "twin_result_simnote"))
                        .font(.footnote)
                        .multilineTextAlignment(.center)
                        .foregroundStyle(AppTheme.Colors.tertiaryLabel)
                }
                .padding(20)
                .frame(maxWidth: .infinity)
                .background(AppTheme.Colors.cardBackground)
                .clipShape(RoundedRectangle(cornerRadius: 20))
                .padding(.horizontal, 24)
            }
            Spacer()
            Button(action: onFinish) {
                Text(String(localized: "twin_result_cta"))
                    .font(.headline)
                    .foregroundStyle(AppTheme.Colors.buttonTextSelected)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 16)
                    .background(AppTheme.Colors.accent)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 40)
            .accessibilityIdentifier("twin-done-button")
        }
    }

    // MARK: - Error (retry / skip, fail-soft)

    private var errorView: some View {
        VStack(spacing: 24) {
            Spacer()
            AniccaMascotView(expression: .sad, height: 180)
            Text(String(localized: "twin_error_title"))
                .font(.title2.bold())
                .multilineTextAlignment(.center)
                .foregroundStyle(AppTheme.Colors.label)
            Button(action: startSimulation) {
                Text(String(localized: "twin_error_retry"))
                    .font(.headline)
                    .foregroundStyle(AppTheme.Colors.buttonTextSelected)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 16)
                    .background(AppTheme.Colors.accent)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
            }
            .padding(.horizontal, 24)
            Button(action: onFinish) {
                Text(String(localized: "twin_error_skip"))
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.Colors.secondaryLabel)
            }
            Spacer()
        }
    }

    // MARK: - Simulation

    private func startSimulation() {
        phase = .working
    }

    private func runSimulation() async {
        let profile = appState.userProfile
        // Same mapping as the onboarding sim submission: goals first, ideals as fallback.
        guard let desired = profile.goals.first ?? profile.ideals.first,
              !profile.struggles.isEmpty,
              let frequency = profile.struggleFrequency else {
            phase = .error
            return
        }
        // Keep the working screen up briefly so the "twin is trying" beat is perceptible
        // even on fast networks; the call itself is the real work.
        async let minimumBeat: () = Task.sleep(nanoseconds: reduceMotion ? 0 : 1_800_000_000)
        do {
            let result = try await TwinSimService().fetchDecision(
                desired: desired,
                painPointIds: profile.struggles,
                struggleFrequency: frequency,
                timezone: TimeZone.current.identifier,
                uid: appState.resolveDeviceId()
            )
            _ = try? await minimumBeat
            decision = result.decision
            phase = .result
            AnalyticsManager.shared.track(.twinDecisionShown, properties: [
                "source": result.source ?? "unknown",
            ])
        } catch {
            _ = try? await minimumBeat
            phase = .error
        }
    }
}

#Preview {
    TwinFlowView(onFinish: {})
        .environmentObject(AppState.shared)
}
