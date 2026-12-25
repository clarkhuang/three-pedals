// The screens' view of the game: reads the snapshot once a frame, sends commands, and decides what is shown. The rules are those of 1.x's main.js and 1.x's ui.js.
import SwiftUI

enum Mode: Int32 { case boot, home, load, drive, film, podium }
struct CarPos: Equatable { var car = 0, s = 0.0, gap = 0.0 }
struct Live: Equatable { var speed = 0.0, rpm = 0.0, boost = 0.0, throttle = 0.0, brake = 0.0, steer = 0.0, time = 0.0, flow = 0.0, push = 0.0, film = 0.0, saving = 0.0, cars: [CarPos] = [] } // changes every frame: only small views read it
struct Outcome: Equatable { var car: String, road: RoadInfo, start: Double?, easy, rivals, full, best: Bool, time, clean, sim: Double, place: Int, old: Double?
  static func == (a: Outcome, b: Outcome) -> Bool { a.time == b.time && a.car == b.car && a.road.id == b.road.id } }

@Observable final class Game {
  static let shared = Game()
  let ui = Res.ui; let keys = Bindings(); @ObservationIgnored let input: Input
  // what the player chose
  var pick = Store.get("pick", Pick.self) ?? Pick() { didSet { Store.set("pick", pick) } }
  var paint: [String: Int]; var satin: [String: Bool]; private(set) var loaded: Set<String> = [] // starts from the owner's builds at every launch. loaded: the cars shown fully optioned, whose colours are kept apart under "t+"
  var volume = Store.get("sound", Float.self) ?? 0.8 { didSet { tp_volume(volume); Store.set("sound", volume) } }
  var quality = Store.get("picture", Int32.self) ?? 0 { didSet { tp_quality(quality); Store.set("picture", quality) } }
  var assume = Res.ui.roi.def                          // the sliders on the comparison page
  // what the game is doing. Each changes only when it has to, so that a screen is redrawn only when it must be
  private(set) var mode = Mode.boot; private(set) var paused = false; private(set) var road = 0; private(set) var car = 0; private(set) var camera = 2; private(set) var inside = false; private(set) var dash = false; private(set) var card = false; private(set) var loading = 0.0; private(set) var failed = false
  private(set) var gear = 1; private(set) var stopped = true; private(set) var shifting = false; private(set) var limiter = false; private(set) var easy = true; private(set) var place = 1; private(set) var letting = 0 /* 1 the front, 2 the rear */; private(set) var helpOff = false; private(set) var section = ""; private(set) var shot = -1; private(set) var live = Live(); private(set) var outcome: Outcome?; private(set) var ahead: Double? // seconds behind your best here, below 0 ahead of it
  // what lies over it
  var settings = false; var compare = false { didSet { cover() } }; var photos: PhotoAt? { didSet { cover() } }
  var hideHud = false; var note = ""; var caption: (String, String)?; var stirred = false; private(set) var padUsed = false
  var touch: Bool                                      // steer and brake on the glass
  @ObservationIgnored private var raw = TPSnapshot(); @ObservationIgnored private var trip = TPDrive(road: 0, car: 0, start: -1, easy: 1, rivals: 1, stability: 1, liftBrake: 0, drift: 0, camera: 2); @ObservationIgnored private var last: Date?
  private struct Quiet { var camI: Int32 = 2, noteT = 0.0, noteN: Int32 = 0, bumpN: Int32 = 0, stirT = 0.0, coach = 9, coachT = 0.0, ready = false, finished = false } // kept between frames, never shown
  @ObservationIgnored private var q = Quiet(); @ObservationIgnored private var trace = Trace()
  struct PhotoAt: Equatable { var car: String, i = 0 }

  init() {
    input = Input(keys); let at = { (p: String) in Res.ui.paints.firstIndex { $0.id == p } ?? 0 }; paint = Dictionary(uniqueKeysWithValues: Res.ui.cars.flatMap { [($0.id, at($0.paint)), ($0.id + "+", at($0.loaded.paint))] }); satin = Dictionary(uniqueKeysWithValues: Res.ui.order.flatMap { [($0, false), ($0 + "+", false)] })
    #if os(iOS)
    touch = true
    #else
    touch = false
    #endif
    if !ui.starts.contains(where: { $0.id == pick.road }) { pick.road = "bigsur" }
    input.key = { [unowned self] in down($0) }; input.left = { [unowned self] in left() }
  }
  var picked: CarInfo { ui.car(pick.car) }; var start: StartInfo { ui.starts.first { $0.id == pick.road }! }; var roadInfo: RoadInfo { ui.roads[road] }; var part: StartInfo? { trip.start < 0 ? nil : ui.starts.first { $0.road == roadInfo.id && $0.start.map(Float.init) == trip.start } } // the stretch being driven, when it is not all of the road
  var carInfo: CarInfo { ui.cars[car] }
  var value: Value { Value(assume, price: price) }; private var order: [Int32] { value.order.map { Int32(ui.index($0)) } }
  var driving: Bool { mode == .drive }; var covered: Bool { compare || photos != nil }

