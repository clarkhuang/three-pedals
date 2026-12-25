// The driving display and the film's captions. Everything sits at the edges; the road stays clear.
import SwiftUI

struct Hud: View { let g: Game; @Environment(\.screen) private var s
  var body: some View {
    ZStack {
      LinearGradient(colors: [.black.opacity(0.5), .clear], startPoint: .top, endPoint: .bottom).frame(height: s.phone ? 130 : 190).frame(maxHeight: .infinity, alignment: .top)
      if !s.phone { RadialGradient(colors: [.black.opacity(0.5), .clear], center: .center, startRadius: 40, endRadius: 210).frame(width: 420, height: 420).offset(x: 60, y: 60).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing) }
      let drop: CGFloat = s.phone && s.tall ? 52 : 0
      Timing(g: g, small: s.phone).overRoad().padding(.leading, s.left).padding(.top, s.top + drop + (s.low ? 6 : 4)).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      RoadMap(g: g).frame(width: s.phone ? 88 : 150, height: s.phone ? 88 : 150).padding(.trailing, s.right).padding(.top, s.top + drop + 4).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topTrailing)
      if !(g.inside && g.dash) { if s.phone { if s.low { Revs(g: g).frame(width: 250).padding(.top, s.top + 50).frame(maxHeight: .infinity, alignment: .top) } } else { Dial(g: g).frame(width: 236, height: 236).padding(.trailing, s.right).padding(.bottom, max(s.bottom, 26) + (s.touch && !g.padUsed ? (g.easy ? 112 : 180) : 0)).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing) } }
      Sliding(g: g, small: s.phone).padding(.bottom, !s.touch ? 74 : s.phone && s.tall ? s.bottom + (g.easy ? 160 : 220) : max(s.bottom, 26)).frame(maxHeight: .infinity, alignment: .bottom) // on an upright phone the pedals reach across the middle, so it goes above the rev counter
      if !s.touch { KeyHint(g: g).padding(.leading, s.left).padding(.trailing, 320).padding(.bottom, 24).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading) }
    }.allowsHitTesting(false)
  }
}
private struct KeyHint: View { let g: Game; var body: some View { Text(g.hint).font(.text(14, .medium)).foregroundStyle(Ink.hi.opacity(0.9)).overRoad().opacity(g.live.time > 9 ? 0 : 1).animation(.easeInOut(duration: 0.6), value: g.live.time > 9) } }

// where you are, how long it has taken, who is ahead
private struct Timing: View { let g: Game, small: Bool
  var body: some View { let best = Store.get(Store.bestKey(g.carInfo.id, g.roadInfo.id, g.easy), Double.self)
    VStack(alignment: .leading, spacing: 0) {
      Text(g.section).font(.text(small ? 14 : 17, .semibold)).foregroundStyle(Ink.hi.opacity(0.92)).contentTransition(.opacity).animation(.easeOut(duration: 0.25), value: g.section)
      Clock(g: g, size: small ? 25 : 38)
      if let best { HStack(spacing: 8) { Text("Best \(clock(best))").foregroundStyle(Ink.mid); if let a = g.ahead { Text("\(a < 0 ? "−" : "+")\(abs(a).formatted(.number.precision(.fractionLength(1))))").fontWeight(.bold).foregroundStyle(a < 0 ? Ink.easy : Ink.hi).accessibilityLabel(a < 0 ? "\(abs(a).formatted(.number.precision(.fractionLength(1)))) seconds ahead of your best" : "\(a.formatted(.number.precision(.fractionLength(1)))) seconds behind your best") } }.font(.text(small ? 12 : 14, .medium)).monospacedDigit() }
      if g.live.cars.count > 1 { Standings(g: g, small: small).padding(.top, small ? 8 : 14) }
      if g.easy { Clean(g: g, small: small).padding(.top, small ? 9 : 14) } else if g.helpOff { Text("Stability control off").font(.text(small ? 12 : 14, .medium)).foregroundStyle(Ink.hi.opacity(0.8)).padding(.top, small ? 9 : 14) }
    } } }
