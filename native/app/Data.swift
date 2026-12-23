// What the screens show, read from ui.json (native/tools/ui-data.mjs makes it from js/). No fact, quote or caption is typed into Swift.
import SwiftUI
import ImageIO

struct CarInfo: Decodable { let id, name, full, badge, engine, tqRpm, paint: String, hp, tq, lb, top, second: Int, redline, sixty, price: Double, turbo: Bool, loaded: LoadedInfo }
struct LoadedInfo: Decodable { let price: Double, paint: String, has: [String] } // the same car with nearly every option
struct PaintInfo: Decodable { let id, name: String, rgb: [Double]; var color: Color { Color(red: rgb[0], green: rgb[1], blue: rgb[2]) } }
struct RoadInfo: Decodable {
  let id, name, `where`, kind: String, circuit, closed, mapped: Bool, length, miles: Double, sections: [Section], line: [Double]
  struct Section: Decodable { let s: Double, name: String; init(from d: Decoder) throws { var u = try d.unkeyedContainer(); s = try u.decode(Double.self); name = try u.decode(String.self) } }
  var distance: String { Self.miles(miles) }; static func miles(_ m: Double) -> String { m.formatted(.number.precision(.fractionLength(1))) + " mi" }
  func section(_ s: Double) -> String { sections.last { $0.s <= s }?.name ?? name }
}
struct StartInfo: Decodable, Identifiable { let id, road, name, sub: String, start: Double? }
struct Quote: Decodable { let c, by, u: String, q, p: String? }
struct LapInfo: Decodable { let t: String?, n: String }
struct Logged: Decodable { let g, n, u: String }
struct Shot: Decodable { let car: String, cap: [String?]? }
struct FilmInfo: Decodable { let title, sub: String, seconds: Int, shots: [Shot] }
struct Crit: Decodable { let k, n, why: String, w: Double }
struct Assume: Decodable, Equatable { var track, years, markup, keep, money: Double, run: [String: Double] }
struct RoiInfo: Decodable { let crit: [Crit], score: [String: [String: Double]], def: Assume }
struct PhotoInfo: Decodable { let views: [String], links, paint: [String: String] }
struct Preset: Decodable { let id, name, sub: String, k: [String: [String]] }
struct KeyInfo: Decodable { let actions: [[String]], presets: [Preset] }
struct UIData: Decodable {
  let order: [String], cars: [CarInfo], paints: [PaintInfo], roads: [RoadInfo], starts: [StartInfo], cameras: [String], roi: RoiInfo, quotes: [Quote], videos: [String: [[String]]], laps: [String: LapInfo], logged: [String: Logged], owners, sources: [[String]], credits: String, photos: PhotoInfo, keys: KeyInfo, film: FilmInfo
  func car(_ id: String) -> CarInfo { cars[index(id)] }
  func index(_ id: String) -> Int { order.firstIndex(of: id) ?? 0 }
  func road(_ id: String) -> RoadInfo { roads.first { $0.id == id } ?? roads[0] }
}

// Files: data/ui.json, assets/side_*.webp and assets/photos/*.webp, inside the app's resources. The app may point `root` elsewhere before the first screen.
enum Res {
  static var root = Bundle.main.resourceURL ?? URL(fileURLWithPath: ".")
  static let ui: UIData = { let u = root.appendingPathComponent("data/ui.json"); do { return try JSONDecoder().decode(UIData.self, from: Data(contentsOf: u)) } catch { fatalError("\(u.path): \(error)") } }()
  private static let kept = NSCache<NSString, CGImage>()
  static func image(_ path: String) -> CGImage? {
    if let c = kept.object(forKey: path as NSString) { return c }
    guard let s = CGImageSourceCreateWithURL(root.appendingPathComponent("assets/" + path) as CFURL, nil), let i = CGImageSourceCreateImageAtIndex(s, 0, [kCGImageSourceShouldCacheImmediately: true] as CFDictionary) else { return nil }
    kept.setObject(i, forKey: path as NSString); return i
  }
}
struct Pic: View { let path: String; init(_ p: String) { path = p }
  var body: some View { if let i = Res.image(path) { Image(decorative: i, scale: 1).resizable().interpolation(.high) } else { Color.clear } } }

func clock(_ t: Double) -> String { let c = Int((max(0, t) * 100).rounded(.down)); return String(format: "%d:%02d.%02d", c / 6000, c / 100 % 60, c % 100) }
func usd(_ n: Double) -> String { "$" + Int(n.rounded()).formatted(.number.locale(Locale(identifier: "en_US"))) }
func thousands(_ n: Double) -> String { (n < 0 ? "−$" : "$") + String(abs(Int((n / 1000).rounded()))) + "k" }
func big(_ n: Double) -> String { Int(n).formatted(.number.locale(Locale(identifier: "en_US"))) }
let ordinals = ["1st", "2nd", "3rd"]
