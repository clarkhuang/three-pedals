// Which one, and why: the value model with its sliders, the builds, the scores, the numbers, and every source. Words as in 1.x's ui.js, figures from ui.json.
import SwiftUI

struct ComparePage: View { let g: Game; @Environment(\.screen) private var s
  private var wide: Bool { s.size.width > 860 }; private var ui: UIData { g.ui }
  var body: some View {
    VStack(spacing: 0) {
      HStack { Text("Which one, and why").font(.text(16, .semibold)); Spacer(); Button("Close") { g.closeCompare() }.buttonStyle(Flat(on: true, h: 40, pad: 20)) }.padding(.leading, s.left).padding(.trailing, s.right).padding(.top, max(s.safe.top, 12)).padding(.bottom, 10)
      Rule()
      Scroll(axis: .vertical) { VStack(alignment: .leading, spacing: 0) { Verdict(g: g, wide: wide); builds; scores; numbers; words; owners; videos; sources }.frame(maxWidth: 1160, alignment: .leading).padding(.leading, s.left).padding(.trailing, s.right).padding(.top, wide ? 44 : 24).padding(.bottom, 70).frame(maxWidth: .infinity) }
    }.background(Ink.page).foregroundStyle(Ink.hi).tint(Ink.hi)
  }
  private func head(_ t: String, _ sub: String = "") -> some View { VStack(alignment: .leading, spacing: 6) { Text(t).font(.wide(wide ? 24 : 20, .bold)); if !sub.isEmpty { mut(sub) } }.padding(.top, wide ? 60 : 44).padding(.bottom, 14) }
  private func mut(_ t: String, _ z: CGFloat = 15) -> some View { Text(t).font(.text(z)).foregroundStyle(Ink.mid).lineSpacing(2).frame(maxWidth: 720, alignment: .leading).fixedSize(horizontal: false, vertical: true) }
  @ViewBuilder private func trio<V: View>(@ViewBuilder _ v: @escaping (CarInfo) -> V) -> some View { if wide { HStack(alignment: .top, spacing: 24) { ForEach(ui.cars, id: \.id) { v($0).frame(maxWidth: .infinity, alignment: .leading) } } } else { VStack(alignment: .leading, spacing: 26) { ForEach(ui.cars, id: \.id) { v($0) } } } }

