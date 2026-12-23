// The one view the app shows over the 3D picture. Clear everywhere except where there is a control.
// The app must have Res.root pointing at a folder with data/ui.json and assets/, and tp_* behind bridge.h. Everything else is in here.
import SwiftUI

struct GameUI: View { var g = Game.shared; var pretend: EdgeInsets? = nil // pretend: a phone's safe area, for pictures
  @Environment(\.picture) private var picture; @Environment(\.accessibilityReduceMotion) private var calm; @State private var pull: CGFloat = 0
  var body: some View {
    GeometryReader { o in let i = pretend ?? o.safeAreaInsets, full = pretend == nil ? CGSize(width: o.size.width + i.leading + i.trailing, height: o.size.height + i.top + i.bottom) : o.size
      screens.environment(\.screen, Screen(size: full, safe: i, touch: g.touch)).frame(width: full.width, height: full.height).ignoresSafeArea() }
    .foregroundStyle(Ink.hi).environment(\.colorScheme, .dark).background { if !picture && !g.driven { TimelineView(.animation) { t in Color.clear.onChange(of: t.date) { g.tick(t.date) } }.allowsHitTesting(false) } }
    .transaction { if g.still { $0.animation = nil; $0.disablesAnimations = true } }
    .onChange(of: calm, initial: true) { tp_calm(calm ? 1 : 0) }
    #if os(iOS)
    .statusBarHidden().persistentSystemOverlays(.hidden).defersSystemGestures(on: g.mode == .drive ? .all : [])
    #endif
  }
  private var screens: some View {
    ZStack {
      switch g.mode {
      case .boot, .load: Color.clear
      case .home: if !g.covered { Home(g: g).transition(.opacity) }
      case .drive:
        if g.outcome == nil { Group { if !g.hideHud { Hud(g: g) }; CarTag(g: g); if g.touch { TouchControls(g: g) } }.opacity(g.paused ? 0 : 1) }
      case .film:
        Color.clear.contentShape(Rectangle()).onTapGesture { g.stir() }.onContinuousHover { if case .active = $0 { g.stir() } }
        FilmHud(g: g); CarTag(g: g)
      case .podium: if !g.covered { PodiumPage(g: g).transition(.opacity) }
      }
      if g.mode == .drive || g.mode == .film {
        if !g.note.isEmpty || picture == false { Note(g: g) }
        if g.outcome == nil && !g.paused && !g.card { TopBar(g: g, pull: $pull); if pull > 8 { PauseMenu(g: g).allowsHitTesting(false).offset(y: min(0, pull * 1.6 - 330)) } }
        if g.paused && g.outcome == nil && !g.settings { PauseMenu(g: g) }
        if let o = g.outcome { ResultPanel(g: g, o: o).transition(.opacity.combined(with: .move(edge: .leading))) }
      }
      if g.card || g.mode == .load || g.mode == .boot { LoadCard(g: g).transition(.opacity) }
      if g.failed { Failed(g: g) }
      if g.settings { SettingsPage(g: g).transition(.opacity) }
      if g.compare { ComparePage(g: g).transition(.move(edge: .bottom)) }
      if g.photos != nil { PhotosPage(g: g).transition(.opacity) }
    }.animation(calm ? nil : .snappy(duration: 0.34), value: g.paused).animation(.easeOut(duration: 0.35), value: g.mode).animation(.easeOut(duration: 0.4), value: g.card).animation(calm ? nil : .snappy(duration: 0.36), value: g.compare).animation(.easeOut(duration: 0.22), value: g.settings).animation(.easeOut(duration: 0.22), value: g.photos == nil).animation(calm ? nil : .easeOut(duration: 0.45), value: g.outcome)
  }
}

// Loading: the road draws itself as it loads
struct LoadCard: View { let g: Game; @Environment(\.screen) private var s
  var body: some View { let boot = g.mode == .boot, film = g.mode == .film, r = g.roadInfo, p = g.loading, part = g.part
    ZStack(alignment: .bottomLeading) {
      Ink.page
      if boot { VStack(alignment: .leading, spacing: 16) { Text("Three Pedals").font(.wide(s.phone ? 38 : 84, .heavy)).tracking(-1.5); Text("Laying the road, planting the trees, warming the tyres.").font(.text(s.phone ? 16 : 20)).foregroundStyle(Ink.mid); line(p) }.padding(.leading, s.left + (s.phone ? 0 : 40)).padding(.bottom, s.bottom + (s.phone ? 10 : 50)) }
      else {
        let z = s.tall ? s.size.width * 0.72 : s.size.height * 0.62
        ZStack { RoadShape(r).stroke(.white.opacity(0.10), style: StrokeStyle(lineWidth: s.phone ? 3 : 5, lineCap: .round, lineJoin: .round)); RoadShape(r, t: p, from: (part?.start ?? 0) / r.length).stroke(Ink.hi, style: StrokeStyle(lineWidth: s.phone ? 3 : 5, lineCap: .round, lineJoin: .round)).animation(.easeOut(duration: 0.3), value: p) }.frame(width: z, height: z).padding(.trailing, s.right + (s.tall ? 0 : s.size.width * 0.05)).padding(.top, s.tall ? s.top + 40 : 0).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: s.tall ? .top : .trailing)
        VStack(alignment: .leading, spacing: s.phone ? 8 : 14) {
          Text(film ? g.ui.film.title : part?.name ?? r.name).font(.wide(s.phone ? 32 : 68, .heavy)).tracking(-1).fixedSize(horizontal: false, vertical: true).frame(maxWidth: s.tall ? .infinity : s.size.width * 0.5, alignment: .leading)
          Text(film ? g.ui.film.sub : part.map { "\(r.name), last \(RoadInfo.miles((r.length - $0.start!) / 1609.344))" } ?? "\(r.where), \(r.distance)").font(.text(s.phone ? 16 : 21)).foregroundStyle(Ink.mid)
          if !film, part == nil, let b = Store.get(Store.bestKey(g.pick.car, r.id, g.pick.mode == "a"), Double.self) { Text("Your best in the \(g.picked.name): \(clock(b))").font(.text(s.phone ? 14 : 17, .medium)).monospacedDigit().foregroundStyle(Ink.mid) }
          line(p).padding(.top, 8)
        }.padding(.leading, s.left + (s.phone ? 0 : 40)).padding(.bottom, s.bottom + (s.phone ? 10 : 50)).padding(.trailing, s.right)
      }
    } }
  private func line(_ p: Double) -> some View { Capsule().fill(.white.opacity(0.14)).frame(width: s.phone ? 240 : 340, height: 4).overlay(alignment: .leading) { Capsule().fill(Ink.red).frame(width: (s.phone ? 240 : 340) * p).animation(.easeOut(duration: 0.25), value: p) }.accessibilityElement().accessibilityLabel("Loading").accessibilityValue("\(Int(p * 100))%") }
}
struct Failed: View { let g: Game
  var body: some View { ZStack { Color.black.opacity(0.5); VStack(alignment: .leading, spacing: 10) { Text("That road did not load").font(.wide(24, .heavy)); Text("Go back to the menu and try again.").font(.text(16)).foregroundStyle(Ink.mid); Button("Menu") { g.home() }.buttonStyle(Go(h: 50, size: 17, wide: true)).padding(.top, 10) }.padding(26).frame(maxWidth: 420).panel(30).padding(16) } }
}
