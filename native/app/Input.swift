// Keyboard, touch and game controller, joined into one smoothed set of pedals and steering: a port of 1.x's input.js.
import SwiftUI
import GameController

final class Input {
  let keys: Bindings
  var gas = false, brake = false // the pedals on the screen
  var slide: Double? = nil      // the thumb, -1 left .. 1 right
  private(set) var steer = 0.0, throttle = 0.0, brk = 0.0
  private var held: [String: Set<String>] = [:], pad: Set<String> = []
  private(set) var padUsed = false // a controller was the last thing touched, so the pedals on the screen step aside
  var key: (String) -> Bool = { _ in false } // a key went down, by web code -> was it used
  var left: () -> Void = {}; private(set) var away = false // the player is in another app
  private var monitor: Any?
  init(_ k: Bindings) { keys = k }

  // keys arrive from AppKit on a Mac, and from GameController where an iPad or iPhone has a keyboard
  func listen() {
    guard monitor == nil else { return }
    #if os(macOS)
    monitor = NSEvent.addLocalMonitorForEvents(matching: [.keyDown, .keyUp, .flagsChanged]) { [unowned self] e in
      guard let c = KeyCodes.mac[e.keyCode] else { return e }
      if e.type == .flagsChanged { let bit: [String: UInt] = ["ShiftLeft": 0x2, "ShiftRight": 0x4, "ControlLeft": 0x1, "ControlRight": 0x2000, "AltLeft": 0x20, "AltRight": 0x40]; guard let b = bit[c] else { return e }; if e.modifierFlags.rawValue & b != 0 { _ = down(c) } else { up(c) }; return e }
      if e.type == .keyUp { up(c); return e }; if e.modifierFlags.contains(.command) { return e }
      return e.isARepeat ? (keys.action(c) != nil && steering ? nil : e) : down(c) ? nil : e
    }
    let gone = NSApplication.didResignActiveNotification, back = NSApplication.didBecomeActiveNotification
    #else
    let gone = UIApplication.willResignActiveNotification, back = UIApplication.didBecomeActiveNotification
    let hook = { [weak self] in GCKeyboard.coalesced?.keyboardInput?.keyChangedHandler = { _, _, code, on in MainActor.assumeIsolated { guard let c = KeyCodes.hid[code.rawValue] else { return }; if on { _ = self?.down(c) } else { self?.up(c) } } } }
    hook(); monitor = NotificationCenter.default.addObserver(forName: .GCKeyboardDidConnect, object: nil, queue: .main) { _ in MainActor.assumeIsolated { hook() } }
    #endif
    let on = { [weak self] (n: Notification.Name, f: @escaping (Input) -> Void) in _ = NotificationCenter.default.addObserver(forName: n, object: nil, queue: .main) { _ in MainActor.assumeIsolated { if let self { f(self) } } } }
    on(gone) { $0.away = true; $0.release(); $0.left() }; on(back) { $0.away = false }; on(.GCControllerDidDisconnect) { if $0.padUsed { $0.left() } }
  }
  var steering = false // a drive is on, so held keys drive
  private func down(_ c: String) -> Bool { if key(c) { return true }; guard steering, let a = keys.action(c), ["left", "right", "gas", "brake"].contains(a) else { return false }; held[a, default: []].insert(c); return true }
  private func up(_ c: String) { for a in held.keys { held[a]!.remove(c) } }
  func release() { held = [:]; gas = false; brake = false; slide = nil }

  // buttons pressed on a controller since the last call
  func pressed() -> [String] {
    guard let g = (GCController.current ?? GCController.controllers().first)?.extendedGamepad else { pad = []; padUsed = false; return [] }
    var now: Set<String> = []; for (n, b) in [("a", g.buttonA), ("b", g.buttonB), ("x", g.buttonX), ("y", g.buttonY), ("rb", g.rightShoulder), ("lb", g.leftShoulder), ("menu", g.buttonMenu), ("left", g.dpad.left), ("right", g.dpad.right), ("up", g.dpad.up), ("down", g.dpad.down)] where b.isPressed { now.insert(n) }
    if !now.isEmpty || abs(g.leftThumbstick.xAxis.value) > 0.2 || g.rightTrigger.value > 0.1 || g.leftTrigger.value > 0.1 { padUsed = true }
    defer { pad = now }; return now.subtracting(pad).sorted()
  }
  func touched() { padUsed = false }

  func read(_ dt: Double, _ speed: Double) -> TPInput {
    func on(_ a: String) -> Double { held[a]?.isEmpty == false ? 1 : 0 }; func soft(_ v: Double) -> Double { -(v < 0 ? -1 : 1) * pow(abs(v), 1.4) }
    var L = on("left") - on("right"), g = max(on("gas"), gas ? 1 : 0), b = max(on("brake"), brake ? 1 : 0), an = false; if let slide { L = soft(slide); an = true }
    if let p = (GCController.current ?? GCController.controllers().first)?.extendedGamepad { let ax = Double(p.leftThumbstick.xAxis.value), d = abs(ax) < 0.08 ? 0 : (abs(ax) - 0.08) / 0.92 * (ax < 0 ? -1 : 1); if d != 0 { L = soft(d); an = true }; g = max(g, Double(p.rightTrigger.value)); b = max(b, Double(p.leftTrigger.value)) }
    func C(_ v: Double, _ a: Double, _ b: Double) -> Double { min(max(v, a), b) }; func sign(_ v: Double) -> Int { v > 0 ? 1 : v < 0 ? -1 : 0 }
    let rate = L == 0 ? 5.5 : sign(L) != sign(steer) ? 6.5 : 2.6 - C(speed / 70, 0, 1) * 0.9
    steer += an ? (L - steer) * min(1, dt * 14) : C(L - steer, -rate * dt, rate * dt); throttle += C(g - throttle, -9 * dt, 6 * dt); brk += C(b - brk, -9 * dt, 5.5 * dt)
    return TPInput(steer: Float(steer), throttle: Float(throttle), brake: Float(brk), clutch: 0, handbrake: 0)
  }
}
