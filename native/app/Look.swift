// The look shared by every screen: colours, type, glass, buttons, switches and sliders.
import SwiftUI

enum Ink {
  static let hi = Color(red: 0.965, green: 0.953, blue: 0.925), mid = hi.opacity(0.72), low = hi.opacity(0.5), line = Color.white.opacity(0.13), page = Color(red: 0.047, green: 0.051, blue: 0.059), card = Color.white.opacity(0.055), dark = Color(red: 0.07, green: 0.078, blue: 0.09)
  static let red = Color(red: 0.784, green: 0.063, blue: 0.13), redLine = Color(red: 0.96, green: 0.22, blue: 0.2), easy = Color(red: 0.35, green: 0.80, blue: 0.95), lamp = Color(red: 1.0, green: 0.72, blue: 0.16)
  static func car(_ id: String) -> Color { id == "t" ? Color(red: 0.66, green: 0.75, blue: 0.85) : id == "s" ? Color(red: 0.94, green: 0.32, blue: 0.35) : Color(red: 0.95, green: 0.77, blue: 0.10) } // on the map, in the standings and in the charts
}
extension Font {
  static func wide(_ s: CGFloat, _ w: Weight = .bold) -> Font { .system(size: s, weight: w).width(.expanded) }
  static func text(_ s: CGFloat, _ w: Weight = .regular) -> Font { .system(size: s, weight: w) }
}
// The shape of the screen, worked out once in GameUI
struct Screen: Equatable {
  var size = CGSize(width: 1600, height: 900), safe = EdgeInsets(), touch = false
  var tall: Bool { size.height > size.width }; var low: Bool { size.height < 520 && !tall }; var phone: Bool { min(size.width, size.height) < 520 }
  var edge: CGFloat { phone ? 16 : 32 }
  // distance to keep from each side: the safe area where there is one, else a plain margin
  var top: CGFloat { max(safe.top, phone ? 10 : 18) }; var bottom: CGFloat { max(safe.bottom, edge) }; var left: CGFloat { max(safe.leading, edge) }; var right: CGFloat { max(safe.trailing, edge) }
}
extension EnvironmentValues { @Entry var screen = Screen(); @Entry var picture = false; @Entry var pictureScroll: CGFloat = 0 } // picture: being drawn off screen by --shots, where scroll views do not draw

extension View {
  // Liquid Glass, held to its dark form so that white text reads over a bright sky
  func glass<S: Shape>(_ s: S, tint: Color = .black.opacity(0.28), press: Bool = false) -> some View { glassEffect(press ? .regular.tint(tint).interactive() : .regular.tint(tint), in: s).environment(\.colorScheme, .dark) }
  func panel(_ r: CGFloat = 28) -> some View { glass(RoundedRectangle(cornerRadius: r, style: .continuous), tint: .black.opacity(0.42)) }
  func overRoad() -> some View { shadow(color: .black.opacity(0.55), radius: 5, y: 1) } // text straight on the picture
}

struct Pill: ButtonStyle { var on = false, h: CGFloat = 44, pad: CGFloat = 18, size: CGFloat = 15
  func makeBody(configuration c: Configuration) -> some View { c.label.font(.text(size, .semibold)).lineLimit(1).foregroundStyle(on ? Ink.dark : Ink.hi).padding(.horizontal, pad).frame(minWidth: h, minHeight: h).background { if on { Capsule().fill(Ink.hi) } }.glass(Capsule(), press: true).contentShape(Capsule()).scaleEffect(c.isPressed ? 0.96 : 1).animation(.snappy(duration: 0.16), value: c.isPressed) } }
// inside a glass panel: a plain fill, because glass on glass turns to mud
struct Flat: ButtonStyle { var on = false, h: CGFloat = 44, pad: CGFloat = 16, size: CGFloat = 15, wide = false
  func makeBody(configuration c: Configuration) -> some View { c.label.font(.text(size, .semibold)).lineLimit(1).foregroundStyle(on ? Ink.dark : Ink.hi).padding(.horizontal, pad).frame(maxWidth: wide ? .infinity : nil, minHeight: h).background(on ? AnyShapeStyle(Ink.hi) : AnyShapeStyle(.white.opacity(c.isPressed ? 0.24 : 0.11)), in: Capsule()).contentShape(Capsule()).animation(.snappy(duration: 0.16), value: on) } }
struct Go: ButtonStyle { var h: CGFloat = 60, size: CGFloat = 20, wide = false
  func makeBody(configuration c: Configuration) -> some View { c.label.font(.wide(size, .bold)).lineLimit(1).foregroundStyle(.white).padding(.horizontal, 26).frame(maxWidth: wide ? .infinity : nil, minHeight: h).background(LinearGradient(colors: [Color(red: 0.86, green: 0.10, blue: 0.17), Ink.red], startPoint: .top, endPoint: .bottom), in: RoundedRectangle(cornerRadius: min(20, h * 0.36), style: .continuous)).overlay(RoundedRectangle(cornerRadius: min(20, h * 0.36), style: .continuous).strokeBorder(LinearGradient(colors: [.white.opacity(0.45), .white.opacity(0.05)], startPoint: .top, endPoint: .bottom), lineWidth: 1)).contentShape(Rectangle()).brightness(c.isPressed ? 0.08 : 0).scaleEffect(c.isPressed ? 0.98 : 1).animation(.snappy(duration: 0.16), value: c.isPressed) } }
