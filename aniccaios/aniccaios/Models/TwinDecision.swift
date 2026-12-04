import Foundation

/// One intervention decision returned by POST /api/mobile/sim.
/// The server runs the per-user simulation ("digital twin") and returns the chosen
/// action: what to deliver, when, and how often. The app only renders this result.
struct TwinDecision: Decodable, Equatable {
    let category: String
    let firstLine: String
    let deliveryWindow: String
    let deliveryAtLocal: String
    let nudgesPerDay: Int
    let predictedDailyResponseProbability: Double

    enum CodingKeys: String, CodingKey {
        case category
        case firstLine = "first_line"
        case deliveryWindow = "delivery_window"
        case deliveryAtLocal = "delivery_at_local"
        case nudgesPerDay = "nudges_per_day"
        case predictedDailyResponseProbability = "predicted_daily_response_probability"
    }
}

/// Top-level response envelope of the sim endpoint.
struct TwinSimResult: Decodable {
    let ok: Bool
    let decisionId: String?
    let decision: TwinDecision?
    /// "model" when the trained model decided, "fallback" when the rule-based path did.
    let source: String?
    let error: String?

    enum CodingKeys: String, CodingKey {
        case ok
        case decisionId = "decision_id"
        case decision
        case source
        case error
    }
}
