// The screens alone, over a still picture of the game. ui <repo> [--shots [words] | --check-roi | --walk]
import SwiftUI
import AppKit

struct Case { let name: String, back: String, size: CGSize, safe: EdgeInsets?, touch: Bool, scroll: CGFloat, set: (Game) -> Void
  init(_ n: String, _ b: String, _ k: String, scroll: CGFloat = 0, _ f: @escaping (Game) -> Void) { back = b; self.scroll = scroll; set = f; name = n + "-" + k; touch = k != "mac"
    switch k { case "land": size = CGSize(width: 874, height: 402); safe = EdgeInsets(top: 0, leading: 62, bottom: 21, trailing: 62); case "tall": size = CGSize(width: 402, height: 874); safe = EdgeInsets(top: 62, leading: 0, bottom: 34, trailing: 0); case "pad": size = CGSize(width: 1210, height: 834); safe = EdgeInsets(top: 24, leading: 0, bottom: 20, trailing: 0); default: size = CGSize(width: 1600, height: 900); safe = EdgeInsets() } } }

func snap(_ f: (inout TPSnapshot) -> Void) { var s = TPSnapshot(); s.mode = Int32(TP_DRIVE); s.camera = 2; s.shot = -1; s.gear = 3; s.speed = 41.6; s.rpm = 5650; s.boost = 0.8; s.throttle = 0.85; s.time = 48.37; s.easy = 1; s.flow = 0.7; s.road = Int32(TP_SEBRING); s.ncars = 3; s.place = 2; s.cars = (TPCar(car: 0, s: 1480, gap: 0), TPCar(car: 2, s: 1522, gap: 42), TPCar(car: 1, s: 1457, gap: -23)); f(&s); tp_mock_freeze(&s) }

func cases() -> [Case] {
  let chase = "n/new1.png", hero = "ft1.png"; var L: [Case] = []; func all(_ n: String, _ b: String, _ k: [String] = ["mac", "land", "tall"], scroll: CGFloat = 0, _ f: @escaping (Game) -> Void) { for q in k { L.append(Case(n, b, q, scroll: scroll, f)) } }
  let home = { (_: Game) in snap { $0.mode = Int32(TP_HOME) } }
  all("home", hero, ["mac", "land", "tall", "pad"], home); all("home2", "fs1.png", ["mac"]) { g in g.pick = Pick(car: "s", road: "ring:13820"); home(g) }
  all("easy", chase, ["mac", "land", "tall", "pad"]) { _ in snap { _ in } }
  all("manual", chase, ["mac", "land", "tall", "pad"]) { g in g.pick.mode = "m"; snap { $0.easy = 0; $0.rpm = 7350; $0.gear = 2; $0.speed = 34.4; $0.brake = 0.1 } }
  all("note", chase, ["mac", "land", "tall"]) { _ in snap { $0.note = Int32(TP_NOTE_STUCK); $0.noteN = 1; $0.time = 4 } }
  all("first", chase) { g in g.pick.mode = "m"; snap { $0.easy = 0; $0.gear = 1; $0.speed = 0; $0.note = Int32(TP_NOTE_ASK); $0.noteN = 1 } }; all("reverse", chase) { g in g.pick.mode = "m"; snap { $0.easy = 0; $0.gear = -1; $0.speed = 3; $0.note = Int32(TP_NOTE_REVERSE); $0.noteN = 1 } }; all("reverse-easy", chase) { _ in snap { $0.gear = -1; $0.speed = 3; $0.note = Int32(TP_NOTE_REVERSE); $0.noteN = 1 } }
  all("menu", chase) { _ in snap { $0.paused = 1 } }; all("menu-manual", chase) { g in g.pick.mode = "m"; g.pick.lift = true; snap { $0.paused = 1; $0.easy = 0 } }
  all("cockpit", "n/ui/cockpit.png") { _ in snap { $0.inside = 1; $0.dash = 1; $0.camera = 0; $0.road = Int32(TP_RING); $0.cars.0.s = 3800 } }
  all("film", "n/ui/film.png") { _ in snap { $0.mode = Int32(TP_FILM); $0.road = Int32(TP_RING); $0.shot = 11; $0.cars.0.s = 2650; $0.film = 0.13 } }
  all("film-menu", "n/ui/film.png", ["mac", "land"]) { _ in snap { $0.mode = Int32(TP_FILM); $0.road = Int32(TP_RING); $0.shot = 9; $0.cars.0.s = 2650; $0.film = 0.13; $0.paused = 1 } }
  all("load", hero) { _ in snap { $0.mode = Int32(TP_LOAD); $0.card = 1; $0.road = Int32(TP_LAGUNA); $0.loading = 0.62 } }; all("load-part", hero, ["mac", "tall"]) { g in g.pick.road = "ring:13820"; g.drive(); snap { $0.mode = Int32(TP_LOAD); $0.card = 1; $0.road = Int32(TP_RING); $0.loading = 0.55 } }; all("boot", hero) { _ in snap { $0.mode = Int32(TP_BOOT); $0.loading = 0.4 } }
  all("result", chase) { _ in snap { $0.finished = 1; $0.full = 1; $0.place = 1; $0.time = 138.42; $0.clean = 0.86; $0.simLap = 142.7 } }
  all("result-ring", chase) { g in g.pick.mode = "m"; snap { $0.finished = 1; $0.full = 1; $0.easy = 0; $0.place = 3; $0.time = 481.42; $0.road = Int32(TP_RING) } }
  all("podium", "fs0.png") { _ in snap { $0.mode = Int32(TP_PODIUM) } }
  all("settings", chase) { g in snap { $0.paused = 1 }; g.settings = true }; all("keys", chase, ["mac"], scroll: 560) { g in snap { $0.paused = 1 }; g.settings = true; g.keys.ask("up", 1) }
  all("photos", hero) { g in home(g); g.photos = .init(car: "s", i: 2) }
  for (i, y) in [0, 760, 1500, 2300].enumerated() { all("compare\(i)", hero, ["mac"], scroll: CGFloat(y)) { g in home(g); g.compare = true } }; for (i, y) in [0, 780, 1600].enumerated() { all("compare\(i)", hero, ["tall"], scroll: CGFloat(y)) { g in home(g); g.compare = true } }; all("compare0", hero, ["land"]) { g in home(g); g.compare = true }
  return L
}

