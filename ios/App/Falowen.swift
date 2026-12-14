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
                if browser.failed {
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
    @Published var failed = false
    @Published var back = false
    @Published var loading = false
    @Published var external: URL?
    let web: WKWebView
    private let root = URL(string: "https://www.falowen.app")!
    private var backObserver: NSKeyValueObservation?
    private var last: URL?
    private let hosts = ["www.falowen.app", "falowen.app", "exams.falowen.app"]
    override init() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        web = WKWebView(frame: .zero, configuration: config)
        super.init()
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        backObserver = web.observe(\.canGoBack, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async { self?.back = view.canGoBack }
        }
        #if DEBUG
        let testRoutes = ["-login-test": "/login/", "-signup-test": "/signup?program=german",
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
    func open(_ path: String) {
        last = URL(string: path, relativeTo: root)?.absoluteURL
        retry()
    }
    func retry() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 12) { [weak self] in self?.starting = false }
        failed = false
        web.load(URLRequest(url: last ?? root))
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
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
