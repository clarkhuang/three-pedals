// The menu while you drive: a glass tab at the top edge. Tap it or pull it down and the game pauses behind a glass panel; tap outside, or push the panel back up, to go on.
import SwiftUI

struct TopBar: View { let g: Game; @Environment(\.screen) private var s; @Binding var pull: CGFloat
  var body: some View { let film = g.mode == .film, quiet = film && !g.stirred || g.hideHud
    GlassEffectContainer(spacing: 6) { HStack(spacing: 8) {
      if !film && !g.hideHud && s.touch { Button { g.putBack() } label: { Label("Reset", systemImage: "arrow.counterclockwise").labelStyle(.titleAndIcon) }.buttonStyle(Pill(h: 40, pad: 13, size: 14)).accessibilityLabel("Reset: back on the road") }
      HStack(spacing: 7) { Image(systemName: "chevron.down").font(.system(size: 12, weight: .bold)); Text("Menu") }.fixedSize().font(.text(15, .semibold)).foregroundStyle(Ink.hi).padding(.horizontal, 17).frame(height: 40).glass(Capsule(), press: true).contentShape(Capsule())
        .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .global).onChanged { pull = max(0, $0.translation.height) }.onEnded { d in let h = d.translation.height; pull = 0; if h > 36 || abs(h) < 8 { g.pause(true) } }).accessibilityElement(children: .combine).accessibilityAddTraits(.isButton).accessibilityAction { g.pause(true) }
      if !film && !g.hideHud && s.touch { Segments(["Easy", "Manual"], g.easy ? 0 : 1, size: 14, glassy: true) { g.setEasy($0 == 0) } }
    } }.opacity(quiet ? (film ? 0 : 0.3) : 1).animation(.easeOut(duration: 0.3), value: quiet).padding(.top, s.phone ? max(s.safe.top, 8) : 14).frame(maxHeight: .infinity, alignment: .top) } }

struct PauseMenu: View { let g: Game; @Environment(\.screen) private var s; @State private var push: CGFloat = 0
  var body: some View { let film = g.mode == .film
    ZStack(alignment: .top) {
      Color.black.opacity(0.22).contentShape(Rectangle()).onTapGesture { g.pause(false) }.accessibilityLabel("Go on").transition(.opacity)
      VStack(spacing: s.low ? 10 : 14) {
        HStack { VStack(alignment: .leading, spacing: 2) { Text("Paused").font(.wide(s.phone ? 20 : 24, .heavy)); Text(film ? "The film" : "\(g.carInfo.name), \(g.roadInfo.name)").font(.text(14)).foregroundStyle(Ink.mid).lineLimit(1) }; Spacer(); Button("Resume") { g.pause(false) }.buttonStyle(Flat(on: true, pad: 24)).keyboardShortcut(.defaultAction) }
        if !film { modes; Cameras(g: g).padding(.horizontal, -18) }
        HStack(spacing: 14) { Image(systemName: "speaker.wave.2.fill").font(.system(size: 14)).foregroundStyle(Ink.mid); Bar(label: "Volume", range: 0...1, step: 0.05, v: Binding(get: { Double(g.volume) }, set: { g.volume = Float($0) })) }.padding(.horizontal, 4)
        if film { HStack(spacing: 8) { act("Skip to the podium") { g.skip() }; act("Main menu") { g.home() } } }
        else if s.tall && s.phone { VStack(spacing: 8) { HStack(spacing: 8) { act("Restart") { g.again() }; act("Back on the road") { g.putBack(); g.pause(false) } }; HStack(spacing: 8) { act("Settings") { g.settings = true }; act("Main menu") { g.home() } } } }
        else { HStack(spacing: 8) { act("Restart") { g.again() }; act("Back on the road") { g.putBack(); g.pause(false) }; act("Settings") { g.settings = true }; act("Main menu") { g.home() } } }
        Capsule().fill(.white.opacity(0.45)).frame(width: 40, height: 4)
      }.padding(.horizontal, 18).padding(.top, 16).padding(.bottom, 9).frame(maxWidth: 700).panel(s.low ? 26 : 30).contentShape(Rectangle())
        .gesture(DragGesture(minimumDistance: 10, coordinateSpace: .global).onChanged { push = min(0, $0.translation.height) }.onEnded { d in if d.translation.height < -36 { g.pause(false) }; withAnimation(.snappy) { push = 0 } })
        .padding(.leading, max(s.safe.leading, 10)).padding(.trailing, max(s.safe.trailing, 10)).padding(.top, max(s.safe.top, 10)).offset(y: push).transition(.move(edge: .top).combined(with: .opacity))
    } }
  private var modes: some View { let two = s.tall && s.phone, l = two ? AnyLayout(VStackLayout(spacing: 8)) : AnyLayout(HStackLayout(spacing: 8)) // two rows on an upright phone
    return l { Segments(["Easy", "Manual"], g.easy ? 0 : 1, h: 44, wide: two) { g.setEasy($0 == 0) }
      if !g.easy { HStack(spacing: 8) { tick("Brake on lift", g.pick.lift) { g.set(lift: !g.pick.lift) }; level } } else { tick("Power Drift", g.pick.slides) { g.set(drift: !g.pick.slides) } } } }
  private var level: some View { let n = g.pick.stability; return Button { g.set(stability: [1: 2, 2: 0][n] ?? 1) } label: { Text("Stability: \([1: "On", 2: "Sport"][n] ?? "Off")").minimumScaleFactor(0.8) }.buttonStyle(Flat(pad: 8, size: s.phone ? 14 : 15, wide: true)) } // each press is the next one: On, Sport, Off
  private func tick(_ n: String, _ on: Bool, _ f: @escaping () -> Void) -> some View { Button(action: f) { HStack(spacing: 8) { Circle().fill(on ? Ink.easy : .clear).stroke(on ? Ink.easy : Ink.mid, lineWidth: 1.5).frame(width: 9, height: 9); Text(n).minimumScaleFactor(0.8) } }.buttonStyle(Flat(pad: 8, size: s.phone ? 14 : 15, wide: true)).accessibilityAddTraits(on ? .isSelected : []) }
  private func act(_ n: String, _ f: @escaping () -> Void) -> some View { Button(action: f) { Text(n).minimumScaleFactor(0.8) }.buttonStyle(Flat(pad: 10, wide: true)) }
}
private struct Cameras: View { let g: Game; @Environment(\.screen) private var s; @Environment(\.picture) private var picture
  private var names: [String] { g.ui.cameras + ["Film cameras"] }
  var body: some View {
    if s.phone || picture && s.phone { let row = HStack(spacing: 7) { chips(names.indices) }.padding(.horizontal, 18)
      Group { if picture { Scroll(axis: .horizontal) { row } } else { ScrollViewReader { p in ScrollView(.horizontal, showsIndicators: false) { row }.onAppear { p.scrollTo(g.camera, anchor: .center) } } } }.frame(height: 42).mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.04), .init(color: .black, location: 0.9), .init(color: .clear, location: 1)], startPoint: .leading, endPoint: .trailing)) }
    else { VStack(spacing: 7) { HStack(spacing: 7) { chips(0..<6) }; HStack(spacing: 7) { chips(6..<names.count) } }.padding(.horizontal, 18) }
  }
  private func chips(_ r: Range<Int>) -> some View { ForEach(Array(r), id: \.self) { i in Button { g.look(i) } label: { Text(names[i]) }.buttonStyle(Flat(on: i == g.camera, h: 40, pad: 14, size: 14, wide: !s.phone)).id(i).accessibilityAddTraits(i == g.camera ? .isSelected : []) } }
}