  // ---------------------------------------------------------------- once a frame
  var still = false // a scripted run: no fades, which a locked screen never finishes
  var driven = false // tp_tick keeps the time; otherwise GameUI's TimelineView does
  func tick(_ now: Date) { let dt = last.map { min(0.05, max(0, now.timeIntervalSince($0))) } ?? 0; last = now; step(dt) }
  func step(_ dt: Double) {
    if !q.ready { q.ready = true; input.listen(); for c in ui.order { sendPaint(c) }; tp_volume(volume); tp_quality(quality) }
    input.steering = mode == .drive && !paused && outcome == nil; for b in input.pressed() { button(b) }; put(\.padUsed, input.padUsed)
    var i = input.read(dt, live.speed); if input.steering { tp_input(&i) }
    tp_snapshot(&raw); take(dt)
  }
  private func put<T: Equatable>(_ k: ReferenceWritableKeyPath<Game, T>, _ v: T) { if self[keyPath: k] != v { self[keyPath: k] = v } }
  private func take(_ dt: Double) {
    let r = raw, was = mode; put(\.mode, Mode(rawValue: r.mode) ?? .home); put(\.paused, r.paused != 0 && (mode == .drive || mode == .film)); put(\.road, Int(r.road)); put(\.car, Int(r.car)); put(\.camera, Int(r.camera)); put(\.inside, r.inside != 0); put(\.dash, r.dash != 0); put(\.card, r.card != 0); put(\.loading, Double(r.loading)); put(\.failed, r.failed != 0)
    guard mode == .drive || mode == .film else { put(\.outcome, nil); put(\.shot, -1); if caption != nil { caption = nil }; if mode == .home && was != .home { note = "" }; return }
    let C = withUnsafeBytes(of: r.cars) { Array($0.bindMemory(to: TPCar.self).prefix(Int(r.ncars))) }.map { CarPos(car: Int($0.car), s: Double($0.s), gap: Double($0.gap)) }
    put(\.live, Live(speed: Double(r.speed), rpm: Double(r.rpm), boost: Double(r.boost), throttle: Double(r.throttle), brake: Double(r.brake), steer: Double(r.steer), time: Double(r.time), flow: Double(r.flow), push: Double(r.push), film: Double(r.film), saving: Double(r.saving), cars: C))
    put(\.gear, Int(r.gear)); put(\.stopped, r.speed < 2); put(\.shifting, r.shifting != 0); put(\.limiter, r.limiter != 0); put(\.easy, r.easy != 0); put(\.place, Int(r.place)); put(\.letting, Int(r.letting)); put(\.helpOff, r.helpOff != 0); put(\.section, roadInfo.section(C.first?.s ?? 0))
    if Int(r.shot) != shot { shot = Int(r.shot); let cap = ui.film.shots.indices.contains(shot) ? ui.film.shots[shot].cap : nil; caption = cap.map { (($0[0] ?? "").replacingOccurrences(of: "{winner}", with: ui.car(value.first).name), $0.count > 1 ? $0[1] ?? "" : "") } }
    if mode == .drive && was != .drive { if input.away { left() }; say(easy ? easyHint : manualHint, 4.2); q.coach = easy ? 0 : 9; q.coachT = 0; q.noteN = r.noteN }
    if r.noteN != q.noteN { q.noteN = r.noteN; heard(r.note, r.noteV) }
    if mode == .drive && r.full != 0 && r.finished == 0 { let rd = roadInfo, s0 = rd.closed ? 190.0 : 40, s = C.first?.s ?? s0, k = Store.bestKey(ui.order[Int(r.car)], rd.id, easy); let new = Double(r.time) + 0.02 < trace.mine.last ?? 0; if new || k != trace.key { trace.begin(k, again: new); put(\.ahead, nil) }; if let a = trace.pass(rd.closed && s < s0 ? s - s0 + rd.length : s - s0, Double(r.time)) { put(\.ahead, a) } } else if r.full == 0 { put(\.ahead, nil) }
    buzz(Double(r.rumble), dt)
    if r.bumpN != q.bumpN { if r.bumpN > q.bumpN { knock(r.bump) }; q.bumpN = r.bumpN }
    if !paused { if q.noteT > 0 { q.noteT -= dt; if q.noteT <= 0 { note = "" } }; if easy && outcome == nil && mode == .drive { teach(dt) } }
    if q.stirT > 0 { q.stirT -= dt; if q.stirT <= 0 { stirred = false } }
    if mode == .drive && r.finished != 0 && !q.finished { end(r) }; q.finished = r.finished != 0; if !q.finished { put(\.outcome, nil) }
  }
  private func end(_ r: TPSnapshot) {
    let c = ui.order[Int(r.car)], rd = roadInfo, k = Store.bestKey(c, rd.id, easy), old = Store.get(k, Double.self), t = Double(r.time), full = r.full != 0, best = full && (old == nil || t < old!); if best { Store.set(k, t); trace.keep() } else if full, let old, trace.old.isEmpty { trace.keep(old / t) }
    input.release(); note = ""; outcome = Outcome(car: c, road: rd, start: trip.start < 0 ? nil : Double(trip.start), easy: easy, rivals: trip.rivals != 0, full: full, best: best, time: t, clean: Double(r.clean), sim: Double(r.simLap), place: Int(r.place), old: old)
  }

