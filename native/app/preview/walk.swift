// Plays through the screens against the moving stand-in, with real key events, and says what did not go as it should. No window is shown.
import SwiftUI
import AppKit

func walk() -> Bool {
  NSApplication.shared.setActivationPolicy(.prohibited); Store.box = UserDefaults(suiteName: "threepedals.walk"); UserDefaults().removePersistentDomain(forName: "threepedals.walk")
  let g = Game(); var bad = 0; func ok(_ n: String, _ v: Bool) { print("\(v ? "ok  " : "FAIL") \(n)"); if !v { bad += 1 } }
  func run(_ s: Double) { for _ in 0..<Int(s * 60) { tp_mock_run(1 / 60); g.step(1 / 60) } }
  func key(_ code: UInt16, _ down: Bool = true) { NSApp.sendEvent(NSEvent.keyEvent(with: down ? .keyDown : .keyUp, location: .zero, modifierFlags: [], timestamp: 0, windowNumber: 0, context: nil, characters: "", charactersIgnoringModifiers: "", isARepeat: false, keyCode: code)!) }
  func tap(_ code: UInt16) { key(code); key(code, false); run(0.05) } // 0 A, 1 S, 2 D, 13 W, 14 E, 12 Q, 46 M, 35 P, 8 C, 9 V, 15 R, 4 H, 36 Enter, 53 Escape, 123.. arrows
  run(2.5); ok("boot, then home", g.mode == .home)
  let r0 = g.pick.road; tap(124); ok("right arrow picks the next road", g.pick.road != r0); tap(125); ok("down arrow picks the next car", g.pick.car == "s")
  tap(36); ok("Enter plays: loading", g.mode == .load && g.card); run(3); ok("driving", g.mode == .drive && !g.card); ok("a hint is shown", !g.note.isEmpty)
  key(0); run(0.4); ok("A steers left", g.input.steer > 0.3); key(0, false); run(1); ok("and lets go", abs(g.input.steer) < 0.02)
  tap(35); ok("P pauses", g.paused); let t = g.live.time; run(1); ok("time stands still", g.live.time == t); tap(35); run(0.5); ok("P goes on", !g.paused && g.live.time > t)
  let c = g.camera; tap(8); ok("C changes camera", g.camera == c + 1); tap(9); ok("V: film cameras", g.camera == Int(TP_CAM_FILM)); tap(9); ok("V again: back", g.camera == c + 1)
  tap(4); ok("H hides the display", g.hideHud); tap(4)
  tap(14); ok("a shift key takes over: Manual", !g.easy && g.pick.mode == "m")
  while g.gear > 1 { tap(12) }; key(13); run(1); key(13, false); tap(12); ok("too fast for reverse: says so", g.gear == 1 && g.note.hasPrefix("Stop first")); key(1); run(12); ok("Brake alone does not reverse in Manual", g.gear == 1 && g.stopped); tap(12); ok("Q from first, stopped: reverse", g.gear == -1 && g.note.hasPrefix("Reverse")); key(1, false); tap(14); ok("E: first again", g.gear == 1)
  tap(46); ok("M: Easy", g.easy); key(1); for _ in 0..<200 where g.gear > 0 { run(0.1) }; ok("Easy, Brake held: backs up", g.gear == -1 && g.note.hasPrefix("Backing up")); key(1, false); run(0.5); ok("let go: drives on", g.gear > 0)
  NotificationCenter.default.post(name: NSApplication.didResignActiveNotification, object: nil); run(0.05); ok("another app in front: the drive waits", g.paused); NotificationCenter.default.post(name: NSApplication.didBecomeActiveNotification, object: nil); tap(35); run(0.05); ok("and goes on when told", !g.paused)
  g.settings = true; g.keys.ask("up", 0); tap(3); ok("F is now shift up", g.keys.action("KeyF") == "up"); g.keys.use("classic"); ok("preset puts E back", g.keys.action("KeyE") == "up"); tap(53); ok("Escape closes settings only", !g.settings && g.mode == .drive)
  run(80); ok("finished, with a result", g.outcome != nil); let best = Store.get(Store.bestKey("s", g.roadInfo.id, true), Double.self); ok("best time saved", best != nil && g.outcome?.best == true)
  g.again("s"); run(3); ok("a new run: no gap to your best yet", g.ahead == nil || abs(g.ahead!) < 9); run(14); ok("then how far ahead of it or behind: \(g.ahead.map { String(format: "%.2f", $0) } ?? "nothing")", g.ahead != nil); tap(46); run(2); ok("Manual has a best of its own, and none yet", g.ahead == nil); tap(46)
  g.again("g"); run(3.2); ok("Try the GT3", g.mode == .drive && g.outcome == nil && g.car == 2); tap(53); ok("Escape: the menu, and the run is kept", g.mode == .drive && g.paused); tap(53); ok("Escape again: on it goes", !g.paused); g.home(); run(0.1); ok("Main menu", g.mode == .home)
  g.compare = true; g.assume.keep = 125; g.assume.money = 0; g.assume.markup = 0; ok("sliders change the winner to the GT3", g.value.first == "g"); g.assume = g.ui.roi.def; tap(53); ok("Escape closes the comparison", !g.compare)
  g.photos = .init(car: "t"); tap(124); tap(125); ok("arrows turn the photos", g.photos == .init(car: "s", i: 1)); tap(53)
  g.film(); run(7); ok("film with a caption", g.mode == .film && g.caption != nil); tap(35); ok("P pauses the film", g.paused); g.skip(); run(0.1); ok("skip to the podium", g.mode == .podium && !g.paused)
  // the same screens laid out live in a window that stays off every display: do they run?
  let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 720), styleMask: .borderless, backing: .buffered, defer: false), h = NSHostingView(rootView: GameUI(g: g)); w.contentView = h; w.setFrameOrigin(NSPoint(x: -9000, y: -9000)); w.orderFrontRegardless()
  func live(_ s: Double) { let e = Date() + s; while Date() < e { RunLoop.main.run(until: Date() + 0.01) } }
  g.home(); live(0.3); let was = g.live.time; g.drive(); live(4); ok("the view drives the game by itself: \(g.mode), \(String(format: "%.1f", g.live.time)) s", g.mode == .drive && g.live.time != was)
  for f in [{ g.pause(true) }, { g.settings = true }, { g.settings = false; g.home(); g.compare = true }, { g.closeCompare(); g.photos = .init(car: "g") }, { g.photos = nil; g.touch = true; g.drive() }] { f(); live(0.4) }; ok("every page opens live", true); w.orderOut(nil)
  ok("what was picked is saved", Store.get("pick", Pick.self) == g.pick); UserDefaults().removePersistentDomain(forName: "threepedals.walk"); print(bad == 0 ? "walk-through: all good" : "walk-through: \(bad) wrong"); return bad == 0
}