  private var builds: some View { VStack(alignment: .leading, spacing: 0) { head("The three builds"); trio { c in VStack(alignment: .leading, spacing: 10) {
    Button { g.photos = .init(car: c.id) } label: { Pic("photos/\(c.id)0.webp").aspectRatio(16.0 / 9, contentMode: .fit).clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous)) }.buttonStyle(Bare()).accessibilityLabel("\(c.name), open the photos")
    HStack { Text(c.name).font(.text(18, .semibold)); Spacer(); Out("Open it on porsche.com", ui.photos.links[c.id]!, 14) }
    let on = g.loaded.contains(c.id); Button { g.set(full: !on, c.id) } label: { Text(on ? "Comparing it fully optioned, \(usd(c.loaded.price))" : "Comparing your build, \(usd(c.price))") }.buttonStyle(Flat(on: on, h: 36, pad: 13, size: 14)).help("Switch between your build and the fully optioned car") } } } }

  private var scores: some View { VStack(alignment: .leading, spacing: 0) { head("How each car scored to drive", "My scores out of 10, set from the reviews, tests and owner comments below. They are judgement, not measurement.")
    Table3(g: g, rows: ui.roi.crit.map { k in let v = ui.order.map { ui.roi.score[$0]![k.k]! }; return .init(k.n, "\(Int((k.w * 100).rounded()))%", v.map(one), v.map { $0 == v.max() }) } + [{ let v = ui.order.map { ui.roi.score[$0]!["trk"]! }; return .init("On track", "weighted by the slider", v.map(one), v.map { $0 == v.max() }) }()]) } }
  private func one(_ v: Double) -> String { v.formatted(.number.precision(.fractionLength(1))) }

  private var numbers: some View { func row(_ n: String, _ best: String?, _ f: (CarInfo) -> String) -> Table3.Row { .init(n, "", ui.cars.map(f), ui.order.map { $0 == best }) }
    return VStack(alignment: .leading, spacing: 0) { head("The numbers"); Table3(g: g, rows: [
      row("Price as built", ui.cars.min { g.price($0) < g.price($1) }!.id) { usd(g.price($0)) + (g.loaded.contains($0.id) ? "†" : "") }, row("Engine", nil) { $0.turbo ? "3.0 L twin turbo" : "4.0 L, no turbos" }, row("Power", "g") { "\($0.hp) hp" }, row("Torque", nil) { "\($0.tq) lb-ft at \($0.tqRpm) rpm" }, row("Redline", "g") { big($0.redline) + " rpm" }, row("Weight", "g") { big(Double($0.lb)) + " lb" }, row("0-60 mph", "g") { $0.sixty.formatted() + " s" }, row("Top speed", "g") { "\($0.top) mph" }, row("Top of second gear", nil) { "\($0.second) mph" }, row("Nürburgring", "g") { ui.laps[$0.id]!.t ?? "about 7:45*" }])
      mut("* \(ui.laps["t"]!.n) S: \(ui.laps["s"]!.n) GT3: \(ui.laps["g"]!.n)", 14).padding(.top, 14); if !g.loaded.isEmpty { mut("† The fully optioned car, priced in Porsche’s US configurator on December 23, 2026. Its other figures here are those of your build: Porsche gives none for it.", 14).padding(.top, 8) } } }

  private var words: some View { VStack(alignment: .leading, spacing: 0) { head("What reviewers wrote")
    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 14, alignment: .top), count: wide ? 2 : 1), alignment: .leading, spacing: 14) { ForEach(ui.quotes.indices, id: \.self) { i in let q = ui.quotes[i]
      HStack(alignment: .top, spacing: 14) { Mark(id: q.c); VStack(alignment: .leading, spacing: 8) { Text(q.p ?? "“\(q.q!)”").font(.text(18, .semibold)).lineSpacing(2).fixedSize(horizontal: false, vertical: true); Out(q.by, q.u, 14) } }.padding(18).frame(maxWidth: .infinity, alignment: .leading).background(Ink.card, in: RoundedRectangle(cornerRadius: 18, style: .continuous)) } } } }
  private var owners: some View { VStack(alignment: .leading, spacing: 0) { head("What owners say"); VStack(alignment: .leading, spacing: 14) { ForEach(ui.owners.indices, id: \.self) { i in VStack(alignment: .leading, spacing: 3) { Text(ui.owners[i][0]).font(.text(16)).fixedSize(horizontal: false, vertical: true); Out("Rennlist thread", ui.owners[i][1], 14) } } }.frame(maxWidth: 760, alignment: .leading) } }
  private var videos: some View { VStack(alignment: .leading, spacing: 0) { head("Hear and see the real cars", "The engine sound in this game is synthesised. These are the real thing."); trio { c in VStack(alignment: .leading, spacing: 11) { Text(c.name).font(.text(17, .semibold)); ForEach(ui.videos[c.id]!, id: \.[1]) { v in Out(v[0], v[1], 15) } } } } }
  private var sources: some View { VStack(alignment: .leading, spacing: 0) { head("Sources and how this was made")
    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 24, alignment: .leading), count: wide ? 2 : 1), alignment: .leading, spacing: 11) { ForEach(ui.sources, id: \.[1]) { Out($0[0], $0[1], 15) } }.padding(.bottom, 20)
    mut("The film is one lap of the Nürburgring, not a race result: the two quicker cars hold back to stay with the T, and all three cross the line in value order. When you drive in manual, your car is never handicapped, but on the circuits the other two wait for you: they ease off when far ahead and push when far behind. In Easy mode the other two match your average pace and come back to you over the lap, so where you finish depends on how cleanly you steer, not on which car you picked. Compare lap times, not finishing places. Their normal pace comes from published Nürburgring laps. The car bodies are measured from Porsche’s configurator pictures: seven matching views of each car. The photos and cockpits are Porsche’s own renders of your two builds and of a Carrera S with MT Package. Not made or endorsed by Porsche.", 14).padding(.bottom, 12)
    mut(ui.credits, 14) } }
}

