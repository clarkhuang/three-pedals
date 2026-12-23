// The end of a run, and the podium after the film.
import SwiftUI

struct ResultPanel: View { let g: Game, o: Outcome; @Environment(\.screen) private var s; @State private var shown = false
  private var title: String { o.rivals ? ["You won", "Second", "Third"][min(2, max(0, o.place - 1))] : "Done" }
  var body: some View {
    let panel = VStack(alignment: .leading, spacing: 0) {
      if s.low { HStack(alignment: .firstTextBaseline) { Text(title).font(.wide(28, .heavy)); Spacer(); time(30) }; under.padding(.top, 2) } else { Text(title).font(.wide(s.phone ? 34 : 46, .heavy)).tracking(-0.8); time(s.phone ? 40 : 54).padding(.top, s.phone ? 10 : 18); under.padding(.top, 4) }
      let L = lines; if !L.isEmpty { VStack(alignment: .leading, spacing: 0) { ForEach(L.indices, id: \.self) { i in Rule(); VStack(alignment: .leading, spacing: 3) { HStack(alignment: .firstTextBaseline) { Text(L[i].0).font(.text(15, .semibold)); Spacer(); Text(L[i].1).font(.wide(17, .bold)).monospacedDigit() }; if !L[i].2.isEmpty { Text(L[i].2).font(.text(13)).foregroundStyle(Ink.mid).fixedSize(horizontal: false, vertical: true) } }.padding(.vertical, s.low ? 7 : 11) } }.padding(.top, s.low ? 8 : 18) }
      buttons.padding(.top, s.low ? 8 : 14)
    }.padding(s.phone ? 20 : 30).frame(maxWidth: s.low ? 560 : 500).panel(32).foregroundStyle(Ink.hi)
    ZStack { LinearGradient(colors: [.black.opacity(0.6), .black.opacity(0.1)], startPoint: .leading, endPoint: .trailing)
      Group { if s.low { ViewThatFits(in: .vertical) { panel; ScrollView { panel } } } else { panel } }.padding(.leading, s.low ? s.left : s.tall ? 16 : 56).padding(.trailing, s.tall ? 16 : s.right).padding(.bottom, s.tall ? max(s.safe.bottom, 16) : s.low ? 8 : 0).padding(.top, s.low ? 8 : 0).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: s.tall ? .bottom : .leading) }
  }
  private func time(_ z: CGFloat) -> some View { Text(clock(o.time)).font(.wide(z, .bold)).monospacedDigit().tracking(-z * 0.02).foregroundStyle(o.best && o.old != nil ? Ink.easy : Ink.hi) }
  private var under: some View { Text("\(g.ui.car(o.car).name), \(o.start == nil ? o.road.name : "Karussell to the finish")\(o.easy ? ". \(Int((o.clean * 100).rounded()))% of it on a clean line" : "")\(o.best && o.old != nil ? ". Your best yet" : "")").font(.text(15)).foregroundStyle(Ink.mid).fixedSize(horizontal: false, vertical: true) }
  // what to measure it against, with the same words about what is published and what is simulated
  private var lines: [(String, String, String)] { var L: [(String, String, String)] = []
    if o.full, let old = o.old { L.append((o.best ? "Your best before" : "Your best", clock(old), "")) }
    if o.full && o.road.id == "ring" { let l = g.ui.laps[o.car]!; L.append((l.t == nil ? "Simulated lap" : "Published lap", l.t ?? "about 7:45", l.n)) }
    if o.full && o.sim > 0 { let e = g.ui.logged[o.road.id]; L.append(("Simulated lap for this car", clock(o.sim), "I found no published lap of \(o.car == "g" ? "this exact GT3" : "it") here.\(e.map { " For scale, \($0.g) is \($0.n)." } ?? "")")) }
    return L }
  private var buttons: some View { let others = g.ui.cars.filter { $0.id != o.car }
    return VStack(spacing: 8) {
      if s.low { HStack(spacing: 8) { Button("Go again") { g.again() }.buttonStyle(Go(h: 44, size: 16, wide: true)).keyboardShortcut(.defaultAction); tries(others) }; HStack(spacing: 8) { rest } }
      else { Button("Go again") { g.again() }.buttonStyle(Go(h: 56, size: 19, wide: true)).keyboardShortcut(.defaultAction); HStack(spacing: 8) { tries(others) }; HStack(spacing: 8) { rest } }
    } }
  private func tries(_ L: [CarInfo]) -> some View { ForEach(L, id: \.id) { c in Button { g.again(c.id) } label: { Text("Try the \(c.name)").minimumScaleFactor(0.75) }.buttonStyle(Flat(pad: 8, wide: true)) } }
  @ViewBuilder private var rest: some View { Button { g.home(); g.compare = true } label: { Text("Compare the numbers").minimumScaleFactor(0.75) }.buttonStyle(Flat(pad: 8, wide: true)); Button("Menu") { g.home() }.buttonStyle(Flat(pad: 8, wide: true)) }
}

