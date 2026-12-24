#include "synth.h"
#include "flat6.h"
#include "knock.h"
#include "tyre.h"
#include "webaudio.h"
#include <atomic>
namespace tp {
using namespace wa;
namespace {
struct Cmd { enum { Volume, Clunk, Update, Quiet, Crash, Rub } type; double a, b, side; int kind; bool up, inside; char focus; int n; Car cars[3]; Ear ear; Amb amb; };
struct Voice { // one car: the worklet processor, then lowpass, low shelf, peak, gain and pan
  char id = 0; double red = 7500, pl = 0; FlatSix e; Param rpm, load, boost, dop, turbo, g; Biquad lp, lo, pr; Panner pn; float raw[Q] = {};
  void init(double sr, const CarSpec& c) { id = c.id; red = c.redline; e.init(sr, c.id); rpm.init(sr, 800); load.init(sr, 0); boost.init(sr, 0); dop.init(sr, 1); turbo.init(sr, 1); g.init(sr, 0); pn.pan.init(sr, 0); lp.init(sr, Biquad::Low, 9000, .4f); lo.init(sr, Biquad::Shelf, 160); pr.init(sr, Biquad::Peak, 700, .9f); }
  void process() { const double l = (float)load.block(), lift = pl > .55 && l < .35 ? 1 : 0; pl = lift ? 0 : l > pl ? l : pl * .985 + l * .015; const double r = (float)rpm.block(), b = (float)boost.block(), d = (float)dop.block(), t = (float)turbo.block(); e.run(raw, {r, l, b, d, t, lift, red}, Q); }
};
struct Loop { Noise src; Biquad b; Param g; };
struct Shot { bool on = false, ramp = false; long long start = 0, stop = 0, end = 0; double t = 0, amp = 0, len = 0, pos = 0; Biquad b; };
double C(double v, double a, double b) { return std::max(a, std::min(b, v)); }
}
struct Synth::Impl {
  static constexpr int QN = 256, Shots = 32;
  double sr; uint32_t rs; long long frame = 0; Voice v[3]; Param master, rev; Convolver conv; Compressor comp; std::vector<float> nb; Loop wind, road; Shot shots[Shots]; int shot = 0; knock::All knocks; tyre::Set tyres;
  Cmd q[QN]; std::atomic<unsigned> head{0}, tail{0}; float outL[Q], outR[Q]; int used = Q;
  double random() { rs += 0x6D2B79F5u; uint32_t t = rs; t = (t ^ (t >> 15)) * (t | 1u); t ^= t + (t ^ (t >> 7)) * (t | 61u); return (t ^ (t >> 14)) / 4294967296.0; }
  Impl(double rate, const std::array<CarSpec, 3>& cars, uint32_t seed) : sr(rate), rs(seed) {
    knocks.sr = sr; tyres.init(sr); master.init(sr, 0); rev.init(sr, .25); comp.init(sr, -14, 30, 5, .004f, .16f);
    { std::vector<float> ir[2]; for (auto& d : ir) { d.resize((size_t)(int)(sr * .9)); double l = 0; for (size_t i = 0; i < d.size(); i++) { const double t = i / sr; l += ((random() * 2 - 1) - l) * .25; d[i] = (float)(l * std::exp(-t * 6.5) * (t < .02 ? 0 : 1)); } } conv.init(ir, sr); } // short outdoor slap for exterior shots
    for (int i = 0; i < 3; i++) v[i].init(sr, cars[i]);
    nb.resize((size_t)(sr * 3)); for (float& d : nb) d = (float)(random() * 2 - 1);
    auto ns = [&](Loop& l, Biquad::Type type, double f, double Qv) { l.src.buf = &nb; l.src.rate = (float)(.9 + random() * .2); l.b.init(sr, type, f, (float)Qv); l.g.init(sr, 0); l.src.pos = random() * 2 * sr; };
    ns(wind, Biquad::Band, 420, .5); ns(road, Biquad::Low, 210, .7); master.set(.8, .3);
  }
  void push(const Cmd& c) { const unsigned h = head.load(std::memory_order_relaxed); if (h - tail.load(std::memory_order_acquire) >= QN) return; q[h % QN] = c; head.store(h + 1, std::memory_order_release); } // a full queue (audio stopped for seconds) drops the call
  Shot& take() { Shot& s = shots[shot]; shot = (shot + 1) % Shots; return s; }
  void burst(double at, double f, double Qv, Biquad::Type type, bool ramp, double amp, double len, double stopAfter) {
    Shot& s = take(); s.on = true; s.ramp = ramp; s.t = at; s.amp = amp; s.len = len; s.b.init(sr, type, f, Qv); s.start = (long long)std::ceil(at * sr - 1e-7); s.stop = (long long)std::ceil((at + stopAfter) * sr - 1e-7); s.end = s.stop + (long long)(.05 * sr); s.pos = random() * sr;
  }
  void apply(const Cmd& c) {
    const double now = frame / sr;
    if (c.type == Cmd::Volume) master.set(c.a, .06);
    else if (c.type == Cmd::Clunk) { const double F[2][4] = {{0, 190, .30, .05}, {.085, 320, .42, .035}}; for (auto& h : F) burst(now + h[0], h[1] * (c.up ? 1 : 1.12), 3, Biquad::Band, true, h[2] * (c.inside ? 1 : .12), h[3] * 2.2, .2); }
    else if (c.type == Cmd::Crash) knocks.hit(c.kind, c.a, c.side, c.inside);
    else if (c.type == Cmd::Rub) knocks.rub(c.kind, c.a, c.b, c.side, c.inside);
    else if (c.type == Cmd::Quiet) { knocks.quiet(); tyres.quiet(); for (auto& x : v) x.g.set(0, .08); for (Loop* l : {&wind, &road}) l->g.set(0, .08); }
    else update(c);
  }
  void update(const Cmd& u) {
    auto S = [](Param& p, double x, double k = .05) { p.set(x, k); }; bool seen[3] = {}; const Ear& ear = u.ear; const bool inside = u.inside;
    for (int i = 0; i < u.n; i++) { const Car& c = u.cars[i]; int j = 0; while (j < 3 && v[j].id != c.id) j++; if (j == 3) continue; Voice& w = v[j]; seen[j] = true;
      const bool mine = c.id == u.focus && inside; const double dx = c.x - ear.x, dy = c.y - ear.y, dz = c.z - ear.z, r = std::max(1.2, std::hypot(dx, dy, dz)), vr = ((c.vx - ear.vx) * dx + (c.vz - ear.vz) * dz) / r, dop = mine ? 1 : C(343 / (343 + vr), .72, 1.4);
      w.rpm.set(c.rpm, .018); w.load.set(c.load, .018); w.boost.set(c.boost, .018); w.dop.set(dop, .018); const bool T = c.id == 't', G = c.id == 'g';
      // the T ships with less glass and insulation than the S; the GT3 with the least of all
      if (mine) { S(w.lp.f, G ? 5200 : T ? 3000 : 2300); S(w.lo.gain, G ? 2 : 4.5); S(w.pr.gain, G ? 4 : 1); S(w.g, G ? .62 : T ? .60 : .54); w.turbo.set(T ? 1.35 : 1.0, .018); }
      else { const double ear2 = inside ? .40 : 1, near = 1 / (1 + std::pow(r / 7.5, 1.35)); S(w.lp.f, (inside ? 1700 : 11000) / (1 + r / 160)); S(w.lo.gain, inside ? 3 : 0); S(w.pr.gain, G ? 2 : 0); S(w.g, 1.05 * near * ear2 * (c.id == u.focus ? 1 : .92)); w.turbo.set(.8, .018); }
      S(w.pn.pan, mine ? 0 : C((dx * ear.rx + dz * ear.rz) / r * .85, -.9, .9)); }
    for (int j = 0; j < 3; j++) if (!seen[j]) S(v[j].g, 0, .1); S(rev, inside ? .02 : .30);
    const Amb& amb = u.amb; const double sp = amb.speed; S(wind.g, C(sp * sp / 5200, 0, 1) * (inside ? .20 : .11)); S(wind.b.f, 300 + sp * 9); S(road.g, C(sp / 60, 0, 1) * (inside ? .34 : .10));
for (int i = 0; i < 4; i++) tyres.in[i] = {amb.w[i].slip, amb.w[i].drive, amb.w[i].skid, amb.w[i].load, amb.w[i].under}; tyres.speed = (float)sp; tyres.pitch = (float)amb.pace; tyres.inside = inside; tyres.near = 1; tyres.pan = 0; tyres.wide = inside ? .45f : .3f;
    if (!inside) for (int i = 0; i < u.n; i++) if (const Car& c = u.cars[i]; c.id == u.focus) { const double dx = c.x - ear.x, dy = c.y - ear.y, dz = c.z - ear.z, r = std::max(1.2, std::hypot(dx, dy, dz)); tyres.near = (float)C(1.67 / (1 + std::pow(r / 7.5, 1.35)), 0, 1.3); tyres.pan = (float)C((dx * ear.rx + dz * ear.rz) / r * .85, -.9, .9); tyres.wide = (float)C(1.7 / r, .02, .4); tyres.pitch *= (float)C(343 / (343 + ((c.vx - ear.vx) * dx + (c.vz - ear.vz) * dz) / r), .72, 1.4); }
  }
  void quantum() {
    for (unsigned t = tail.load(std::memory_order_relaxed), h = head.load(std::memory_order_acquire); t != h; tail.store(++t, std::memory_order_release)) apply(q[t % QN]);
    float L[Q] = {}, R[Q] = {}, send[Q] = {};
    for (auto& w : v) { w.process(); float x[Q]; std::copy(w.raw, w.raw + Q, x); w.lp.run(x, Q); w.lo.run(x, Q); w.pr.run(x, Q); for (int i = 0; i < Q; i++) { x[i] = (float)(x[i] * w.g.next()); send[i] += x[i]; } w.pn.add(x, L, R); }
    for (Loop* l : {&wind, &road}) { float x[Q]; for (float& s : x) s = l->src.next(); l->b.run(x, Q); for (int i = 0; i < Q; i++) { const float s = (float)(x[i] * l->g.next()); L[i] += s; R[i] += s; } }
    for (auto& s : shots) if (s.on) for (int i = 0; i < Q; i++) { const long long f = frame + i; if (f < s.start) continue; if (f >= s.end) { s.on = false; break; }
      float in = 0; if (f < s.stop) { const int n = (int)nb.size(), a = (int)s.pos, b = a + 1 < n ? a + 1 : a; in = a < n ? (float)(nb[a] + (s.pos - a) * ((double)nb[b] - nb[a])) : 0.f; s.pos += 1; }
      // clunk: 3 ms linear attack, then exponential to .0008.
      const double dt = f / sr - s.t; double g;
      if (s.ramp) g = dt < .003 ? s.amp * std::max(0.0, dt) / .003 : s.amp > 0 ? s.amp * std::pow(.0008 / s.amp, std::min(1.0, (dt - .003) / (s.len - .003))) : 0;
      else g = s.amp > 0 ? s.amp * std::pow(.001 / s.amp, std::min(1.0, std::max(0.0, dt) / s.len)) : 0;
      const float o = (float)(s.b.tick(in) * g); L[i] += o; R[i] += o; }
    tyres.run(L, R, send, Q); knocks.run(L, R, send, Q);
    for (float& s : send) s = (float)(s * rev.next()); conv.run(send, L, R);
    for (int i = 0; i < Q; i++) { const double g = master.next(); L[i] = (float)(L[i] * g); R[i] = (float)(R[i] * g); }
    comp.run(L, R); std::copy(L, L + Q, outL); std::copy(R, R + Q, outR); frame += Q;
  }
};
Synth::Synth(double sr, std::array<CarSpec, 3> cars, uint32_t seed) : m(std::make_unique<Impl>(sr, cars, seed)) {}
Synth::~Synth() = default;
double Synth::sampleRate() const { return m->sr; }
const float* Synth::voice(int car) const { return m->v[car].raw; }
void Synth::volume(double v) { Cmd c{}; c.type = Cmd::Volume; c.a = v; m->push(c); }
void Synth::clunk(bool up, bool inside) { Cmd c{}; c.type = Cmd::Clunk; c.up = up; c.inside = inside; m->push(c); }
void Synth::crash(int kind, double strength, double side, bool inside) { Cmd c{}; c.type = Cmd::Crash; c.kind = kind; c.a = strength; c.side = side; c.inside = inside; m->push(c); }
void Synth::rub(int kind, double level, double slip, double side, bool inside) { Cmd c{}; c.type = Cmd::Rub; c.kind = kind; c.a = level; c.b = slip; c.side = side; c.inside = inside; m->push(c); }
void Synth::quiet() { Cmd c{}; c.type = Cmd::Quiet; m->push(c); }
void Synth::update(const Car* cars, int n, char focus, bool inside, const Ear& ear, const Amb& amb) { Cmd c{}; c.type = Cmd::Update; c.n = std::min(n, 3); for (int i = 0; i < c.n; i++) c.cars[i] = cars[i]; c.focus = focus; c.inside = inside; c.ear = ear; c.amb = amb; m->push(c); }
void Synth::render(float* L, float* R, int n) {
  for (int done = 0; done < n;) { if (m->used == Q) { m->quantum(); m->used = 0; } const int k = std::min(Q - m->used, n - done); std::copy(m->outL + m->used, m->outL + m->used + k, L + done); std::copy(m->outR + m->used, m->outR + m->used + k, R + done); m->used += k; done += k; }
}
}
