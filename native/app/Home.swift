// The start screen: the car, the road, Play. Everything else is one press away.
import SwiftUI

struct Home: View { let g: Game; @Environment(\.screen) private var s
  var body: some View {
    ZStack {
      LinearGradient(stops: [.init(color: .black.opacity(0.55), location: 0), .init(color: .clear, location: 0.26), .init(color: .clear, location: 0.5), .init(color: .black.opacity(0.62), location: 1)], startPoint: .top, endPoint: .bottom).allowsHitTesting(false)
      if s.low { sideways } else if s.tall { upright } else { wide }
    }.onAppear(perform: clear).onChange(of: s) { clear() }
  }
  // tell the game which part of the picture is free, so that it puts the car there
  private func clear() { let w = s.size.width, h = s.size.height; if s.low { tp_clear(Float(s.safe.leading / w), 0.24, Float((w - s.safe.leading - side - 12) / w), 0.5) } else if s.tall { let p = Float((h - 360) / h); tp_clear(0, 0.17, 1, p - 0.17) } else { tp_clear(0.02, 0.12, 0.96, Float((h - (w < 1180 ? 328 : 310)) / h) - 0.12) } }
  private var side: CGFloat { min(400, s.size.width * 0.47) }

  private var wide: some View {
    let snug = s.size.width < 1180 // an open iPhone Duo, or a narrow window on an iPad: the full layout is wider than this, and ran off both sides
    return VStack(spacing: 0) {
      HStack(alignment: .top) { VStack(alignment: .leading, spacing: 5) { Text("Three Pedals").font(.wide(34, .heavy)); Text("One of these six-speed 911s is going in your garage. Drive all three.").font(.text(16)).foregroundStyle(Ink.mid) }.overRoad(); Spacer(); Nav(g: g, small: snug) }
      Spacer()
      HStack(alignment: .bottom, spacing: 24) { VStack(alignment: .leading, spacing: 14) { CarName(g: g, size: snug ? 48 : 58); Spec(g: g, size: snug ? 15 : 17); Version(g: g, small: snug) }.overRoad(); Spacer(); VStack(alignment: .trailing, spacing: 14) { Paints(g: g, d: snug ? 22 : 26); Cars(g: g, w: snug ? 122 : 142).padding(6).panel(22) } }.padding(.bottom, 18)
      HStack(spacing: 14) {
        if snug { VStack(spacing: 6) { ForEach([0, 4], id: \.self) { i in HStack(spacing: 6) { ForEach(Array(g.ui.starts.dropFirst(i).prefix(4))) { RoadCard(g: g, r: $0, stacked: false) } } } }.frame(maxWidth: .infinity) } else { HStack(spacing: 4) { ForEach(g.ui.starts) { RoadCard(g: g, r: $0, stacked: true) } }.frame(maxWidth: .infinity) }
        PlayButton(g: g, wide: false, h: snug ? 130 : 112) }.padding(10).panel(30)
    }.padding(.top, s.top + 8).padding(.leading, s.left + 4).padding(.trailing, s.right + 4).padding(.bottom, max(s.safe.bottom, 24))
  }
  private var upright: some View {
    let roomy = s.size.width > 640, m: CGFloat = roomy ? 32 : 16
    return VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .firstTextBaseline) { Text("Three Pedals").font(.wide(roomy ? 40 : 28, .heavy)).overRoad(); Spacer(minLength: 0) }
      Nav(g: g, stretch: !roomy).padding(.top, 12).padding(.leading, max(0, s.safe.leading - m)).padding(.trailing, max(0, s.safe.trailing - m)) // a closed iPhone Duo has its camera and clock in the top right corner
      Spacer()
      VStack(alignment: .leading, spacing: 8) { CarName(g: g, size: roomy ? 52 : 38); Spec(g: g, size: 15); Version(g: g, small: !roomy) }.overRoad().padding(.bottom, 14)
      VStack(spacing: 14) {
        Cars(g: g, w: nil); Paints(g: g, d: 25, stretch: true)
        if roomy { LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 4), spacing: 6) { ForEach(g.ui.starts) { RoadCard(g: g, r: $0, stacked: false) } } } else { RoadStrip(g: g).padding(.horizontal, -12) }
        PlayButton(g: g, wide: true, h: 58)
      }.padding(12).panel(32)
    }.padding(.top, s.top + 4).padding(.horizontal, m).padding(.bottom, max(s.safe.bottom - 10, 12))
  }
  private var sideways: some View {
    HStack(spacing: 12) {
      VStack(alignment: .leading, spacing: 0) { Text("Three Pedals").font(.wide(24, .heavy)).overRoad(); Nav(g: g, small: true).padding(.top, 9); Spacer(); CarName(g: g, size: 34).overRoad(); Spec(g: g, size: 14).overRoad().padding(.top, 6); Version(g: g, small: true).padding(.top, 8) }.frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 4)
      VStack(spacing: 0) { Cars(g: g, w: nil); Spacer(minLength: 4); Paints(g: g, d: 24, stretch: true); Spacer(minLength: 4); RoadStrip(g: g, rows: 2).padding(.horizontal, -12); Spacer(minLength: 6); PlayButton(g: g, wide: true, h: 54) }.padding(12).frame(width: side).panel(30)
    }.padding(.leading, s.left).padding(.trailing, max(12, s.safe.trailing - 14)).padding(.top, 14).padding(.bottom, max(14, s.safe.bottom - 4))
  }
}