  // ---------------------------------------------------------------- hints. One at a time while Easy is new, and never about something already found
  func say(_ t: String, _ s: Double = 1.8) { note = t; q.noteT = s }
  private var easyHint: String { touch ? "Slide anywhere to steer. The car does the rest" : "Steer with \(keys.first("left")) and \(keys.first("right")). The car does the rest" }
  private var manualHint: String { touch ? "Manual: gas, brake and gears are yours" : "Manual: \(keys.first("gas")) gas, \(keys.first("brake")) brake, \(keys.first("up")) and \(keys.first("down")) shift" }
  private func heard(_ n: Int32, _ v: Int32) { switch Int(n) {
    case TP_NOTE_REVERSE: v == 1 ? say(touch ? "Backing up. Let go to drive on" : "Backing up. Let go of \(keys.first("brake")) to drive on", 2.6) : v == 2 ? say("Backing out") : say(touch ? "Reverse. Gas backs up, First drives on" : "Reverse. \(keys.first("gas")) backs up, \(keys.first("up")) is first again", 3.2)
    case TP_NOTE_STUCK: say(touch ? "Stuck? Tap Reverse, or Reset" : "Stuck? \(keys.first("down")) for reverse, or \(keys.first("reset")) to reset", 4.5)
    case TP_NOTE_STOP: say(gear < 0 ? "Stop first, then shift up" : "Stop first, then reverse")
    case TP_NOTE_ASK: say(touch ? "Tap Reverse to back up" : "\(keys.first("down")) for reverse", 2.6)
    case TP_NOTE_WRONG: say(touch ? "Wrong way. Turn round, or tap Reset" : "Wrong way. Turn round, or \(keys.first("reset")) to reset", 3)
    case TP_NOTE_PUT_BACK: say("Back on the road")
    case TP_NOTE_PASS: word("Past the \(ui.car(ui.order[Int(v)]).name)")
    case TP_NOTE_PASSED: word("The \(ui.car(ui.order[Int(v)]).name) is past you")
    case TP_NOTE_BENDS: word("\(v) clean bends in a row. Quicker now")
    case TP_NOTE_SLIDE: word(String(format: "Held that slide for %.1f s", Double(v) / 10))
    case TP_NOTE_TOW: word("Slipstream. Pull out and pass")
    case TP_NOTE_HIT: word(v == 0 ? "That knock cost you pace" : "The barrier cost you pace")
    default: break } }
  private func word(_ t: String) { if q.coach > 1 || q.noteT <= 0 { say(t, 1.7) } } // the race speaks, but never over the first lessons
  // a knock is felt in the hand on a phone
  #if os(iOS)
  private let light = UIImpactFeedbackGenerator(style: .medium), heavy = UIImpactFeedbackGenerator(style: .heavy)
  private func knock(_ hard: Float) { (hard > 0.4 ? heavy : light).impactOccurred(intensity: CGFloat(min(1, 0.35 + hard))) }
  private let ridge = UIImpactFeedbackGenerator(style: .rigid); @ObservationIgnored private var ridgeT = 0.0
  private func buzz(_ much: Double, _ dt: Double) { ridgeT -= dt; if much > 0.05 && !paused && ridgeT <= 0 { ridgeT = 0.07; ridge.impactOccurred(intensity: CGFloat(0.15 + 0.45 * much)) } } // the ridges of a kerb, or rough ground
  #else
  private func knock(_ hard: Float) {}; private func buzz(_ much: Double, _ dt: Double) {}
  #endif
  private func teach(_ dt: Double) {
    guard q.coach < 2, (Store.get("seen", Int.self) ?? 0) <= 2 else { return }; q.coachT += dt
    if q.coach == 0 && q.coachT > 8 { q.coach = 1; if live.push < 0.1 { say(touch ? "Hold Gas to push harder. Hold Brake to stop, then back up" : "Hold \(keys.first("gas")) to push harder. Hold \(keys.first("brake")) to stop, then back up", 4.2) } }
    else if q.coach == 1 && q.coachT > 20 { q.coach = 2; say(touch ? "Want the gears too? Tap Manual at any time" : "Want the gears too? \(keys.first("box")) switches to Manual at any time", 4.2); Store.set("seen", (Store.get("seen", Int.self) ?? 0) + 1) }
  }
  var hint: String { let k = keys; return easy ? "\(k.first("left")) and \(k.first("right")) steer. The car does the rest. Hold \(k.first("brake")) to stop and back up. \(k.first("box")) for manual, \(k.first("cam")) changes camera, \(k.first("reset")) resets." : "\(["gas", "left", "brake", "right"].map(k.first).joined(separator: " ")) to drive. \(k.first("up")) shifts up, \(k.first("down")) shifts down, and into reverse once stopped. \(k.first("box")) for Easy, \(k.first("cam")) changes camera, \(k.first("cine")) hands it to the film crew, \(k.first("reset")) resets." }