private struct Clock: View { let g: Game, size: CGFloat; var body: some View { Text(clock(g.live.time)).font(.wide(size, .bold)).monospacedDigit().tracking(-size * 0.02) } }
private struct Standings: View { let g: Game, small: Bool
  var body: some View { let L = g.live.cars.sorted { $0.gap > $1.gap }, me = g.live.cars.first?.car
    VStack(alignment: .leading, spacing: small ? 3 : 5) { ForEach(Array(L.enumerated()), id: \.element.car) { i, c in let q = g.ui.cars[c.car], mine = c.car == me
      HStack(spacing: 7) { Text("\(i + 1)").font(.wide(small ? 12 : 14, .bold)).monospacedDigit().frame(width: small ? 10 : 13, alignment: .leading); Mark(id: q.id).frame(height: small ? 13 : 16); Text(q.name).font(.text(small ? 13 : 15, mine ? .bold : .medium)); if !mine { Text("\(c.gap > 0 ? "+" : "−")\(Int(abs(c.gap).rounded())) m").font(.text(small ? 12 : 14)).monospacedDigit().foregroundStyle(Ink.hi.opacity(0.85)) } }.opacity(mine ? 1 : 0.86)
    } }.animation(.snappy(duration: 0.35), value: L.map(\.car)) } }
private struct Clean: View { let g: Game, small: Bool
  var body: some View { let f = g.live.flow, hot = f > 0.92; HStack(spacing: 9) { Text("Clean line").font(.text(small ? 12 : 14, .medium)); Capsule().fill(.white.opacity(0.25)).frame(width: small ? 76 : 112, height: 5).overlay(alignment: .leading) { Capsule().fill(hot ? Ink.easy : Ink.hi).frame(width: (small ? 76 : 112) * f) } } } }

// which end of the car is letting go, and the lamp a 911 lights when its stability control is at work
private struct Sliding: View { let g: Game, small: Bool
  var body: some View { let v = g.live, on = v.saving > 0.5, word = g.letting == 1 ? "Understeer" : g.letting == 2 ? "Oversteer" : on ? "Stability control" : ""
    HStack(spacing: 8) { if on { Image(systemName: "exclamationmark.triangle.fill").font(.system(size: small ? 12 : 15, weight: .bold)).foregroundStyle(Ink.lamp) }; Text(word).font(.text(small ? 14 : 18, .semibold)).foregroundStyle(Ink.hi) }.overRoad().opacity(word.isEmpty ? 0 : 1).animation(.easeOut(duration: 0.15), value: word).accessibilityHidden(word.isEmpty) } }

private struct RoadMap: View { let g: Game
  var body: some View { let r = g.roadInfo; ZStack { RoadShape(r).stroke(.black.opacity(0.45), style: StrokeStyle(lineWidth: 6, lineCap: .round, lineJoin: .round)); RoadShape(r).stroke(Ink.hi, style: StrokeStyle(lineWidth: 2.4, lineCap: .round, lineJoin: .round)); Dots(g: g, r: r) }.padding(7) } }
private struct Dots: View { let g: Game, r: RoadInfo
  var body: some View { let L = g.live.cars; Canvas { x, z in let p = RoadShape.fit(r.line, CGRect(origin: .zero, size: z)), n = r.line.count / 2
    for (i, c) in L.enumerated().reversed() { let f = max(0, c.s) / r.length * Double(r.closed ? n : n - 1), a = Int(f), e = f - Double(a), u = p(a % n), v = p((a + 1) % n), o = CGPoint(x: u.x + (v.x - u.x) * e, y: u.y + (v.y - u.y) * e), k = i == 0 ? 5.5 : 4.0, b = CGRect(x: o.x - k, y: o.y - k, width: k * 2, height: k * 2); if i == 0 { x.fill(Path(ellipseIn: b.insetBy(dx: -2.5, dy: -2.5)), with: .color(.white)) }; x.fill(Path(ellipseIn: b), with: .color(Ink.car(g.ui.cars[c.car].id))); x.stroke(Path(ellipseIn: b), with: .color(.black.opacity(0.7)), lineWidth: 1.2) } } } }

