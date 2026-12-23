// The screens as one view for the C++ side to lay over the picture.
import SwiftUI
/// The game's loop calls this once before each picture, so keys and sticks are read for the picture they steer. Seconds since the last one, or below 0 to go by the clock.
private let shared = Game.shared
@_cdecl("tp_tick") func tpTick(_ dt: Double) { shared.driven = true; if dt < 0 { shared.tick(Date()) } else { shared.still = true; shared.step(dt) } }
#if os(macOS)
/// For scripted runs: the screens as they stand, drawn to a file. A locked Mac shows no window, and glass draws only this way.
@_cdecl("tp_draw") func tpDraw(_ file: UnsafePointer<CChar>, _ w: Double, _ h: Double) { let r = ImageRenderer(content: GameUI(g: shared).frame(width: w, height: h).environment(\.picture, true).environment(\.colorScheme, .dark)); r.scale = 2; if let m = r.cgImage { try? NSBitmapImageRep(cgImage: m).representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: String(cString: file))) } }
final class Over<V: View>: NSHostingView<V> { override var isOpaque: Bool { false }; override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true } }
@_cdecl("tp_screens") func tpScreens(_ root: UnsafePointer<CChar>) -> UnsafeMutableRawPointer { Res.root = URL(fileURLWithPath: String(cString: root)); return Unmanaged.passRetained(Over(rootView: GameUI(g: shared))).toOpaque() }
#else
@_cdecl("tp_screens") func tpScreens(_ root: UnsafePointer<CChar>) -> UnsafeMutableRawPointer { Res.root = URL(fileURLWithPath: String(cString: root)); let c = UIHostingController(rootView: GameUI(g: shared)); c.view.backgroundColor = .clear; return Unmanaged.passRetained(c).toOpaque() }
#endif