  // ---------------------------------------------------------------- commands
  func drive(_ car: String? = nil) {
    if let car { pick.car = car }; let s = start; trip = TPDrive(road: Int32(ui.roads.firstIndex { $0.id == s.road }!), car: Int32(ui.index(pick.car)), start: Float(s.start ?? -1), easy: pick.mode == "a" ? 1 : 0, rivals: pick.riv ? 1 : 0, stability: Int32(pick.stability), liftBrake: pick.lift ? 1 : 0, drift: pick.slides ? 1 : 0, camera: q.camI); go()
  }
  private func go() { settings = false; compare = false; input.release(); outcome = nil; q.finished = true; note = ""; tp_drive(&trip) }
  func again(_ car: String? = nil) { if let car { pick.car = car; trip.car = Int32(ui.index(car)) }; trip.easy = pick.mode == "a" ? 1 : 0; trip.rivals = pick.riv ? 1 : 0; trip.stability = Int32(pick.stability); trip.liftBrake = pick.lift ? 1 : 0; trip.drift = pick.slides ? 1 : 0; trip.camera = q.camI; go() }
  func film() { compare = false; settings = false; note = ""; tp_film(order) }
  func podium() { tp_podium(order) }
  func home() { settings = false; outcome = nil; input.release(); caption = nil; tp_home(Int32(ui.index(pick.car))) }
  func skip() { tp_pause(0); tp_skip() }
  func choose(car: String) { pick.car = car; if mode == .home { tp_home(Int32(ui.index(car))) } }
  func pause(_ on: Bool) { guard outcome == nil else { return }; if on { input.release() }; tp_pause(on ? 1 : 0); put(\.paused, on) }
  private func left() { if !still && mode == .drive || touch && mode == .film { pause(true) } } // another app is in front, or the controller went: the drive waits. A film goes on beside other work on a Mac
  func putBack() { tp_reset() }
  func setEasy(_ on: Bool) { pick.mode = on ? "a" : "m"; guard mode == .drive, easy != on else { return }; tp_easy(on ? 1 : 0); easy = on; q.coach = on ? 0 : 9; q.coachT = 0; say(on ? easyHint : manualHint, 3.6) }
  func shift(_ d: Int32) { tp_shift(d); if easy { setEasy(false) } } // a shift key takes over at once
  func set(lift: Bool? = nil, stability: Int? = nil, drift: Bool? = nil) { if let lift { pick.lift = lift }; if let stability { pick.stability = stability }; if let drift { pick.slides = drift }; tp_assist(Int32(pick.stability), pick.lift ? 1 : 0, pick.slides ? 1 : 0) }
  func look(_ c: Int) { if c < Int(TP_CAM_FILM) { q.camI = Int32(c) }; tp_camera(Int32(c)); camera = c }
  func set(paint p: Int? = nil, satin s: Bool? = nil) { let c = pick.car, k = key(c); if let p { paint[k] = p }; if let s { satin[k] = s }; sendPaint(c) }
  private func key(_ c: String) -> String { loaded.contains(c) ? c + "+" : c }
  var paintNow: Int { paint[key(pick.car)]! }; var satinNow: Bool { satin[key(pick.car)]! }; var full: Bool { loaded.contains(pick.car) }
  func price(_ c: CarInfo) -> Double { loaded.contains(c.id) ? c.loaded.price : c.price }
  func set(full on: Bool, _ car: String? = nil) { let c = car ?? pick.car; if on { loaded.insert(c) } else { loaded.remove(c) }; sendPaint(c) }
  private func sendPaint(_ c: String) { let k = key(c); tp_paint(Int32(ui.index(c)), Int32(paint[k]!), satin[k]! ? 1 : 0, loaded.contains(c) ? 1 : 0) }
  private func cover() { if mode == .home || mode == .podium { tp_pause(covered ? 1 : 0) } } // nothing to draw behind a full page
  func closeCompare() { compare = false; if mode == .podium { podium() } } // the sliders may have changed who stands where
  func stir() { q.stirT = 2.6; if !stirred { stirred = true } }

