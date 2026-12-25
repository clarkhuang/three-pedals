// Settings: how it drives, how it looks and sounds, and the keys. Changes save as they are made.
import SwiftUI
import GameController

struct SettingsPage: View { let g: Game; @Environment(\.screen) private var s
  private var keyboard: Bool { !g.touch || g.padUsed || Self.hasKeys }
  var body: some View {
    ZStack {
      Color.black.opacity(0.45).contentShape(Rectangle()).onTapGesture { close() }
      VStack(spacing: 0) {
        HStack { Text("Settings").font(.wide(s.phone ? 22 : 28, .heavy)); Spacer(); Button("Done") { close() }.buttonStyle(Flat(on: true, pad: 22)) }.padding(.horizontal, 26).padding(.top, 22).padding(.bottom, 12)
        Rule()
        Scroll(axis: .vertical) { VStack(alignment: .leading, spacing: 0) { drive; look; if keyboard { keys } ; pad }.padding(.horizontal, 26).padding(.bottom, 26) }
      }.frame(maxWidth: 680, maxHeight: s.phone ? .infinity : 780).glass(RoundedRectangle(cornerRadius: 32, style: .continuous), tint: .black.opacity(0.62)).padding(.leading, max(s.safe.leading, 10)).padding(.trailing, max(s.safe.trailing, 10)).padding(.top, max(s.safe.top, 10)).padding(.bottom, max(s.safe.bottom * 0.6, 10))
    }.foregroundStyle(Ink.hi)
  }
  private func close() { g.keys.waiting = nil; g.keys.base(); g.settings = false }
  private static var hasKeys: Bool {
    #if os(iOS)
    return GCKeyboard.coalesced != nil
    #else
    return true
    #endif
  }
  private func head(_ t: String) -> some View { Text(t).font(.text(13, .semibold)).foregroundStyle(Ink.mid).padding(.top, 24).padding(.bottom, 4) }
  private func row<V: View>(_ t: String, _ sub: String, stack: Bool = false, @ViewBuilder _ v: () -> V) -> some View {
    VStack(spacing: 0) { Group { if stack && s.phone && s.tall { VStack(alignment: .leading, spacing: 12) { words(t, sub); v().frame(maxWidth: .infinity) } } else { HStack(spacing: 20) { words(t, sub); Spacer(minLength: 0); v() } } }.padding(.vertical, 12); Rule() } }
  private func words(_ t: String, _ sub: String) -> some View { VStack(alignment: .leading, spacing: 3) { Text(t).font(.text(16, .semibold)); if !sub.isEmpty { Text(sub).font(.text(14)).foregroundStyle(Ink.mid).fixedSize(horizontal: false, vertical: true) } } }
  private var small: Bool { s.phone && s.tall }

  @ViewBuilder private var drive: some View {
    head("Driving")
    row("Easy or Manual", "Easy: you steer, and the car does the rest. Hold the gas to push harder. Manual: every pedal and gear is yours. You can switch while you drive.", stack: true) { Segments(["Easy", "Manual"], g.pick.mode == "a" ? 0 : 1, wide: small) { g.setEasy($0 == 0) } }
    row("Power Drift", "In Easy. Hold the gas through a fast bend and the tail steps out a little. The car catches it for you") { Switch(on: g.pick.slides, label: "Power Drift") { g.set(drift: $0) } }
    row("Brake when I let off the gas", "In Manual") { Switch(on: g.pick.lift, label: "Brake when I let off the gas") { g.set(lift: $0) } }
    row("Stability control", "In Manual. Off: the car understeers, oversteers and spins as its weight and tires decide. Sport lets it slide some way, then steps in. Easy always has it on", stack: true) { Segments(["On", "Sport", "Off"], [1: 0, 2: 1][g.pick.stability] ?? 2, wide: small) { g.set(stability: [1, 2, 0][$0]) } }
    row("Race the other two cars", "From the next start") { Switch(on: g.pick.riv, label: "Race the other two cars") { g.pick.riv = $0 } }
  }
  @ViewBuilder private var look: some View {
    head("Picture and sound")
    row("Picture", "Automatic starts from what this device can do and adjusts as you drive", stack: true) { Segments(["Automatic", "Smoother", "Sharper"], Int(g.quality), size: 14, wide: small) { g.quality = Int32($0) } }
    row("Volume", "") { Bar(label: "Volume", range: 0...1, step: 0.05, v: Binding(get: { Double(g.volume) }, set: { g.volume = Float($0) })).frame(width: small ? 190 : 260) }
  }
  @ViewBuilder private var keys: some View { let k = g.keys
    head("Keys")
    let names = k.presets.map(\.name) + (k.preset == "custom" ? ["Your own"] : [])
    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 7), count: s.tall && s.phone ? 2 : names.count), spacing: 7) { ForEach(names.indices, id: \.self) { i in let own = i >= k.presets.count, on = own || k.presets[i].id == k.preset; Button(names[i]) { if !own { k.use(k.presets[i].id) } }.buttonStyle(Flat(on: on, h: 40, pad: 8, size: 14, wide: true)).accessibilityAddTraits(on ? .isSelected : []) } }.padding(.top, 6)
    Text(k.said).font(.text(14)).foregroundStyle(Ink.mid).fixedSize(horizontal: false, vertical: true).frame(minHeight: 38, alignment: .topLeading).padding(.top, 10)
    ForEach(Array(k.actions.enumerated()), id: \.element.id) { i, a in
      if i == 6 { head("Everything else") }
      HStack(spacing: 8) { Text(a.name).font(.text(15)); Spacer(); ForEach(0..<2, id: \.self) { j in KeyCap(k: k, a: a.id, name: a.name, j: j) } }.padding(.vertical, 4)
    }
    Text("Changes save as you make them. Escape opens the menu while you drive.").font(.text(14)).foregroundStyle(Ink.mid).padding(.top, 14)
  }
  @ViewBuilder private var pad: some View {
    head("Controller")
    Text("Triggers for the pedals, left stick to steer. A or right bumper shifts up, X or left bumper shifts down, and into reverse once stopped. In Easy, hold the left trigger to stop and back up. Y changes camera, B resets, Menu pauses.").font(.text(14)).foregroundStyle(Ink.mid).fixedSize(horizontal: false, vertical: true).padding(.top, 4)
  }
}
private struct KeyCap: View { let k: Bindings, a: String, name: String, j: Int
  var body: some View { let c = k.keys[a]?[j], wait = k.waiting?.action == a && k.waiting?.slot == j, q = RoundedRectangle(cornerRadius: 10, style: .continuous)
    Button { k.ask(a, j) } label: { Text(wait ? "Press a key" : c == nil ? "Add" : KeyCodes.name(c)).font(.text(14, c == nil && !wait ? .regular : .semibold)).foregroundStyle(wait ? .white : c == nil ? Ink.low : Ink.hi).lineLimit(1).minimumScaleFactor(0.8).frame(width: 112, height: 38).background { if wait { q.fill(Ink.red) } else if c == nil { q.strokeBorder(Ink.line, style: StrokeStyle(lineWidth: 1, dash: [4, 3])) } else { q.fill(.black.opacity(0.35)).offset(y: 2); q.fill(.white.opacity(0.15)) } } }.buttonStyle(Bare()).accessibilityLabel("\(name), \(j == 0 ? "first" : "second") key: \(wait ? "press a key" : c == nil ? "not set" : KeyCodes.name(c))") } }
