// What is remembered between launches. Same names and meanings as the web version's localStorage keys, as JSON text in UserDefaults:
// 3p-pick (car, road, Easy or Manual, options), 3p-keys (key preset or your own keys), 3p-best-<car>-<road>[-easy] (seconds), 3p-trace-<car>-<road>[-easy] (the time at every 50 m of that best run), 3p-seen (how often the Easy hints were shown). New here: 3p-sound (volume), 3p-picture (quality).
import Foundation

struct Pick: Codable, Equatable { var car = "t", road = "bigsur", mode = "a", lift = false, riv = true, help: Int? = nil, drift: Bool? = nil
  // stability in Manual as the bridge has it: 0 off, 1 on, 2 Sport. Off until the player asks for it: Manual is the car as it is. Older choices (psm, loose) are not carried over, because what they were made for has changed. The two that may be missing from what was saved are optional
  var stability: Int { get { help ?? 0 } set { help = newValue } }; var slides: Bool { get { drift ?? true /* on until the player has said otherwise */ } set { drift = newValue } }
} // road may carry a start: "ring:13820". mode: a Easy, m Manual
enum Store {
  static var box: UserDefaults? = .standard // nil while taking pictures
  static func get<T: Decodable>(_ k: String, _ t: T.Type = T.self) -> T? { box?.string(forKey: "3p-" + k).flatMap { try? JSONDecoder().decode(T.self, from: Data($0.utf8)) } }
  static func set<T: Encodable>(_ k: String, _ v: T) { if let d = try? JSONEncoder().encode(v) { box?.set(String(decoding: d, as: UTF8.self), forKey: "3p-" + k) } }
  static func bestKey(_ car: String, _ road: String, _ easy: Bool) -> String { "best-\(car)-\(road)\(easy ? "-easy" : "")" }
}
