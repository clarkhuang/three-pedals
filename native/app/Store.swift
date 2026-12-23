// What is remembered between launches. Same names and meanings as the web version's localStorage keys, as JSON text in UserDefaults:
// 3p-pick (car, road, Easy or Manual, options), 3p-keys (key preset or your own keys), 3p-best-<car>-<road>[-easy] (seconds), 3p-seen (how often the Easy hints were shown). New here: 3p-sound (volume), 3p-picture (quality).
import Foundation

struct Pick: Codable, Equatable { var car = "t", road = "bigsur", mode = "a", lift = false, psm = true, riv = true } // road may carry a start: "ring:13820". mode: a Easy, m Manual
enum Store {
  static var box: UserDefaults? = .standard // nil while taking pictures
  static func get<T: Decodable>(_ k: String, _ t: T.Type = T.self) -> T? { box?.string(forKey: "3p-" + k).flatMap { try? JSONDecoder().decode(T.self, from: Data($0.utf8)) } }
  static func set<T: Encodable>(_ k: String, _ v: T) { if let d = try? JSONEncoder().encode(v) { box?.set(String(decoding: d, as: UTF8.self), forKey: "3p-" + k) } }
  static func bestKey(_ car: String, _ road: String, _ easy: Bool) -> String { "best-\(car)-\(road)\(easy ? "-easy" : "")" }
}
