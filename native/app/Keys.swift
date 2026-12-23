// Key bindings, as in js/controls.js: two keys per action, by physical key. A key is named by its web code (KeyW, ArrowLeft) so that saved bindings and presets mean the same as before.
import SwiftUI
#if os(macOS)
import Carbon.HIToolbox
#endif

enum KeyCodes {
  // web code: Mac key code, USB HID usage
  static let all: [String: (mac: UInt16, hid: Int)] = {
    var t: [String: (UInt16, Int)] = [:]
    for (i, m) in [0, 11, 8, 2, 14, 3, 5, 4, 34, 38, 40, 37, 46, 45, 31, 35, 12, 15, 1, 17, 32, 9, 13, 7, 16, 6].enumerated() { t["Key" + String(UnicodeScalar(UInt8(65 + i)))] = (UInt16(m), 4 + i) }
    for (i, m) in [18, 19, 20, 21, 23, 22, 26, 28, 25, 29].enumerated() { t["Digit\((i + 1) % 10)"] = (UInt16(m), 30 + i) }
    for (i, m) in [83, 84, 85, 86, 87, 88, 89, 91, 92, 82].enumerated() { t["Numpad\((i + 1) % 10)"] = (UInt16(m), 89 + i) }
    for (i, m) in [122, 120, 99, 118, 96, 97, 98, 100, 101, 109, 103, 111].enumerated() { t["F\(i + 1)"] = (UInt16(m), 58 + i) }
    for (c, m, h) in [("Enter", 36, 40), ("Escape", 53, 41), ("Backspace", 51, 42), ("Tab", 48, 43), ("Space", 49, 44), ("Minus", 27, 45), ("Equal", 24, 46), ("BracketLeft", 33, 47), ("BracketRight", 30, 48), ("Backslash", 42, 49), ("Semicolon", 41, 51), ("Quote", 39, 52), ("Backquote", 50, 53), ("Comma", 43, 54), ("Period", 47, 55), ("Slash", 44, 56), ("CapsLock", 57, 57), ("Home", 115, 74), ("PageUp", 116, 75), ("Delete", 117, 76), ("End", 119, 77), ("PageDown", 121, 78), ("ArrowRight", 124, 79), ("ArrowLeft", 123, 80), ("ArrowDown", 125, 81), ("ArrowUp", 126, 82), ("NumpadDivide", 75, 84), ("NumpadMultiply", 67, 85), ("NumpadSubtract", 78, 86), ("NumpadAdd", 69, 87), ("NumpadEnter", 76, 88), ("NumpadDecimal", 65, 99), ("IntlBackslash", 10, 100), ("ControlLeft", 59, 224), ("ShiftLeft", 56, 225), ("AltLeft", 58, 226), ("MetaLeft", 55, 227), ("ControlRight", 62, 228), ("ShiftRight", 60, 229), ("AltRight", 61, 230), ("MetaRight", 54, 231)] { t[c] = (UInt16(m), h) }
    return t
  }()
  static let mac = Dictionary(uniqueKeysWithValues: all.map { ($1.mac, $0) }), hid = Dictionary(uniqueKeysWithValues: all.map { ($1.hid, $0) })
  private static let names = ["ArrowLeft": "←", "ArrowRight": "→", "ArrowUp": "↑", "ArrowDown": "↓", "ShiftLeft": "Left Shift", "ShiftRight": "Right Shift", "ControlLeft": "Left Ctrl", "ControlRight": "Right Ctrl", "AltLeft": "Left Option", "AltRight": "Right Option", "Comma": ",", "Period": ".", "Slash": "/", "Semicolon": ";", "Quote": "'", "BracketLeft": "[", "BracketRight": "]", "Backslash": "\\", "Backquote": "`", "Minus": "-", "Equal": "="]
  static func name(_ c: String?) -> String {
    guard let c else { return "" }; if let n = names[c] { return n }
    if c.hasPrefix("Key") { return printed(c) ?? String(c.dropFirst(3)) } // an AZERTY board shows its own letters
    if c.hasPrefix("Digit") { return String(c.dropFirst(5)) }; return c.hasPrefix("Numpad") ? "Num " + c.dropFirst(6) : c
  }
  private static func printed(_ c: String) -> String? {
    #if os(macOS)
    guard let m = all[c]?.mac, let k = TISCopyCurrentASCIICapableKeyboardLayoutInputSource()?.takeRetainedValue(), let p = TISGetInputSourceProperty(k, kTISPropertyUnicodeKeyLayoutData) else { return nil }
    let d = Unmanaged<CFData>.fromOpaque(p).takeUnretainedValue() as Data; var dead: UInt32 = 0, n = 0, out = [UniChar](repeating: 0, count: 4)
    let e = d.withUnsafeBytes { UCKeyTranslate($0.bindMemory(to: UCKeyboardLayout.self).baseAddress!, m, UInt16(kUCKeyActionDisplay), 0, UInt32(LMGetKbdType()), OptionBits(kUCKeyTranslateNoDeadKeysMask), &dead, 4, &n, &out) }
    return e == noErr && n > 0 ? String(utf16CodeUnits: out, count: n).uppercased() : nil
    #else
    return nil
    #endif
  }
}

