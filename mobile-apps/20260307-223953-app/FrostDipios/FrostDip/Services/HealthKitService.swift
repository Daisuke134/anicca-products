import Foundation

/// HealthKit removed in 1.0 (build 3): heart rate was never wired into sessions.
final class HealthKitService: HealthKitServiceProtocol {
    var isAvailable: Bool { false }
    func requestAuthorization() async throws {}
    func startHeartRateMonitoring(onUpdate: @escaping (Double) -> Void) {}
    func stopHeartRateMonitoring() -> (avg: Double?, max: Double?, samples: [Double]) { (nil, nil, []) }
}
