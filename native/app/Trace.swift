// How far ahead of your own best you are, while you drive: the time at every 50 metres of a whole run, kept with the best one.
import Foundation

struct Trace {
  static let step = 50.0
  private(set) var mine: [Double] = [], old: [Double] = [], key = ""
  static func name(_ best: String) -> String { best.replacingOccurrences(of: "best-", with: "trace-") }
  // a new run, or Easy and Manual changed places: each has a best of its own
  mutating func begin(_ k: String, again: Bool) { if again && !mine.isEmpty { mine = [] }; if k != key { key = k; old = Store.get(Self.name(k)) ?? [] } }
  // `along`: metres since the start. The answer changes when the next mark is passed, and is nil until then
  mutating func pass(_ along: Double, _ time: Double) -> Double? {
    let i = mine.count, at = Double(i) * Self.step; guard along >= at, along < at + 400 else { return nil } // further on than that is the start line seen from behind
    mine.append((time * 100).rounded() / 100); return i > 1 && i < old.count ? mine[i] - old[i] : nil
  }
  // share: a best from before these were kept has no marks, so the next whole run lends it its own, shrunk to that time
  mutating func keep(_ share: Double = 1) { old = mine.map { ($0 * share * 100).rounded() / 100 }; Store.set(Self.name(key), old) }
}