private struct Nav: View { let g: Game; var stretch = false, small = false
  var body: some View { GlassEffectContainer(spacing: 4) { HStack(spacing: stretch || small ? 6 : 8) { item("Film", "film", { g.film() }); item("Photos", "photo.on.rectangle", { g.photos = .init(car: g.pick.car) }); item("Compare", "chart.bar.xaxis", { g.compare = true }); item("Settings", "gearshape", { g.settings = true }) } } }
  private func item(_ n: String, _ i: String, _ f: @escaping () -> Void) -> some View { Button(action: f) { if stretch || small { Text(n).minimumScaleFactor(0.8).frame(maxWidth: stretch ? .infinity : nil) } else { Label(n, systemImage: i) } }.buttonStyle(Pill(pad: stretch ? 4 : small ? 11 : 16, size: stretch || small ? 14 : 15)).help(n == "Film" ? "\(g.ui.film.seconds / 60) min \(g.ui.film.seconds % 60) s, sound on" : "") } }

private struct CarName: View { let g: Game, size: CGFloat
  var body: some View { VStack(alignment: .leading, spacing: 0) { Text("2027 Porsche 911").font(.text(max(13, size * 0.28), .semibold)).foregroundStyle(Ink.mid); Text(g.picked.name).font(.wide(size, .heavy)).tracking(-size * 0.02).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.opacity) }.animation(.easeOut(duration: 0.2), value: g.pick.car) } }
private struct Spec: View { let g: Game, size: CGFloat
  var body: some View { let c = g.picked; HStack(spacing: size * 1.3) { part("\(c.hp)", "hp"); part(c.sixty.formatted(), "s to 60 mph"); part(usd(g.price(c)), g.full ? "fully optioned" : "as built") }.lineLimit(1).fixedSize() }
  private func part(_ a: String, _ b: String) -> some View { HStack(alignment: .firstTextBaseline, spacing: 5) { Text(a).font(.wide(size, .bold)).monospacedDigit(); Text(b).font(.text(size * 0.88)).foregroundStyle(Ink.mid) } } }
// the owner's build, or the same car with nearly every option
private struct Version: View { let g: Game; var small = false
  var body: some View { VStack(alignment: .leading, spacing: 7) { HStack(spacing: 2) { side("Your build", false); side("Fully optioned", true) }.padding(3).panel(21); if g.full && !small { Text(g.picked.loaded.has.joined(separator: ", ")).font(.text(14)).foregroundStyle(Ink.mid).lineLimit(3).frame(maxWidth: 520, alignment: .leading).fixedSize(horizontal: false, vertical: true).transition(.opacity) } } }
  private func side(_ n: String, _ v: Bool) -> some View { let on = g.full == v; return Button { withAnimation(.snappy(duration: 0.22)) { g.set(full: v) } } label: { Text(n).font(.text(14, .semibold)).foregroundStyle(on ? Ink.dark : Ink.hi).fixedSize().padding(.horizontal, 14).frame(height: 36).background(on ? AnyShapeStyle(Ink.hi) : AnyShapeStyle(.clear), in: Capsule()).contentShape(Capsule()) }.buttonStyle(Bare()).accessibilityAddTraits(on ? .isSelected : []) } }
private struct Cars: View { let g: Game, w: CGFloat?
  var body: some View { HStack(spacing: 4) { ForEach(g.ui.cars, id: \.id) { c in let on = c.id == g.pick.car
    Button { withAnimation(.snappy(duration: 0.22)) { g.choose(car: c.id) } } label: { VStack(spacing: 3) { Pic("side_\(c.id).webp").aspectRatio(1600.0 / 480, contentMode: .fit).padding(.horizontal, 5).opacity(on ? 1 : 0.8); Text(c.name).font(.text(13, .semibold)).foregroundStyle(on ? Ink.dark : Ink.hi).lineLimit(1).minimumScaleFactor(0.85) }.padding(.vertical, 8).padding(.horizontal, 4).frame(width: w).frame(maxWidth: w == nil ? .infinity : nil).background(on ? AnyShapeStyle(Ink.hi) : AnyShapeStyle(.clear), in: RoundedRectangle(cornerRadius: 18, style: .continuous)) }.buttonStyle(Bare()).accessibilityLabel(c.name).accessibilityAddTraits(on ? .isSelected : [])
  } } } }
