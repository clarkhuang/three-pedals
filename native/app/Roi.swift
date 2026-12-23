// The value model of js/roi.js: driving experience per $10,000 of ownership. Scores and starting assumptions come from ui.json; `Three Pedals UI --check-roi` compares every result with js/roi.js.
import Foundation

struct Worth { let id: String, xp, road, paid, kept, loss, cap, run, cost, perYear, roi: Double }
struct Value {
  let r: [String: Worth], order: [String]
  var first: String { order[0] }
  subscript(_ id: String) -> Worth { r[id]! }
  init(_ a: Assume, _ d: UIData = Res.ui, price: (CarInfo) -> Double = { $0.price }) {
    var r: [String: Worth] = [:]
    for c in d.cars {
      let list = price(c), q = d.roi.score[c.id]!, road = d.roi.crit.reduce(0) { $0 + q[$1.k]! * $1.w }, f = a.track / 100, xp = road * (1 - f) + q["trk"]! * f, g = c.id == "g"
      let paid = list + (g ? a.markup * 1000 : 0), kept = g ? list * a.keep / 100 : list * (1 - 0.111 * a.years / 5), loss = paid - kept, cap = paid * a.money / 100 * a.years, run = a.run[c.id]! * a.years, cost = max(8000, loss + cap + run)
      r[c.id] = Worth(id: c.id, xp: xp, road: road, paid: paid, kept: kept, loss: loss, cap: cap, run: run, cost: cost, perYear: cost / a.years, roi: xp / (cost / 10000))
    }
    self.r = r; order = d.order.enumerated().sorted { (r[$0.element]!.roi, -$0.offset) > (r[$1.element]!.roi, -$1.offset) }.map(\.element)
  }
  // -> how many of the cases in roi-check.json differ
  static func check(_ url: URL) throws -> (cases: Int, wrong: Int, worst: Double) {
    struct Case: Decodable { let a: [Double], order: String, r: [Double] }; let L = try JSONDecoder().decode([Case].self, from: Data(contentsOf: url)); var bad = 0, worst = 0.0
    for c in L { var a = Res.ui.roi.def; (a.track, a.years, a.markup, a.keep, a.money) = (c.a[0], c.a[1], c.a[2], c.a[3], c.a[4]); let v = Value(a), mine = Res.ui.order.flatMap { i in let w = v[i]; return [w.xp, w.cost, w.loss, w.cap, w.run, w.roi] }, e = zip(mine, c.r).map { abs($0 - $1) / max(1, abs($1)) }.max()!; worst = max(worst, e); if e > 1e-9 || v.order.joined() != c.order { bad += 1 } }
    return (L.count, bad, worst)
  }
}
