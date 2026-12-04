import SwiftUI

/// Cal AI-style processing screen with stepped progress animation.
/// Source: Smashing Magazine (Nick Babich) — "start the progressive animation slower
/// and allow it to move faster as it approaches the end. This way, you give users
/// a rapid sense of completion time."
///
/// Building bridge (issue anicca-products#1008): the "build moment" echoes the user's
/// own answers back as they are worked on. Phase texts are our-noun and answer-
/// interpolated, and the echo card checks off goal + struggles one by one, matching
/// the winner pattern (Flo / Lose Weight) documented in anicca-ops
/// `files/twin-onboarding-winner-patterns-2026-12-04.md`.
struct ProcessingStepView: View {
    let next: () -> Void
    @EnvironmentObject var appState: AppState
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var displayPercent: Int = 0
    @State private var stepIndex = 0
    @State private var visibleEchoRows = 0

    private var stepKeys: [String] {
        ["onboarding_processing_step1", "onboarding_processing_step2", "onboarding_processing_step3"]
    }

    /// Phase 2 names the user's top struggle when we have one ("Finding words for
    /// your Anxiety..."), so the build reads as working on THEIR answers.
    private func stepText(_ index: Int) -> String {
        if index == 1, let top = struggles.first {
            return String(format: String(localized: "onboarding_processing_step2_format"), top)
        }
        return String(localized: String.LocalizationValue(stepKeys[index]))
    }

    /// Non-linear keyframes: (targetPercent, durationToReach)
    /// Slow start → medium middle → fast finish
    private let keyframes: [(percent: Int, duration: Double)] = [
        (15, 0.8),    // 0→15%  in 0.8s  — slow start, "receiving data"
        (35, 1.0),    // 15→35% in 1.0s  — still analyzing
        (58, 0.9),    // 35→58% in 0.9s  — step 2 kicks in
        (78, 0.7),    // 58→78% in 0.7s  — building plan
        (92, 0.5),    // 78→92% in 0.5s  — accelerating
        (100, 0.3)    // 92→100% in 0.3s — snap to done
    ]

    private var struggles: [String] {
        appState.userProfile.struggles.prefix(5).compactMap {
            ProblemType(rawValue: $0)?.displayName
        }
    }

    private var goal: String? {
        appState.userProfile.goals.first.map {
            NSLocalizedString("goal_\($0)", comment: "onboarding goal display name")
        }
    }

    /// Echo rows: the goal first, then struggles, so the card mirrors the quiz order.
    private var echoRows: [String] {
        (goal.map { [$0] } ?? []) + struggles
    }

    var body: some View {
        VStack(spacing: 24) {
            Spacer()

            // Big percentage number
            Text("\(displayPercent)%")
                .font(.system(size: 44, weight: .bold, design: .rounded))
                .foregroundStyle(AppTheme.Colors.label)
                .monospacedDigit()
                .accessibilityLabel(Text("\(displayPercent) percent"))

            // Title
            Text(String(localized: "onboarding_processing_title"))
                .font(.system(size: 28, weight: .bold))
                .foregroundStyle(AppTheme.Colors.label)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 24)

            // Horizontal progress bar
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    RoundedRectangle(cornerRadius: 4)
                        .fill(AppTheme.Colors.accent.opacity(0.15))
                        .frame(height: 8)
                    RoundedRectangle(cornerRadius: 4)
                        .fill(AppTheme.Colors.accent)
                        .frame(width: geo.size.width * CGFloat(displayPercent) / 100.0, height: 8)
                        .animation(.easeOut(duration: 0.15), value: displayPercent)
                }
            }
            .frame(height: 8)
            .padding(.horizontal, 40)

            // Step text
            Text(stepText(stepIndex))
                .font(.system(size: 16))
                .foregroundStyle(.secondary)
                .animation(.easeInOut(duration: 0.3), value: stepIndex)

            // Echo card: what we heard, checked off one by one as the build proceeds
            if !echoRows.isEmpty {
                VStack(alignment: .leading, spacing: 8) {
                    Text(String(localized: "onboarding_processing_heard_header"))
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(AppTheme.Colors.label)

                    ForEach(Array(echoRows.enumerated()), id: \.offset) { index, name in
                        HStack(spacing: 8) {
                            Image(systemName: "checkmark.circle.fill")
                                .font(.system(size: 14))
                                .foregroundStyle(AppTheme.Colors.accent)
                            Text(name)
                                .font(.system(size: 14))
                                .foregroundStyle(.secondary)
                        }
                        .opacity(visibleEchoRows > index ? 1 : 0)
                        .offset(x: visibleEchoRows > index ? 0 : -8)
                    }
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(AppTheme.Colors.buttonUnselected)
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .padding(.horizontal, 32)
            }

            Spacer()
        }
        .background(AppBackground())
        .onAppear { startAnimation() }
    }

    // MARK: - Stepped animation

    /// Drives the percent counter through keyframes using chained DispatchQueue delays.
    /// Each keyframe interpolates 1% at a time within its duration for smooth counting.
    private func startAnimation() {
        // Reduce Motion: keep the sequence truthful but short, no counting.
        if reduceMotion {
            displayPercent = 100
            stepIndex = stepKeys.count - 1
            visibleEchoRows = echoRows.count
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { next() }
            return
        }

        var cumulativeDelay: Double = 0
        var previousPercent = 0

        for keyframe in keyframes {
            let startPercent = previousPercent
            let endPercent = keyframe.percent
            let steps = endPercent - startPercent
            guard steps > 0 else { continue }
            let interval = keyframe.duration / Double(steps)

            for i in 0..<steps {
                let targetPercent = startPercent + i + 1
                let delay = cumulativeDelay + interval * Double(i)

                DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
                    displayPercent = targetPercent

                    // Switch step text at 35% and 78%
                    if targetPercent == 35 { stepIndex = 1 }
                    if targetPercent == 78 { stepIndex = 2 }
                }
            }

            cumulativeDelay += keyframe.duration
            previousPercent = endPercent
        }

        // Echo rows check in one by one alongside the counter.
        for row in 0..<echoRows.count {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6 + 0.45 * Double(row)) {
                withAnimation(.easeOut(duration: 0.25)) {
                    visibleEchoRows = row + 1
                }
            }
        }

        // Total animation = sum of keyframe durations (~4.2s) + small buffer
        DispatchQueue.main.asyncAfter(deadline: .now() + cumulativeDelay + 0.5) {
            next()
        }
    }
}