// Rev counter for a Mac or an iPad: open at the bottom, with the gear in the middle, the speed under it, and the two pedals the car is really getting
struct Dial: View { let g: Game
  var body: some View { let v = g.live, c = g.carInfo, mx = c.id == "g" ? 10.0 : 8.0, hot = v.rpm > c.redline * 0.94
    ZStack {
      Canvas { x, z in
        let R = z.width / 2, o = CGPoint(x: R, y: R), a0 = 140.0, a1 = 400.0, an = { (q: Double) in a0 + (a1 - a0) * min(1, q / mx) }; func arc(_ r: Double, _ a: Double, _ b: Double) -> Path { var p = Path(); p.addArc(center: o, radius: r, startAngle: .degrees(a), endAngle: .degrees(b), clockwise: false); return p }
        let red = an(c.redline / 1000), now = an(v.rpm / 1000); x.stroke(arc(R - 7, a0, red), with: .color(.white.opacity(0.22)), lineWidth: 9); x.stroke(arc(R - 7, red, a1), with: .color(Ink.redLine.opacity(0.75)), lineWidth: 9)
        x.stroke(arc(R - 7, a0, now), with: .color(hot ? Ink.redLine : Ink.hi), lineWidth: 9); x.stroke(arc(R - 7, max(a0, now - 1.6), now), with: .color(.white), lineWidth: 17)
        for i in 0...Int(mx) { let a = an(Double(i)) * .pi / 180, past = Double(i) * 1000 >= c.redline; x.draw(Text("\(i)").font(.wide(13, .semibold)).foregroundStyle(past ? Ink.redLine : Ink.hi.opacity(0.85)), at: CGPoint(x: o.x + cos(a) * (R - 29), y: o.y + sin(a) * (R - 29))) }
      }
      VStack(spacing: -4) { Gear(g: g, size: 74, hot: hot); Text("\(Int((v.speed * 2.23694).rounded()))").font(.wide(38, .bold)).monospacedDigit().tracking(-1); Text("mph").font(.text(13, .medium)).foregroundStyle(Ink.mid).padding(.top, 5) }.offset(y: 22)
      HStack { Pedal(v: v.brake, c: Ink.redLine); Spacer(); Pedal(v: v.throttle, c: Ink.hi) }.frame(width: 116, height: 58).offset(y: -9)
    }.overRoad() } }
private struct Pedal: View { let v: Double, c: Color; var body: some View { Capsule().fill(.white.opacity(0.18)).frame(width: 5).overlay(alignment: .bottom) { GeometryReader { q in Capsule().fill(c).frame(height: q.size.height * v).frame(maxHeight: .infinity, alignment: .bottom) } } } }
private struct Gear: View { let g: Game, size: CGFloat, hot: Bool; var body: some View { Text(g.shifting ? "–" : g.gear < 0 ? "R" : "\(max(1, g.gear))").font(.wide(size, .heavy)).foregroundStyle(hot ? Ink.redLine : Ink.hi) } }

// The same read-out for a phone: gear, speed and a bar of revs, one line high
struct Revs: View { let g: Game
  var body: some View { let v = g.live, c = g.carInfo, mx = c.redline * 1.06, hot = v.rpm > c.redline * 0.94
    VStack(spacing: 5) {
      Canvas { x, z in let n = 34, w = z.width / Double(n); for i in 0..<n { let q = (Double(i) + 0.5) / Double(n) * mx, red = q > c.redline * 0.94, on = q <= v.rpm; x.fill(Path(roundedRect: CGRect(x: Double(i) * w + 1, y: 0, width: w - 2, height: z.height), cornerRadius: 1.5), with: .color(on ? (hot || red ? Ink.redLine : Ink.hi) : red ? Ink.redLine.opacity(0.45) : .white.opacity(0.26))) } }.frame(height: 9)
      HStack(alignment: .firstTextBaseline, spacing: 0) { Gear(g: g, size: 30, hot: hot); Spacer(); HStack(alignment: .firstTextBaseline, spacing: 5) { Text("\(Int((v.speed * 2.23694).rounded()))").font(.wide(30, .bold)).monospacedDigit().tracking(-0.6); Text("mph").font(.text(13, .semibold)).foregroundStyle(Ink.hi.opacity(0.8)) } }
    }.overRoad() } }

