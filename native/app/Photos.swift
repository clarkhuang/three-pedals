// Full-screen viewer for Porsche's own configurator pictures of the three builds, as 1.x's photos.js.
import SwiftUI

struct PhotosPage: View { let g: Game; @Environment(\.screen) private var s; @State private var drag: CGFloat = 0
  var body: some View { let p = g.photos ?? .init(car: "t"), c = g.ui.car(p.car), P = g.ui.photos
    ZStack {
      Ink.page
      Pic("photos/\(p.car)\(p.i).webp").aspectRatio(contentMode: .fit).id("\(p.car)\(p.i)").transition(.opacity).offset(x: drag).frame(maxWidth: .infinity, maxHeight: .infinity).padding(.bottom, s.tall ? 60 : 0).contentShape(Rectangle())
        .gesture(DragGesture(minimumDistance: 12).onChanged { drag = $0.translation.width * 0.5 }.onEnded { d in if abs(d.translation.width) > 40 { g.turn(d.translation.width < 0 ? 1 : -1) }; withAnimation(.snappy) { drag = 0 } })
        .accessibilityLabel("\(c.name), \(P.views[p.i].lowercased())")
      LinearGradient(stops: [.init(color: .black.opacity(0.6), location: 0), .init(color: .clear, location: 0.2), .init(color: .clear, location: 0.6), .init(color: .black.opacity(0.8), location: 1)], startPoint: .top, endPoint: .bottom).allowsHitTesting(false)
      HStack { arrow("chevron.left", "Previous photo", -1); Spacer(); arrow("chevron.right", "Next photo", 1) }.padding(.leading, max(s.safe.leading, 14)).padding(.trailing, max(s.safe.trailing, 14))
      VStack(alignment: .leading, spacing: 0) {
        HStack { Segments(g.ui.cars.map(\.name), g.ui.index(p.car), h: 44, size: s.phone ? 14 : 15, glassy: true) { g.photos!.car = g.ui.order[$0] }; Spacer(); Button { g.photos = nil } label: { Image(systemName: "xmark").font(.system(size: 15, weight: .bold)) }.buttonStyle(Pill(pad: 0)).accessibilityLabel("Close") }
        Spacer()
        Text(P.views[p.i]).font(.wide(s.phone ? 19 : 30, .heavy)).overRoad()
        Text("\(Text("\(c.name), \(P.paint[p.car]!)\(p.i > 6 ? "" : p.car == "s" ? ". Recoloured from Porsche’s Vanadium Grey picture, satin film added" : ". Satin film added to Porsche’s picture")\(s.phone ? "\n" : "  ")").foregroundStyle(Ink.mid))\(Text(.init("[Open it on porsche.com](\(P.links[p.car]!))")))").font(.text(s.phone ? 13 : 15)).tint(Ink.hi).padding(.top, 4).overRoad()
        if !s.low { thumbs(p).padding(.top, 14) }
      }.padding(.leading, s.left).padding(.trailing, s.right).padding(.top, s.top + 4).padding(.bottom, max(s.safe.bottom, 20))
    }.foregroundStyle(Ink.hi).animation(.easeOut(duration: 0.22), value: p) }
  private func arrow(_ i: String, _ n: String, _ d: Int) -> some View { Button { g.turn(d) } label: { Image(systemName: i).font(.system(size: 18, weight: .semibold)) }.buttonStyle(Pill(h: s.phone ? 46 : 56, pad: 0)).accessibilityLabel(n) }
  private func thumbs(_ p: Game.PhotoAt) -> some View { let w: CGFloat = s.phone ? 84 : 120; return Scroll(axis: .horizontal) { HStack(spacing: 8) { ForEach(g.ui.photos.views.indices, id: \.self) { k in Button { g.photos!.i = k } label: { Pic("photos/\(p.car)\(k)s.webp").frame(width: w, height: w * 9 / 16).clipShape(RoundedRectangle(cornerRadius: 9, style: .continuous)).overlay { if k == p.i { RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(Ink.hi, lineWidth: 2) } }.opacity(k == p.i ? 1 : 0.6) }.buttonStyle(Bare()).accessibilityLabel(g.ui.photos.views[k]) } } }.frame(height: w * 9 / 16) }
}