struct Still: View { let path: String; var body: some View { GeometryReader { o in if let i = NSImage(contentsOfFile: path) { Image(nsImage: i).resizable().aspectRatio(contentMode: .fill).frame(width: o.size.width, height: o.size.height).clipped() } } } }

MainActor.assumeIsolated {
  let arg = CommandLine.arguments, repo = arg[1], stage = repo + "/build/native/ui/res"; let fm = FileManager.default; try? fm.createDirectory(atPath: stage, withIntermediateDirectories: true)
  for (n, t) in [("data", "/build/native/data"), ("assets", "/assets")] where !fm.fileExists(atPath: stage + "/" + n) { try! fm.createSymbolicLink(atPath: stage + "/" + n, withDestinationPath: repo + t) }
  Res.root = URL(fileURLWithPath: stage)
  if arg.contains("--check-roi") { let r = try! Value.check(URL(fileURLWithPath: repo + "/build/native/data/roi-check.json")); print("value model: \(r.cases) cases, \(r.wrong) differ from js/roi.js, largest relative difference \(r.worst)"); exit(r.wrong == 0 ? 0 : 1) }
  if arg.contains("--walk") { exit(walk() ? 0 : 1) }
  if let i = arg.firstIndex(of: "--shots") {
    // Liquid Glass draws off screen only after some window has shown it: a small one, never put on the screen
    NSApplication.shared.setActivationPolicy(.prohibited); let w0 = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 80, height: 45), styleMask: .borderless, backing: .buffered, defer: false), h0 = NSHostingView(rootView: Text("x").glassEffect()); h0.frame = w0.contentLayoutRect; w0.contentView = h0; h0.layoutSubtreeIfNeeded(); RunLoop.main.run(until: Date() + 0.2)
    Store.box = nil; let want = Array(arg[(i + 1)...]); let t0 = Date(); var n = 0
    for c in cases() where want.isEmpty || want.contains(where: { c.name.contains($0) }) { autoreleasepool {
      Store.box = nil; let g = Game(); g.touch = c.touch
      if c.name.hasPrefix("result") || c.name.hasPrefix("easy") || c.name.hasPrefix("load") { Store.box = UserDefaults(suiteName: "threepedals.pictures"); for (k, v) in [("best-t-sebring-easy", 139.9), ("best-t-laguna-easy", 101.3), ("best-t-ring", 477.2)] { Store.set(k, v) } }
      c.set(g); g.step(0.016); if c.name.hasPrefix("note") { snap { $0.note = Int32(TP_NOTE_STUCK); $0.noteN = 2; $0.easy = 0 }; g.step(0.016) }; if c.name.hasPrefix("film-") || !c.name.hasPrefix("note") { if g.mode == .drive { g.note = "" } }
      let v = ZStack { Still(path: repo + "/dev/out/" + c.back); GameUI(g: g, pretend: c.safe) }.frame(width: c.size.width, height: c.size.height).environment(\.picture, true).environment(\.pictureScroll, c.scroll).environment(\.colorScheme, .dark)
      let r = ImageRenderer(content: v); r.scale = c.touch && !c.name.hasSuffix("pad") ? 2 : 1; guard let im = r.cgImage else { print("no picture: \(c.name)"); return }
      try! NSBitmapImageRep(cgImage: im).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: repo + "/dev/out/n/ui/\(c.name).png")); n += 1
    } }
    UserDefaults().removePersistentDomain(forName: "threepedals.pictures"); print("\(n) pictures in \(String(format: "%.1f", -t0.timeIntervalSinceNow)) s"); exit(0)
  }
  let app = NSApplication.shared; app.setActivationPolicy(.regular)
  let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 720), styleMask: [.titled, .closable, .resizable, .miniaturizable], backing: .buffered, defer: false); w.title = "Three Pedals: screens with a stand-in game"
  w.contentView = NSHostingView(rootView: ZStack { Still(path: repo + "/dev/out/n/new1.png"); GameUI() }); w.center(); w.makeKeyAndOrderFront(nil); app.activate(); app.run()
}
