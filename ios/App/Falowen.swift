import SwiftUI
import WebKit

@main
struct FalowenApp: App {
    @StateObject private var browser = Campus()
    @State private var practice = false
    @State private var showHelp = false
    var body: some Scene {
        WindowGroup {
            VStack(spacing: 0) {
                if browser.purchaseBlocked {
                    Spacer()
                    Text("Purchases unavailable in this beta").font(.headline)
                    Text("Sign in to use your existing courses.").padding()
                    Button("Return to learning") { browser.resumeLearning() }.buttonStyle(.borderedProminent)
                    Spacer()
                } else if browser.failed {
                    Spacer()
                    Text("Couldn’t load Falowen").font(.headline)
                    Button("Try again") { browser.retry() }.buttonStyle(.borderedProminent)
                    Spacer()
                } else {
                    CampusView(browser: browser)
                        .overlay {
                            if browser.starting {
                                VStack(spacing: 14) {
                                    Image("LaunchMark").resizable().scaledToFit().frame(width: 104, height: 104)
                                    Text("Falowen").font(.largeTitle.bold())
                                    ProgressView("Opening your campus")
                                }.frame(maxWidth: .infinity, maxHeight: .infinity).background(Color(.systemBackground))
                            }
                        }
                    if browser.loading && !browser.starting { ProgressView().accessibilityLabel("Opening Falowen") }
                }
                Divider()
                HStack {
                    Button { browser.web.goBack() } label: { Label("Back", systemImage: "chevron.left") }
                        .disabled(!browser.back)
                    Spacer()
                    Button { browser.open("/") } label: { Label("Home", systemImage: "house") }
                    Spacer()
                    Button { practice = true } label: { Label("Mic check", systemImage: "mic") }
                        .accessibilityIdentifier("micCheck")
                    Spacer()
                    Button { showHelp = true } label: {
                        Label("Privacy and help", systemImage: "ellipsis.circle")
                            .frame(width: 44, height: 44).contentShape(Rectangle())
                    }
                    .confirmationDialog("Privacy and help", isPresented: $showHelp, titleVisibility: .visible) {
                        Button("Privacy policy") { browser.open("/privacy-policy") }
                        Button("Account deletion options") { browser.open("/campus/account?tab=deleteAccount") }
                        Button("Help") { browser.open("/help") }
                        Button("Cancel", role: .cancel) {}
                    }
                }.labelStyle(.iconOnly).padding(.horizontal).background(.bar)
            }
            .sheet(isPresented: $practice) { Practice() }
            .alert("Open in your browser?", isPresented: Binding(get: { browser.external != nil }, set: { if !$0 { browser.external = nil } })) {
                if let url = browser.external {
                    Button("Open") { UIApplication.shared.open(url) }
                }
                Button("Cancel", role: .cancel) {}
            } message: { Text(browser.external?.host ?? "") }
        }
    }
}

