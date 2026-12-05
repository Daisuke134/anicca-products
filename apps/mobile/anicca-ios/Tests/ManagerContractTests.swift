import XCTest
@testable import Anicca

final class StubURLProtocol: URLProtocol {
    static var status = 200
    static var body = Data()
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func startLoading() {
        let r = HTTPURLResponse(url: request.url!, statusCode: StubURLProtocol.status, httpVersion: nil, headerFields: nil)!
        client?.urlProtocol(self, didReceive: r, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: StubURLProtocol.body)
        client?.urlProtocolDidFinishLoading(self)
    }
    override func stopLoading() {}
}

final class ManagerContractTests: XCTestCase {
    let good = """
    {"delivery_id":"d-0001","candidates":[{"id":"c1","kind":"text","text":"今日もここにいるよ","p_pred":0.41},{"id":"c0","kind":"none","p_pred":0.0}],"chosen_id":"c1","assigned_probability":0.9,"policy_version":"manager-v1","backend":"external-base","generated_at":"2026-12-05T00:50:00+09:00"}
    """
    let scene = ManagerScene(channel: "chat", localTime: "2026-12-05T08:00:00+09:00", timeZone: "Asia/Tokyo",
                             ageBand: nil, sleep: nil, morning: nil, mood: nil, goalText: nil)

    func client() -> HTTPManagerClient {
        let cfg = URLSessionConfiguration.ephemeral
        cfg.protocolClasses = [StubURLProtocol.self]
        return HTTPManagerClient(baseURL: URL(string: "https://example.invalid")!, session: URLSession(configuration: cfg))
    }

    func testDecodeKeepsDeliveryId() throws {
        let d = try JSONDecoder().decode(ManagerDecision.self, from: Data(good.utf8))
        XCTAssertEqual(d.deliveryId, "d-0001")
        XCTAssertEqual(d.chosen?.id, "c1")
        XCTAssertFalse(d.isNoSend)
    }

    func testNoneChosenIsNoSend() throws {
        let j = good.replacingOccurrences(of: "\"chosen_id\":\"c1\"", with: "\"chosen_id\":\"c0\"")
        let d = try JSONDecoder().decode(ManagerDecision.self, from: Data(j.utf8))
        XCTAssertTrue(d.isNoSend)
    }

    func testHTTPGoodResponse() async {
        StubURLProtocol.status = 200; StubURLProtocol.body = Data(good.utf8)
        let d = await client().decide(scene)
        XCTAssertEqual(d?.deliveryId, "d-0001")
    }

    func testServerErrorIsNoSend() async {
        StubURLProtocol.status = 500; StubURLProtocol.body = Data(good.utf8)
        let d = await client().decide(scene)
        XCTAssertNil(d)
    }

    func testContractViolationIsNoSend() async {
        // chosen_id が候補にない
        StubURLProtocol.status = 200
        StubURLProtocol.body = Data(good.replacingOccurrences(of: "\"chosen_id\":\"c1\"", with: "\"chosen_id\":\"zzz\"").utf8)
        let d = await client().decide(scene)
        XCTAssertNil(d)
    }

    func testMissingDeliveryIdIsNoSend() async {
        StubURLProtocol.status = 200
        StubURLProtocol.body = Data(good.replacingOccurrences(of: "\"delivery_id\":\"d-0001\"", with: "\"delivery_id\":\"\"").utf8)
        let d = await client().decide(scene)
        XCTAssertNil(d)
    }

    func testGarbageIsNoSend() async {
        StubURLProtocol.status = 200; StubURLProtocol.body = Data("not json".utf8)
        let d = await client().decide(scene)
        XCTAssertNil(d)
    }

    func testManagerConnectedToConfiguredBase() {
        XCTAssertNotNil(ManagerConfig.make())
    }
}