// a link that opens in the browser
struct Out: View { let t: String, u: String, z: CGFloat; init(_ t: String, _ u: String, _ z: CGFloat) { self.t = t; self.u = u; self.z = z }; @Environment(\.picture) private var picture
  var body: some View { if picture { face } else { Link(destination: URL(string: u)!) { face } } } // a Link does not draw off screen
  private var face: some View { Text("\(t) \(Image(systemName: "arrow.up.right"))").font(.text(z)).foregroundStyle(Ink.hi.opacity(0.85)).multilineTextAlignment(.leading).underline(true, color: Ink.hi.opacity(0.25)) } }

private struct Table3: View { struct Row { let n, sub: String, v: [String], best: [Bool]; init(_ n: String, _ s: String, _ v: [String], _ b: [Bool]) { self.n = n; sub = s; self.v = v; best = b } }
  let g: Game, rows: [Row]; @Environment(\.screen) private var s
  var body: some View { let small = s.size.width < 620, z: CGFloat = small ? 13 : 16
    VStack(spacing: 0) {
      line(small) { Text("") } cells: { i in HStack(spacing: 7) { Mark(id: g.ui.order[i]).frame(height: 14); Text(g.ui.cars[i].name) }.font(.text(z, .semibold)) }
      ForEach(rows.indices, id: \.self) { r in Rule(); line(small) { small ? Text("\(rows[r].n)\(rows[r].sub.isEmpty ? "" : "\n")\(Text(rows[r].sub).foregroundStyle(Ink.low))") : Text("\(rows[r].n)  \(Text(rows[r].sub).font(.text(13)).foregroundStyle(Ink.low))") } cells: { i in Text(rows[r].v[i]).font(.text(z, rows[r].best[i] ? .bold : .regular)).foregroundStyle(rows[r].best[i] ? Ink.hi : Ink.mid).monospacedDigit().multilineTextAlignment(.trailing) } }
    }.font(.text(z)) }
  private func line<A: View, B: View>(_ small: Bool, @ViewBuilder _ a: () -> A, @ViewBuilder cells: @escaping (Int) -> B) -> some View { HStack(alignment: .top, spacing: small ? 8 : 16) { a().frame(maxWidth: .infinity, alignment: .leading); ForEach(0..<3, id: \.self) { cells($0).frame(width: small ? (s.size.width - 48) * 0.235 : 210, alignment: .trailing) } }.padding(.vertical, small ? 9 : 11) } }