@Observable final class Bindings {
  struct Saved: Codable { var preset: String, keys: [String: [String?]] }
  private(set) var preset = "classic"; private(set) var keys: [String: [String?]] = [:]
  @ObservationIgnored private var map: [String: String] = [:]
  var waiting: (action: String, slot: Int)? = nil // the key cell that takes the next key pressed
  var said = ""
  let actions = Res.ui.keys.actions.map { (id: $0[0], name: $0[1]) }, presets = Res.ui.keys.presets
  init() { let old = Store.get("keys", Saved.self); preset = old?.preset ?? "classic"; keys = copy(presets.first { $0.id == preset }?.k.mapValues { $0.map(Optional.some) } ?? old?.keys ?? presets[0].k.mapValues { $0.map(Optional.some) }); index(); base() } // a saved preset follows changes to that preset; only your own keys are read back
  private func copy(_ k: [String: [String?]]) -> [String: [String?]] { Dictionary(uniqueKeysWithValues: actions.map { a in let v = k[a.id] ?? []; return (a.id, [v.first ?? nil, v.count > 1 ? v[1] : nil]) }) }
  private func index() { map = [:]; for a in actions { for c in keys[a.id]! { if let c { map[c] = a.id } } } }
  private func commit() { index(); Store.set("keys", Saved(preset: preset, keys: keys)) }
  func action(_ code: String) -> String? { map[code] }
  func label(_ a: String) -> String { actions.first { $0.id == a }!.name }
  func first(_ a: String) -> String { let n = KeyCodes.name(keys[a]?.compactMap { $0 }.first); return n.isEmpty ? "no key" : n }
  func base() { said = preset == "custom" ? "Your own keys. Pick a preset to start again." : presets.first { $0.id == preset }!.sub }
  func use(_ id: String) { waiting = nil; preset = id; keys = copy(presets.first { $0.id == id }!.k.mapValues { $0.map(Optional.some) }); commit(); base() }
  func ask(_ a: String, _ slot: Int) { waiting = (a, slot); said = "Press the key for “\(label(a))”. Backspace clears it, Escape keeps it as it was." }
  // the next key pressed after ask(). A key given to one action is taken from the one that had it
  func take(_ code: String) {
    guard let (a, s) = waiting, !code.hasPrefix("Meta") else { return }; waiting = nil; if code == "Escape" { return base() }
    if code == "Backspace" { keys[a]![s] = nil; preset = "custom"; commit(); said = "“\(label(a))” \(keys[a]!.contains { $0 != nil } ? "has one key now." : "has no key now.")"; return }
    let was = map[code]; if let was { keys[was] = keys[was]!.map { $0 == code ? nil : $0 } }; keys[a]![s] = code; preset = "custom"; commit(); let n = KeyCodes.name(code)
    said = was != nil && was != a ? "\(n) now does “\(label(a))”. It was “\(label(was!))”\(keys[was!]!.contains { $0 != nil } ? "." : ", which has no key now.")" : "\(n) now does “\(label(a))”."
  }
}