struct Bare: ButtonStyle { func makeBody(configuration c: Configuration) -> some View { c.label.contentShape(Rectangle()).opacity(c.isPressed ? 0.7 : 1) } }

// two or three choices side by side, with one white marker that slides
struct Segments: View { let names: [String], on: Int, h: CGFloat, size: CGFloat, wide: Bool, glassy: Bool, set: (Int) -> Void; @Namespace private var ns
  init(_ n: [String], _ on: Int, h: CGFloat = 40, size: CGFloat = 15, wide: Bool = false, glassy: Bool = false, set: @escaping (Int) -> Void) { names = n; self.on = on; self.h = h; self.size = size; self.wide = wide; self.glassy = glassy; self.set = set }
  var body: some View {
    let row = HStack(spacing: 0) { ForEach(names.indices, id: \.self) { i in
      Button { withAnimation(.snappy(duration: 0.24)) { set(i) } } label: { Text(names[i]).font(.text(size, .semibold)).lineLimit(1).fixedSize().foregroundStyle(i == on ? Ink.dark : Ink.hi).padding(.horizontal, size * 0.95).frame(maxWidth: wide ? .infinity : nil).frame(height: h - 6).background { if i == on { Capsule().fill(Ink.hi).matchedGeometryEffect(id: "m", in: ns) } } }.buttonStyle(Bare()).accessibilityAddTraits(i == on ? .isSelected : [])
    } }.padding(3)
    if glassy { row.glass(Capsule()) } else { row.background(.black.opacity(0.28), in: Capsule()) }
  }
}
struct Switch: View { let on: Bool, label: String, set: (Bool) -> Void
  var body: some View { Button { withAnimation(.snappy(duration: 0.2)) { set(!on) } } label: { Capsule().fill(on ? Ink.easy : .white.opacity(0.2)).frame(width: 52, height: 31).overlay(alignment: on ? .trailing : .leading) { Circle().fill(.white).padding(3).shadow(color: .black.opacity(0.3), radius: 2, y: 1) }.frame(height: 44) }.buttonStyle(Bare()).accessibilityRepresentation { Toggle(label, isOn: Binding(get: { on }, set: set)) } } }
struct Bar: View { let label: String, range: ClosedRange<Double>, step: Double; @Binding var v: Double // a slider
  var body: some View { GeometryReader { g in let w = g.size.width - 24, x = (v - range.lowerBound) / (range.upperBound - range.lowerBound) * w
    ZStack(alignment: .leading) { Capsule().fill(.white.opacity(0.18)).frame(height: 5); Capsule().fill(Ink.hi).frame(width: x + 12, height: 5); Circle().fill(.white).frame(width: 24, height: 24).shadow(color: .black.opacity(0.4), radius: 3, y: 1).offset(x: x) }.frame(height: g.size.height).contentShape(Rectangle())
      .gesture(DragGesture(minimumDistance: 0).onChanged { d in let q = range.lowerBound + min(1, max(0, (d.location.x - 12) / w)) * (range.upperBound - range.lowerBound); v = min(range.upperBound, max(range.lowerBound, (q / step).rounded() * step)) }) }
    .frame(height: 32).accessibilityRepresentation { Slider(value: $v, in: range, step: step) { Text(label) } } } }

// a scroll view, or in a picture its visible part
struct Scroll<C: View>: View { let axis: Axis; var fade = false; @ViewBuilder let content: C; @Environment(\.picture) private var picture; @Environment(\.pictureScroll) private var y
  var body: some View {
    if picture { Color.clear.overlay(alignment: .topLeading) { content.fixedSize(horizontal: axis == .horizontal, vertical: axis == .vertical).offset(y: axis == .vertical ? -y : 0) }.clipped() }
    else { ScrollView(axis == .horizontal ? .horizontal : .vertical, showsIndicators: axis == .vertical) { content }.scrollBounceBehavior(.basedOnSize) } } }

// a road's own shape. t: how much of it is drawn
struct RoadShape: Shape { let line: [Double], closed: Bool; var t = 1.0, from = 0.0 // from: where on the lap it begins
  init(_ r: RoadInfo, t: Double = 1, from: Double = 0) { line = r.line; closed = r.closed; self.t = t; self.from = from }
  var animatableData: Double { get { t } set { t = newValue } }
  static func fit(_ l: [Double], _ r: CGRect) -> (Int) -> CGPoint {
    var a = Double.infinity, b = -a, c = a, d = -a; for i in stride(from: 0, to: l.count, by: 2) { a = min(a, l[i]); b = max(b, l[i]); c = min(c, l[i + 1]); d = max(d, l[i + 1]) }
    let k = min(r.width / max(1, b - a), r.height / max(1, d - c)); return { i in CGPoint(x: r.midX + (l[i * 2] - (a + b) / 2) * k, y: r.midY + (l[i * 2 + 1] - (c + d) / 2) * k) } }
  func path(in r: CGRect) -> Path { let p = Self.fit(line, r), n = line.count / 2; var q = Path(); q.addLines((0..<n).map(p)); if closed { q.closeSubpath() }; return t < 1 || from > 0 ? q.trimmedPath(from: from, to: from + max(0.0001, (1 - from) * t)) : q }
}
struct Rule: View { var body: some View { Rectangle().fill(Ink.line).frame(height: 1) } }
struct Mark: View { let id: String; var body: some View { RoundedRectangle(cornerRadius: 1.5).fill(Ink.car(id)).frame(width: 4) } }
