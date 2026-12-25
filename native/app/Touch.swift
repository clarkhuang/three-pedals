// Driving on glass: the thumb steers from wherever it lands, the pedals are under the other one. As 1.x's input.js slider() and touch().
import SwiftUI

struct TouchControls: View { let g: Game; @Environment(\.screen) private var s; @State private var at: CGPoint?; @State private var x0: CGFloat = 0; @State private var used = false
  private var wide: CGFloat { s.size.width * (g.easy ? 1 : 0.5) } // in Easy the whole screen steers
  private var R: CGFloat { min(110, max(56, s.size.width * (g.easy ? 0.20 : 0.15))) }
  var body: some View {
    let r0: CGFloat = s.phone && s.tall ? 48 : min(R, 92), rest = CGPoint(x: s.left + r0 + 26, y: s.size.height - s.bottom - 41)
    ZStack(alignment: .topLeading) {
      Fingers { e in
        guard let p = e else { at = nil; g.input.slide = nil; return }; g.input.touched(); if at == nil { x0 = p.x; at = p; used = true; g.input.slide = 0; return } // no jump: straight ahead is where the thumb lands
        let d = p.x - x0; if abs(d) > R { x0 += d - (d < 0 ? -R : R) }; at?.x = x0; g.input.slide = Double(min(1, max(-1, (p.x - x0) / R))) // past full lock the centre follows, so turning back is immediate
      }.frame(width: wide, height: s.size.height * (g.easy ? 0.62 : 0.58)).frame(maxHeight: .infinity, alignment: .bottom).accessibilityLabel("Steering: slide your thumb left or right")
      if !g.padUsed { let r = at == nil ? r0 : R, k = at == nil ? 0 : CGFloat(g.input.slide ?? 0) * R
        SteerRail(r: r, k: k, live: at != nil).position(at ?? rest).allowsHitTesting(false)
        if !used { Text("Slide to steer").font(.text(13, .semibold)).overRoad().position(x: rest.x, y: rest.y - 44).allowsHitTesting(false) }
        Pedals(g: g).padding(.trailing, s.right).padding(.bottom, s.bottom).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
      }
    }.onDisappear { g.input.release() }
  }
}
private struct SteerRail: View { let r: CGFloat, k: CGFloat, live: Bool
  var body: some View { ZStack { Color.clear.frame(width: r * 2 + 52, height: 58).glass(Capsule(), tint: .black.opacity(live ? 0.32 : 0.18)); Capsule().fill(.white.opacity(0.25)).frame(width: 2, height: 16); Circle().fill(Ink.hi).frame(width: 46, height: 46).shadow(color: .black.opacity(0.4), radius: 4, y: 1).offset(x: k) }.opacity(live ? 1 : 0.8) } }

private struct Pedals: View { let g: Game; @Environment(\.screen) private var s
  var body: some View { let w: CGFloat = s.tall ? min(212, s.size.width * 0.52) : 232
    VStack(spacing: 10) {
      if s.phone && s.tall && !(g.inside && g.dash) { Revs(g: g).padding(.bottom, 4) }
      if !g.easy { HStack(spacing: 10) { Hold(g.gear < 0 || g.gear == 1 && g.stopped ? "Reverse" : "Shift down", { g.shift(-1) }) { on in Group { if g.gear < 0 || g.gear == 1 && g.stopped { Text("Reverse") } else { Label("Gear", systemImage: "minus") } }.modifier(Plate(on: on || g.gear < 0, h: 50)) }; Hold(g.gear < 0 ? "First gear" : "Shift up", { g.shift(1) }) { on in Group { if g.gear < 0 { Text("First") } else { Label("Gear", systemImage: "plus") } }.modifier(Plate(on: on, h: 50)) } }.font(.text(15, .semibold)).transition(.opacity) }
      HStack(alignment: .bottom, spacing: 10) {
        Hold("Brake", down: { g.input.brake = true }, up: { g.input.brake = false }) { on in VStack(spacing: 2) { Text("Brake").font(.text(17, .semibold)); if g.easy { Text(g.gear < 0 ? "backing up" : g.stopped ? "hold to back up" : "slow down").font(.text(11.5, .medium)).opacity(0.8) } }.modifier(Plate(on: on, h: 82)) }
        Hold("Gas", down: { g.input.gas = true }, up: { g.input.gas = false }) { on in VStack(spacing: 2) { Text("Gas").font(.text(17, .semibold)); if g.easy { Text(g.gear < 0 ? "go forward" : "push harder").font(.text(11.5, .medium)).opacity(0.8) } }.modifier(Plate(on: on, h: 82)) }
      }
    }.frame(width: w).animation(.snappy(duration: 0.25), value: g.easy) } }
private struct Plate: ViewModifier { let on: Bool, h: CGFloat
  func body(content: Content) -> some View { let q = RoundedRectangle(cornerRadius: h > 60 ? 22 : 18, style: .continuous); content.lineLimit(1).minimumScaleFactor(0.8).foregroundStyle(on ? Ink.dark : Ink.hi).padding(.horizontal, 6).frame(maxWidth: .infinity).frame(height: h).background { if on { q.fill(Ink.hi) } }.glass(q, tint: .black.opacity(0.36)).scaleEffect(on ? 0.97 : 1).animation(.easeOut(duration: 0.08), value: on) } }

// a button that acts when the finger lands, and knows when it lifts
private struct Hold<L: View>: View { let name: String, down: () -> Void, up: () -> Void, label: (Bool) -> L; @State private var on = false
  init(_ n: String, _ tap: @escaping () -> Void, @ViewBuilder label: @escaping (Bool) -> L) { self.init(n, down: tap, up: {}, label: label) }
  init(_ n: String, down: @escaping () -> Void, up: @escaping () -> Void, @ViewBuilder label: @escaping (Bool) -> L) { name = n; self.down = down; self.up = up; self.label = label }
  var body: some View { label(on).overlay { Fingers { p in if p != nil { if !on { on = true; down() } } else { on = false; up() } } }.accessibilityElement(children: .ignore).accessibilityLabel(name).accessibilityAddTraits(.isButton) } }

// One finger, followed from landing to lifting, also when the system takes the touch away. SwiftUI gestures drop fingers when several are down.
#if os(iOS)
struct Fingers: UIViewRepresentable { let move: (CGPoint?) -> Void
  final class V: UIView { var tell: ((CGPoint?) -> Void)!; /* not "move": UIKit has a move(_:) of its own, Swift calls that one, and the first touch closes the app */ private var id: UITouch?
    override func touchesBegan(_ t: Set<UITouch>, with e: UIEvent?) { if id == nil, let f = t.first { id = f; tell(f.location(in: window)) } }
    override func touchesMoved(_ t: Set<UITouch>, with e: UIEvent?) { if let id, t.contains(id) { tell(id.location(in: window)) } }
    override func touchesEnded(_ t: Set<UITouch>, with e: UIEvent?) { if let q = id, t.contains(q) { id = nil; tell(nil) } }
    override func touchesCancelled(_ t: Set<UITouch>, with e: UIEvent?) { touchesEnded(t, with: e) } }
  func makeUIView(context: Context) -> V { let v = V(); v.isMultipleTouchEnabled = true; v.backgroundColor = .clear; v.tell = move; return v }
  func updateUIView(_ v: V, context: Context) { v.tell = move } }
#else
struct Fingers: View { let move: (CGPoint?) -> Void; var body: some View { Color.clear.contentShape(Rectangle()).gesture(DragGesture(minimumDistance: 0, coordinateSpace: .global).onChanged { move($0.location) }.onEnded { _ in move(nil) }) } }
#endif