struct CampusView: UIViewRepresentable {
    let browser: Campus
    func makeUIView(context: Context) -> WKWebView { browser.web }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

final class Campus: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    @Published var starting = true
    @Published var purchaseBlocked = false
    private var protectedSession = false
    private var installing = false
    func resumeLearning() {
        purchaseBlocked = false
        if web.url.map(isPurchase) ?? true { open("/") }
    }
    private func installFilters() {
        guard !installing else { return }
        installing = true
        let domains = ["paystack.com", "paystack.co", "paypal.com", "paypal.me", "checkout.stripe.com", "buy.stripe.com"]
        let filters = domains.map { "^https?://([^/]+[.])?" + $0.replacingOccurrences(of: ".", with: "[.]") + "/" }
            + ["/paystack/initialize", "/mock/payment", "/checkout", "/create-checkout-session", "/initialize-payment", "/billing/level-checkout"]
        let rules = filters.map { ["trigger": ["url-filter": $0], "action": ["type": "block"]] }
        guard let data = try? JSONSerialization.data(withJSONObject: rules),
              let source = String(data: data, encoding: .utf8) else { installing = false; failed = true; return }
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "FalowenAccessOnlyV1", encodedContentRuleList: source) { [weak self] list, _ in
            guard let self else { return }
            self.installing = false
            guard let list else { self.failed = true; return }
            self.web.configuration.userContentController.add(list)
            self.protectedSession = true
            self.retry()
        }
    }
    @Published var failed = false
    @Published var back = false
    @Published var loading = false
    @Published var external: URL?
    let web: WKWebView
    private let root = URL(string: "https://www.falowen.app")!
    private var routeObserver: NSKeyValueObservation?
    private var backObserver: NSKeyValueObservation?
    private var last: URL?
    private let hosts = ["www.falowen.app", "falowen.app", "exams.falowen.app"]
    override init() {
        let config = WKWebViewConfiguration()
        config.applicationNameForUserAgent = "FalowenIOS/1"
        config.allowsInlineMediaPlayback = true
        web = WKWebView(frame: .zero, configuration: config)
        super.init()
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        routeObserver = web.observe(\.url, options: [.new]) { [weak self] view, _ in
            guard let url = view.url else { return }
            DispatchQueue.main.async {
                guard let self, self.web.url == url, self.isPurchase(url) else { return }
                self.web.stopLoading()
                self.purchaseBlocked = true
                self.last = self.root
            }
        }
        backObserver = web.observe(\.canGoBack, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async { self?.back = view.canGoBack }
        }
        #if DEBUG
        let testRoutes = ["-upgrade-test": "/billing/level-checkout", "-checkout-test": "/mock/checkout", "-login-test": "/login/", "-signup-test": "/signup?program=german",
                          "-swahili-test": "/swahili/day-1", "-games-test": "/games",
                          "-exam-test": "/exam-practice/a1"]
        if let path = ProcessInfo.processInfo.arguments.compactMap({ testRoutes[$0] }).first {
            open(path)
            return
        }
        if ProcessInfo.processInfo.arguments.contains("-offline-test") {
            failed = true
            return
        }
        #endif
        open("/")
    }
    private func isPurchase(_ url: URL) -> Bool {
        let host = (url.host ?? "").lowercased().trimmingCharacters(in: CharacterSet(charactersIn: "."))
        if ["paypal.com","paypal.me","paystack.com","paystack.co","checkout.stripe.com","buy.stripe.com"].contains(where: { host == $0 || host.hasSuffix("." + $0) }) { return true }
        let path = (url.path.removingPercentEncoding ?? url.path).lowercased().split(separator: "/")
        return path.contains("level-checkout") || path.contains("subscribe") || path.contains("checkout") || path.contains("payment") || path.contains("pay") || path.contains("purchase")
    }
    func open(_ path: String) {
        purchaseBlocked = false
        last = URL(string: path, relativeTo: root)?.absoluteURL
        if let last, isPurchase(last) { purchaseBlocked = true; self.last = root; return }
        retry()
    }
    func retry() {
        guard protectedSession else { installFilters(); return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 12) { [weak self] in self?.starting = false }
        failed = false
        web.load(URLRequest(url: last ?? root))
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, isPurchase(url) {
            if action.targetFrame?.isMainFrame != false { purchaseBlocked = true; loading = false; last = root }
            decisionHandler(.cancel)
            return
        }
        if action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        guard let url = action.request.url, url.scheme == "https" else { decisionHandler(.cancel); return }
        guard hosts.contains(url.host ?? ""), (url.port ?? 443) == 443 else {
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated || action.targetFrame == nil { external = url }
            return
        }
        last = url
        if action.targetFrame == nil {
            decisionHandler(.cancel)
            webView.load(action.request)
        } else { decisionHandler(.allow) }
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { loading = true }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loading = false
        starting = false
        back = webView.canGoBack
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { loading = false; failed = true }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        self.webView(webView, didFailProvisionalNavigation: navigation, withError: error)
    }
    // Workbook confirmations must be answered explicitly, even inside WebKit.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard frame.isMainFrame, hosts.contains(frame.securityOrigin.host),
              let presenter = webView.window?.rootViewController, presenter.presentedViewController == nil
        else { completionHandler(false); return }
        let alert = UIAlertController(title: "Falowen", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        presenter.present(alert, animated: true)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { failed = true }
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame && origin.protocol == "https" && hosts.contains(origin.host) && type == .microphone ? .prompt : .deny)
    }
}
