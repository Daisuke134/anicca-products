import Foundation
import ActivityKit

protocol TimerServiceProtocol {
    var timerState: TimerState { get }
    var remainingSeconds: Int { get }
    var breakCount: Int { get }
    func startSession()
    func stopSession()
    func pauseSession()
    func resumeSession()
}

@MainActor
final class TimerService: ObservableObject, TimerServiceProtocol {
    @Published var timerState: TimerState = .idle
    @Published var remainingSeconds: Int = 20 * 60
    @Published var breakCount: Int = 0

    private var timer: Timer?
    private var activity: Activity<EyeBreakAttributes>?
    private let fixedWorkInterval: Int?
    let breakInterval: Int

    /// Work interval in seconds. Uses the Pro "Interval" setting when one is saved.
    var workInterval: Int {
        if let fixedWorkInterval { return fixedWorkInterval }
        let minutes = UserDefaults.standard.integer(forKey: Constants.timerIntervalMinutesKey)
        return (minutes > 0 ? minutes : Constants.defaultWorkIntervalMinutes) * 60
    }

    init(workInterval: Int? = nil, breakInterval: Int = 20) {
        self.fixedWorkInterval = workInterval
        self.breakInterval = breakInterval
        self.remainingSeconds = 0
        self.remainingSeconds = self.workInterval
    }

    /// Pro "Schedule": when enabled, break reminders only fire inside the chosen hours.
    private var isWithinSchedule: Bool {
        let d = UserDefaults.standard
        guard d.bool(forKey: Constants.scheduleEnabledKey) else { return true }
        let start = d.object(forKey: Constants.scheduleStartHourKey) as? Int ?? 9
        let end = d.object(forKey: Constants.scheduleEndHourKey) as? Int ?? 17
        let hour = Calendar.current.component(.hour, from: Date())
        return start <= end ? (hour >= start && hour < end) : (hour >= start || hour < end)
    }

    func startSession() {
        timerState = .running
        remainingSeconds = workInterval
        startTimer()
        startLiveActivity()
    }

    func stopSession() {
        timerState = .idle
        timer?.invalidate()
        timer = nil
        remainingSeconds = workInterval
        endLiveActivity()
    }

    func pauseSession() {
        guard timerState == .running else { return }
        timerState = .paused
        timer?.invalidate()
        timer = nil
    }

    func resumeSession() {
        guard timerState == .paused else { return }
        timerState = .running
        startTimer()
    }

    func startBreak() {
        timerState = .breaking
        remainingSeconds = breakInterval
        startTimer()
        updateLiveActivityState()
    }

    func completeBreak() {
        breakCount += 1
        persistBreakCount()
        timerState = .running
        remainingSeconds = workInterval
        startTimer()
        updateLiveActivityState()
    }

    private func startTimer() {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
            guard let self else { return }
            if self.remainingSeconds > 0 {
                self.remainingSeconds -= 1
                self.updateLiveActivityState()
            } else {
                self.timer?.invalidate()
                switch self.timerState {
                case .running:
                    if self.isWithinSchedule {
                        self.startBreak()
                    } else {
                        self.remainingSeconds = self.workInterval
                        self.startTimer()
                    }
                case .breaking:
                    self.completeBreak()
                default:
                    break
                }
            }
        }
    }

    private func persistBreakCount() {
        UserDefaults.standard.set(breakCount, forKey: Constants.todayBreakCountKey)
    }

    // MARK: - Live Activity

    private func startLiveActivity() {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        if #available(iOS 16.2, *) {
            let attributes = EyeBreakAttributes(sessionId: UUID().uuidString)
            let state = currentContentState()
            do {
                activity = try Activity.request(
                    attributes: attributes,
                    content: .init(state: state, staleDate: nil),
                    pushType: nil
                )
            } catch {
                // Fallback: notification-only mode
            }
        }
    }

    private func endLiveActivity() {
        if #available(iOS 16.2, *) {
            Task {
                await activity?.end(nil, dismissalPolicy: .immediate)
                activity = nil
            }
        }
    }

    private func updateLiveActivityState() {
        if #available(iOS 16.2, *) {
            let state = currentContentState()
            Task {
                await activity?.update(ActivityContent(state: state, staleDate: nil))
            }
        }
    }

    private func currentContentState() -> EyeBreakAttributes.ContentState {
        EyeBreakAttributes.ContentState(
            timerState: timerState.rawValue,
            remainingSeconds: remainingSeconds,
            breakCount: breakCount
        )
    }
}