private struct Paints: View { let g: Game, d: CGFloat; var stretch = false
  var body: some View { HStack(spacing: stretch ? 0 : 4) { ForEach(g.ui.paints.indices, id: \.self) { i in let p = g.ui.paints[i], on = g.paintNow == i
      Button { g.set(paint: i) } label: { Circle().fill(p.color).overlay(Circle().fill(RadialGradient(colors: [.white.opacity(g.satinNow ? 0.28 : 0.75), .clear], center: UnitPoint(x: 0.34, y: 0.28), startRadius: 0, endRadius: d * 0.6))).overlay(Circle().strokeBorder(.white.opacity(0.35), lineWidth: 1)).frame(width: d, height: d).padding(3).overlay { if on { Circle().strokeBorder(Ink.hi, lineWidth: 2) } }.frame(width: stretch ? d + 7 : d + 9, height: 40) }.buttonStyle(Bare()).accessibilityLabel(p.name).accessibilityAddTraits(on ? .isSelected : []).help(p.name)
      if stretch { Spacer(minLength: 0) } }
    let on = g.satinNow; Button { g.set(satin: !on) } label: { HStack(spacing: 7) { Circle().fill(on ? Ink.easy : .clear).stroke(on ? Ink.easy : Ink.mid, lineWidth: 1.5).frame(width: 9, height: 9); Text(stretch ? "Satin" : "Satin film") }.fixedSize() }.buttonStyle(Flat(h: 36, pad: stretch ? 11 : 13, size: 14)).padding(.leading, 6).accessibilityAddTraits(on ? .isSelected : []) } } }

private struct RoadStrip: View { let g: Game; var rows = 1; @Environment(\.picture) private var picture
  var body: some View { let row = LazyHGrid(rows: Array(repeating: GridItem(.fixed(62), spacing: 6), count: rows), spacing: 6) { ForEach(g.ui.starts) { r in RoadCard(g: g, r: r, stacked: false).frame(width: 190).id(r.id) } }.padding(.horizontal, 12)
    Group { if picture { Scroll(axis: .horizontal) { row } } else { ScrollViewReader { p in ScrollView(.horizontal, showsIndicators: false) { row }.onAppear { p.scrollTo(g.pick.road, anchor: .center) }.onChange(of: g.pick.road) { withAnimation(.snappy) { p.scrollTo(g.pick.road, anchor: .center) } } } } }.frame(height: CGFloat(rows) * 68 - 6)
      .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.035), .init(color: .black, location: 0.9), .init(color: .clear, location: 1)], startPoint: .leading, endPoint: .trailing)) } }
private struct RoadCard: View { let g: Game, r: StartInfo, stacked: Bool
  var body: some View { let on = r.id == g.pick.road, info = g.ui.road(r.road), ink = on ? Ink.dark : Ink.hi
    let art = RoadShape(info).stroke(ink.opacity(r.start == nil ? 1 : 0.35), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round)).overlay { if let s = r.start { Part(r: info, from: s / info.length).stroke(ink, style: StrokeStyle(lineWidth: 2.6, lineCap: .round, lineJoin: .round)) } }.frame(width: 42, height: 42)
    let sub = RoadInfo.miles((info.length - (r.start ?? 0)) / 1609.344)
    Button { withAnimation(.snappy(duration: 0.22)) { g.pick.road = r.id } } label: {
      Group { if stacked { VStack(alignment: .leading, spacing: 0) { HStack(alignment: .top) { art; Spacer(minLength: 0); Text(sub).font(.text(12, .medium)).opacity(0.7) }; Spacer(minLength: 4); Text(r.name).font(.text(15, .semibold)).lineLimit(1).minimumScaleFactor(0.7); Text(r.sub).font(.text(12)).opacity(0.7).lineLimit(1).minimumScaleFactor(0.7) }.padding(12).frame(maxWidth: .infinity, alignment: .leading).frame(height: 112) }
        else { HStack(spacing: 10) { art; VStack(alignment: .leading, spacing: 1) { Text(r.name).font(.text(14, .semibold)).lineLimit(1).minimumScaleFactor(0.7); Text(r.sub).font(.text(12)).opacity(0.7).lineLimit(1).minimumScaleFactor(0.7); Text(sub).font(.text(12)).opacity(0.7) }; Spacer(minLength: 0) }.padding(.horizontal, 10).frame(maxWidth: .infinity, alignment: .leading).frame(height: 62) } }
      .foregroundStyle(ink).background(on ? AnyShapeStyle(Ink.hi) : AnyShapeStyle(.white.opacity(stacked ? 0 : 0.07)), in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }.buttonStyle(Bare()).accessibilityLabel("\(r.name), \(r.sub)").accessibilityAddTraits(on ? .isSelected : [])
  } }
private struct Part: Shape { let r: RoadInfo, from: Double; func path(in q: CGRect) -> Path { RoadShape(r).path(in: q).trimmedPath(from: from, to: 1) } }
private struct PlayButton: View { let g: Game, wide: Bool, h: CGFloat; @Environment(\.screen) private var s
  var body: some View { Button { g.drive() } label: { HStack(spacing: 8) { Image(systemName: "play.fill").font(.system(size: 17)); Text("Play").fixedSize() } }.buttonStyle(Go(h: h, size: wide ? 21 : s.size.width < 1300 ? 19 : 24, wide: true)).frame(width: wide ? nil : s.size.width < 1300 ? 124 : 176).accessibilityLabel("Play: \(g.picked.name), \(g.start.name)") } }