  func act(_ a: String) {
    guard mode == .drive else { return }
    switch a {
    case "up": shift(1); case "down": shift(-1); case "box": setEasy(!easy); case "reset": putBack(); case "hud": hideHud.toggle(); case "pause": pause(!paused)
    case "cam": look((Int(q.camI) + 1) % ui.cameras.count); case "cine": look(camera == Int(TP_CAM_FILM) ? Int(q.camI) : Int(TP_CAM_FILM)); default: break }
  }
  // a key went down. True: used, and not passed on
  private func down(_ c: String) -> Bool {
    if keys.waiting != nil { keys.take(c); return true }
    if photos != nil { switch c { case "Escape": photos = nil; case "ArrowRight": turn(1); case "ArrowLeft": turn(-1); case "ArrowDown": swap(1); case "ArrowUp": swap(-1); default: return false }; return true }
    if settings { if c == "Escape" { settings = false; return true }; return false }
    if compare { if c == "Escape" { closeCompare(); return true }; return false }
    if c == "Escape" { if mode == .home || mode == .boot { return false }; if mode == .film || mode == .drive && outcome == nil { pause(!paused) } else { home() }; return true } // the menu, not the end of the run
    if mode == .home { switch c { case "ArrowRight": road(1); case "ArrowLeft": road(-1); case "ArrowDown": nextCar(1); case "ArrowUp": nextCar(-1); case "Enter", "NumpadEnter": drive(); default: return false }; return true }
    if mode == .film && keys.action(c) == "pause" { pause(!paused); return true }
    guard mode == .drive, outcome == nil, let a = keys.action(c) else { return false }; if ["left", "right", "gas", "brake"].contains(a) { return false }; act(a); return true
  }
  // a controller button: A and right bumper shift up, X and left bumper down, Y camera, B reset, Menu pauses. On the other screens the pad chooses and A goes
  private func button(_ b: String) {
    if photos != nil { if b == "b" { photos = nil } else if b == "right" { turn(1) } else if b == "left" { turn(-1) }; return }; if settings { if b == "b" { settings = false }; return }; if compare { if b == "b" { closeCompare() }; return }
    if outcome != nil { if b == "a" { again() } else if b == "b" { home() }; return }
    switch mode {
    case .home: switch b { case "right": road(1); case "left": road(-1); case "down", "rb": nextCar(1); case "up", "lb": nextCar(-1); case "a", "menu": drive(); default: break }
    case .drive where paused: switch b { case "a", "b", "menu": pause(false); case "right": look((camera + 1) % (ui.cameras.count + 1)); case "left": look((camera + ui.cameras.count) % (ui.cameras.count + 1)); case "x": setEasy(!easy); default: break }
    case .drive: if let a = ["a": "up", "rb": "up", "x": "down", "lb": "down", "y": "cam", "b": "reset", "menu": "pause"][b] { act(a) }
    case .film: if b == "menu" || b == "a" { pause(!paused) } else if b == "b" { home() }
    case .podium: if b == "a" { drive(value.first) } else if b == "b" { home() }
    default: break }
  }
  private func road(_ d: Int) { let i = ui.starts.firstIndex { $0.id == pick.road }!, n = ui.starts.count; pick.road = ui.starts[(i + d + n) % n].id }
  private func nextCar(_ d: Int) { choose(car: ui.order[(ui.index(pick.car) + d + 3) % 3]) }
  func turn(_ d: Int) { guard let p = photos else { return }; let n = ui.photos.views.count; photos!.i = (p.i + d + n) % n }
  func swap(_ d: Int) { guard let p = photos else { return }; photos!.car = ui.order[(ui.index(p.car) + d + 3) % 3] }
}
