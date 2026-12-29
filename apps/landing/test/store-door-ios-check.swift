// One-off simulator check. No login. Only the uncounted diagnostic URL is used.
import UIKit
import WebKit

@main
final class Check: UIResponder, UIApplicationDelegate, WKNavigationDelegate {
    var window: UIWindow?
    let start = URL(string: "https://aniccaai.com/go/anicca?ct=test_anicca&check=route")!
    var receivedPage = false
    var sawNavigation = false

    var finished = false
    func report(_ value: String) {
        guard !finished else { return }
        finished = true
        let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        try! value.write(to: url.appendingPathComponent("result.txt"), atomically: true, encoding: .utf8)
    }

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        let view = WKWebView(frame: UIScreen.main.bounds, configuration: config)
        view.customUserAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/11.40"
        view.navigationDelegate = self
        let controller = UIViewController()
        controller.view = view
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = controller
        window?.makeKeyAndVisible()
        view.load(URLRequest(url: start, cachePolicy: .reloadIgnoringLocalCacheData))
        return true
    }

    func webView(_ view: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        guard let res = response.response as? HTTPURLResponse, res.url == start,
              res.statusCode == 200, res.mimeType == "text/html" else {
            decisionHandler(.cancel)
            report("FAIL unexpected response")
            return
        }
        receivedPage = true
        decisionHandler(.allow)
    }

    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if !receivedPage && url == start && action.request.httpMethod == "GET" {
            decisionHandler(.allow)
            return
        }
        // Observe the decision without contacting Apple or recording a real click.
        decisionHandler(.cancel)
        guard receivedPage, !sawNavigation, action.targetFrame?.isMainFrame == true,
              action.request.httpMethod == "GET",
              let url, url.scheme == "https", url.host == "apps.apple.com",
              url.path == "/app/id6755129214",
              let params = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems,
              params.contains(URLQueryItem(name:"ct", value:"test_anicca")),
              params.contains(URLQueryItem(name:"mt", value:"8")),
              params.count == 3, params.contains(URLQueryItem(name:"pt", value:"93486075")) else {
            report("FAIL unexpected navigation")
            return
        }
        sawNavigation = true
        verifyButton(view, url, attempts: 24)
    }

    func verifyButton(_ view: WKWebView, _ url: URL, attempts: Int) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            guard !self.finished else { return }
            let js = """
              (() => {
                const a = document.getElementById('open'), r = a.getBoundingClientRect();
                const x = r.x + r.width/2, y = r.y + r.height/2;
                return document.readyState === 'complete' && !!a.innerText.trim() &&
                  r.width > 0 && r.height > 0 && x > 0 && y > 0 && x < innerWidth && y < innerHeight &&
                  document.elementFromPoint(x,y) === a &&
                  !document.documentElement.innerHTML.includes('x-anicca-store-door') ? a.href : '';
              })()
              """
            view.evaluateJavaScript(js) { result, error in
                if error == nil && (result as? String) == url.absoluteString {
                    self.report("PASS iOS WKWebView HTML=200 navigation=apps.apple.com/app/id6755129214 prevented=true fallback=visible link=match")
                } else if attempts > 1 {
                    self.verifyButton(view, url, attempts: attempts - 1)
                } else {
                    self.report("FAIL fallback or DOM")
                }
            }
        }
    }
}
