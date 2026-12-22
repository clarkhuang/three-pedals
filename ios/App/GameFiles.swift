// Hands the packed game to the web view over app://, the same address the Mac app uses, so nothing comes from the web.
import WebKit

final class GameFiles: NSObject, WKURLSchemeHandler {
  private let root: URL
  private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript", "css": "text/css", "json": "application/json", "jpg": "image/jpeg", "png": "image/png", "webp": "image/webp", "woff2": "font/woff2"]
  init(root: URL) { self.root = root }

  // Read in one go on the main thread: a web view may not be answered after it has stopped a request, and this way it cannot be.
  func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
    let url = task.request.url!, file = root.appendingPathComponent(url.path), data = try? Data(contentsOf: file, options: .mappedIfSafe)
    let head = ["Content-Type": types[file.pathExtension] ?? "application/octet-stream", "Content-Length": String(data?.count ?? 0)]
    task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!); task.didReceive(data ?? Data()); task.didFinish()
  }
  func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
