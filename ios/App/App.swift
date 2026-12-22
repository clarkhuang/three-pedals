// Three Pedals on iPhone and iPad: one full-screen web view that runs the same game files as the web page and the Mac app.
import UIKit
import WebKit

@main final class AppDelegate: UIResponder, UIApplicationDelegate {
  func application(_ app: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
    let c = UISceneConfiguration(name: nil, sessionRole: session.role); c.delegateClass = Scene.self; return c
  }
}

final class Scene: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    window = UIWindow(windowScene: scene as! UIWindowScene); window!.rootViewController = Game(); window!.makeKeyAndVisible()
    UIApplication.shared.isIdleTimerDisabled = true // the film and a gamepad drive go minutes without a touch
  }
}

final class Game: UIViewController, WKUIDelegate {
  override var prefersStatusBarHidden: Bool { true }
  override var prefersHomeIndicatorAutoHidden: Bool { true }
  override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all } // the pedals sit at the bottom edge

  override func loadView() {
    let c = WKWebViewConfiguration(); c.setURLSchemeHandler(GameFiles(root: Bundle.main.resourceURL!.appendingPathComponent("game")), forURLScheme: "app")
    c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []
    // Play like a music app, so Silent Mode does not mute the engines. Left alone, WebKit files a game's sound under Ambient, which it does mute.
    c.userContentController.addUserScript(WKUserScript(source: "if (navigator.audioSession) navigator.audioSession.type = 'playback'", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    let w = WKWebView(frame: .zero, configuration: c); w.uiDelegate = self; w.isOpaque = false; w.backgroundColor = UIColor(red: 16 / 255, green: 18 / 255, blue: 21 / 255, alpha: 1)
    w.scrollView.contentInsetAdjustmentBehavior = .never; w.scrollView.bounces = false; w.allowsLinkPreview = false
    #if DEBUG
    w.isInspectable = true // Safari's Develop menu can look inside a debug build
    #endif
    w.load(URLRequest(url: URL(string: "app://game/index.html")!)); view = w
  }

  // Videos and reviews open in the normal browser.
  func webView(_ webView: WKWebView, createWebViewWith c: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
    if let u = action.request.url { UIApplication.shared.open(u) }; return nil
  }
}