// the answer, the bars and the sliders behind them
private struct Verdict: View { let g: Game, wide: Bool; @Environment(\.screen) private var s
  var body: some View { let v = g.value, a = g.assume, w = g.ui.car(v.first), n = g.ui.car(v.order[1]), gap = (v[v.first].roi / v[v.order[1]].roi - 1) * 100
    VStack(alignment: .leading, spacing: 0) {
      Text("\(w.name): the most driving for the money").font(.wide(s.phone ? 27 : 42, .heavy)).tracking(-0.6).fixedSize(horizontal: false, vertical: true)
      Text("\(gap < 4 ? "It is close. " : "")\(w.name) gives \(two(v[w.id].roi)) points of driving experience per $10,000 of ownership cost, \(Int(gap.rounded()))% ahead of the \(n.name). \(w.id == "t" ? "The GT3 is the better car to drive, but on these assumptions it costs \(thousands(v["g"].cost - v["t"].cost)) more over \(Int(a.years)) years. Get one at sticker that holds its value, and stop counting what the money could earn elsewhere, and it wins instead." : w.id == "g" ? "That depends on buying it near sticker and on it holding its value." : "")").font(.text(wide ? 18 : 16)).foregroundStyle(Ink.hi.opacity(0.85)).lineSpacing(3).frame(maxWidth: 760, alignment: .leading).fixedSize(horizontal: false, vertical: true).padding(.top, 14)
      let split = wide ? AnyLayout(HStackLayout(alignment: .top, spacing: 36)) : AnyLayout(VStackLayout(alignment: .leading, spacing: 20))
      split { bars(v).frame(maxWidth: .infinity); sliders.frame(maxWidth: wide ? 380 : .infinity) }.padding(.top, 28)
      Text("T and S lose 11.1% of sticker over five years, the \(Text(.init("[iSeeCars average for the 911](\(g.ui.sources[5][1]))")).underline()), scaled to the years you pick. Markup, GT3 value kept, and yearly running costs (T \(usd(a.run["t"]!)), S \(usd(a.run["s"]!)), GT3 \(usd(a.run["g"]!))) are my assumptions. Ask your dealer for real quotes.").font(.text(14)).foregroundStyle(Ink.mid).lineSpacing(2).frame(maxWidth: 760, alignment: .leading).fixedSize(horizontal: false, vertical: true).padding(.top, 22)
    } }
  private func two(_ v: Double) -> String { v.formatted(.number.precision(.fractionLength(2))) }
  private func bars(_ v: Value) -> some View { let m = v.order.map { v[$0].roi }.max()!
    return VStack(spacing: 0) { ForEach(v.order, id: \.self) { id in let r = v[id]; Rule()
      HStack(spacing: wide ? 22 : 14) { Pic("side_\(id).webp").aspectRatio(1600.0 / 480, contentMode: .fit).frame(width: wide ? 160 : 92)
        VStack(alignment: .leading, spacing: 7) { HStack(alignment: .firstTextBaseline) { Text(g.ui.car(id).name).font(.text(18, .semibold)); Spacer(); Text(two(r.roi)).font(.wide(22, .bold)).monospacedDigit().contentTransition(.numericText()) }
          Capsule().fill(.white.opacity(0.09)).frame(height: 8).overlay(alignment: .leading) { GeometryReader { q in Capsule().fill(Ink.car(id)).frame(width: q.size.width * r.roi / m) } }
          Text("\(r.xp.formatted(.number.precision(.fractionLength(1))))/10 to drive. \(thousands(r.cost)) over \(Int(g.assume.years)) years: \(r.loss < 0 ? thousands(-r.loss) + " gained in value" : thousands(r.loss) + " lost value"), \(thousands(r.cap)) tied-up money, \(thousands(r.run)) running.").font(.text(14)).foregroundStyle(Ink.mid).fixedSize(horizontal: false, vertical: true) } }.padding(.vertical, 18) } }.animation(.snappy(duration: 0.3), value: g.assume) }
  private var sliders: some View { @Bindable var g = g; let a = g.assume
    return VStack(alignment: .leading, spacing: 13) {
      one("Time on track", "\(Int(a.track))%", 0...100, 5, $g.assume.track); one("Years you keep it", "\(Int(a.years))", 2...10, 1, $g.assume.years); one("GT3 dealer markup", usd(a.markup * 1000), 0...80, 5, $g.assume.markup); one("GT3 value kept, share of sticker", "\(Int(a.keep))%", 70...125, 5, $g.assume.keep); one("Return your money could earn", "\(a.money.formatted())%", 0...8, 0.5, $g.assume.money)
      Button("Reset") { g.assume = g.ui.roi.def }.buttonStyle(Flat(h: 40)).disabled(a == g.ui.roi.def).opacity(a == g.ui.roi.def ? 0.45 : 1)
    }.padding(20).background(Ink.card, in: RoundedRectangle(cornerRadius: 24, style: .continuous)) }
  private func one(_ n: String, _ t: String, _ r: ClosedRange<Double>, _ st: Double, _ b: Binding<Double>) -> some View { VStack(spacing: 2) { HStack { Text(n).font(.text(14)).foregroundStyle(Ink.hi.opacity(0.85)); Spacer(); Text(t).font(.text(15, .semibold)).monospacedDigit() }; Bar(label: n, range: r, step: st, v: b) } }
}