struct PodiumPage: View { let g: Game; @Environment(\.screen) private var s
  // what is said has to stay true for the version of each car that was picked, and for the sliders
  private func why(_ v: Value, _ id: String) -> String { let c = { (k: String) in v[k].cost }; switch id {
    case "t": return "It asks you to shift, it plays at speeds you can use, and it costs \(c("t") <= min(c("s"), c("g")) ? "the least" : "little") to own."
    case "s": return "More shove than the T\(c("s") < c("t") * 1.15 ? " for not much more money" : ""), with the same six-speed."
    default: return "The best thing here to drive, bought at a price that lets it hold its value." } }
  var body: some View { let v = g.value, w = g.ui.car(v.first)
    ZStack(alignment: .bottom) {
      LinearGradient(stops: [.init(color: .clear, location: s.tall ? 0.3 : 0.36), .init(color: .black.opacity(0.85), location: 1)], startPoint: .top, endPoint: .bottom)
      VStack(alignment: .leading, spacing: s.low ? 8 : 14) {
        Text("\(w.name) takes it").font(.wide(s.phone ? (s.low ? 26 : 30) : 54, .heavy)).tracking(-0.8).lineLimit(1).minimumScaleFactor(0.7)
        Text("\(why(v, w.id)) The finishing order is driving experience per dollar. On raw pace the GT3 is quickest.").font(.text(s.phone ? 14 : 17)).foregroundStyle(Ink.hi.opacity(0.85)).frame(maxWidth: 760, alignment: .leading).fixedSize(horizontal: false, vertical: true)
        if s.tall && s.phone { VStack(spacing: 6) { places(v) } } else { HStack(spacing: 10) { places(v) } }
        let go = Button { g.drive(w.id) } label: { Text("Drive the \(w.name)") }
        if s.tall && s.phone { VStack(spacing: 8) { go.buttonStyle(Go(h: 54, size: 18, wide: true)); HStack(spacing: 8) { more(true) } } } else { HStack(spacing: 10) { go.buttonStyle(Go(h: s.low ? 44 : 52, size: s.low ? 15 : 18)); more(false) } }
      }.overRoad().padding(.leading, s.left).padding(.trailing, s.right).padding(.bottom, max(s.safe.bottom, s.phone ? 12 : 32)).frame(maxWidth: .infinity, alignment: .leading)
    }.foregroundStyle(Ink.hi).onAppear { let h = s.size.height; tp_clear(0, 0.04, 1, Float((h - (s.low ? 230 : s.tall ? 420 : 330)) / h)) } }
  private func places(_ v: Value) -> some View { ForEach(Array(v.order.enumerated()), id: \.element) { i, id in let r = v[id], q = RoundedRectangle(cornerRadius: s.phone ? 16 : 20, style: .continuous)
    HStack(alignment: .top, spacing: s.phone ? 11 : 16) { Text("\(i + 1)").font(.wide(s.phone ? 26 : 40, .heavy)).foregroundStyle(i == 0 ? .white : Ink.car(id)); VStack(alignment: .leading, spacing: 2) { Text(g.ui.car(id).name).font(.text(s.phone ? 16 : 20, .bold)); Text(s.low ? "\(r.xp.formatted(.number.precision(.fractionLength(1)))) to drive, \(thousands(r.cost)) to own" : "\(r.xp.formatted(.number.precision(.fractionLength(1)))) out of 10 to drive, \(thousands(r.cost)) over \(Int(g.assume.years)) years").font(.text(s.phone ? 12.5 : 14)).foregroundStyle(Ink.hi.opacity(0.85)).lineLimit(2); Text("\(r.roi.formatted(.number.precision(.fractionLength(2)))) points per $10,000").font(.text(s.phone ? 12.5 : 14, .semibold)).lineLimit(1).minimumScaleFactor(0.85) }; Spacer(minLength: 0) }
      .padding(.horizontal, s.phone ? 14 : 20).padding(.vertical, s.phone ? 9 : 14).frame(maxWidth: .infinity).background { if i == 0 { q.fill(Ink.red) } }.glass(q, tint: .black.opacity(0.4)) } }
  @ViewBuilder private func more(_ wide: Bool) -> some View { ForEach([("Check the maths", { g.compare = true }), ("Replay the film", { g.film() }), ("Menu", { g.home() })], id: \.0) { n, f in Button(action: f) { Text(n).minimumScaleFactor(0.8).frame(maxWidth: wide ? .infinity : nil) }.buttonStyle(Pill(pad: wide ? 8 : 18, size: wide ? 14 : 15)) } }
}
