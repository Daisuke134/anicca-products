import Foundation

enum TwinSimError: Error, Equatable {
    case invalidProfile
    case serverRejected(String)
    case transport
}

/// Talks to POST /api/mobile/sim: sends the user's onboarding answers and returns the
/// intervention decision the server-side simulation picked for their digital twin.
/// Fail-soft by design: callers show a retry/skip state, answers are never logged.
struct TwinSimService {
    private let session: URLSession

    init(session: URLSession = .shared) {
        self.session = session
    }

    func fetchDecision(
        desired: String,
        painPointIds: [String],
        struggleFrequency: String,
        timezone: String,
        uid: String
    ) async throws -> TwinSimResult {
        guard !desired.isEmpty, !painPointIds.isEmpty,
              !struggleFrequency.isEmpty, !timezone.isEmpty, !uid.isEmpty else {
            throw TwinSimError.invalidProfile
        }

        let payload: [String: Any] = [
            "uid": uid,
            "desiredState": desired,
            "painPointIds": painPointIds,
            "struggleFrequency": struggleFrequency,
            "timezone": timezone,
        ]
        var request = URLRequest(url: AppConfig.mobileSimURL)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: payload)
        request.timeoutInterval = 15

        let (data, response): (Data, URLResponse)
        do {
            (data, response) = try await session.data(for: request)
        } catch {
            throw TwinSimError.transport
        }
        guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
            throw TwinSimError.transport
        }
        let result = try JSONDecoder().decode(TwinSimResult.self, from: data)
        guard result.ok, result.decision != nil else {
            throw TwinSimError.serverRejected(result.error ?? "unknown")
        }
        return result
    }
}