// ---------------------------------------------------------------- the film
struct FilmHud: View { let g: Game; @Environment(\.screen) private var s
  static func bar(_ z: CGSize) -> CGFloat { z.width / z.height < 2.2 && z.width > z.height ? max(0, 0.5 - z.width / 2.39 / z.height / 2) * z.height : 0 } // widescreen bars, as 1.x's main.js
  var body: some View { let b = Self.bar(s.size)
    ZStack {
      VStack { Rectangle().fill(.black).frame(height: b); Spacer(); Rectangle().fill(.black).frame(height: b) }
      LinearGradient(colors: [.clear, .black.opacity(0.5)], startPoint: .top, endPoint: .bottom).frame(height: 220).padding(.bottom, b).frame(maxHeight: .infinity, alignment: .bottom).opacity(g.caption == nil ? 0 : 1)
      if let c = g.caption { VStack(alignment: .leading, spacing: 4) { Text(c.0).font(.wide(s.phone ? 25 : 44, .heavy)).tracking(-0.5); Text(c.1).font(.text(s.phone ? 15 : 20, .medium)).foregroundStyle(Ink.hi.opacity(0.9)) }.overRoad().padding(.leading, s.left + (s.phone ? 0 : 24)).padding(.trailing, s.right).padding(.bottom, max(b + 26, s.bottom + (s.tall ? 90 : 16))).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading).id(c.0).transition(.opacity.combined(with: .offset(y: 8))) }
      Text(g.section).font(.text(s.phone ? 13 : 16, .semibold)).foregroundStyle(Ink.hi.opacity(0.85)).overRoad().padding(.trailing, s.right).padding(.bottom, b > 60 ? b / 2 - 10 : s.bottom).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
      if g.stirred || g.paused { Progress(g: g).padding(.horizontal, s.left).padding(.bottom, max(6, s.safe.bottom * 0.4)).frame(maxHeight: .infinity, alignment: .bottom).transition(.opacity) }
    }.animation(.easeOut(duration: 0.4), value: g.caption?.0).animation(.easeOut(duration: 0.3), value: g.stirred).allowsHitTesting(false) } }
private struct Progress: View { let g: Game; var body: some View { Capsule().fill(.white.opacity(0.2)).frame(height: 3).overlay(alignment: .leading) { GeometryReader { q in Capsule().fill(Ink.hi).frame(width: q.size.width * g.live.film) } } } }

// From the seat you cannot see which car it is, so say so
struct CarTag: View { let g: Game; @Environment(\.screen) private var s
  var body: some View { let c = g.carInfo, film = g.mode == .film, named = film && g.caption?.0.contains(c.badge) == true, on = g.inside && !named
    HStack(spacing: 11) { Mark(id: c.id).frame(height: s.phone ? 17 : 24); Text(c.badge).font(.wide(s.phone ? 16 : 24, .heavy)) }.padding(.horizontal, s.phone ? 14 : 20).padding(.vertical, s.phone ? 7 : 10).glass(Capsule(), tint: .black.opacity(0.45)).opacity(on ? 1 : 0).animation(.easeOut(duration: 0.2), value: on)
      .padding(.top, film ? (g.stirred ? s.top + 54 : max(FilmHud.bar(s.size) + 16, s.top + 6)) : s.phone ? (s.tall ? s.top + 208 : s.top + 112) : s.top + 58).frame(maxHeight: .infinity, alignment: .top).allowsHitTesting(false).accessibilityHidden(!on) } }
struct Note: View { let g: Game; @Environment(\.screen) private var s
  var body: some View { let on = !g.note.isEmpty; Text(on ? g.note : " ").font(.text(s.phone ? 14 : 16, .medium)).multilineTextAlignment(.center).foregroundStyle(Ink.hi).padding(.horizontal, 18).padding(.vertical, 10).glass(RoundedRectangle(cornerRadius: 21, style: .continuous), tint: .black.opacity(0.4)).padding(.horizontal, 24).opacity(on ? 1 : 0).offset(y: on ? 0 : -6).animation(.easeOut(duration: 0.25), value: on).padding(.top, s.phone ? (s.tall ? s.top + 208 + (g.inside ? 44 : 0) : s.top + 112 + (g.inside ? 42 : 0)) : s.top + (g.inside ? 124 : 62)).frame(maxHeight: .infinity, alignment: .top).allowsHitTesting(false).accessibilityAddTraits(.updatesFrequently) } }
