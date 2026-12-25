// A stand-in for the game: fakes a moving drive so the screens can be built and pictured alone. Not part of the real app.
#include "bridge.h"
#include <math.h>
#include <string.h>
#include <time.h>
static const float LEN[7] = {12769, 9977, 20740, 3597, 5861, 5258, 6435}, RED[3] = {7500, 7500, 9000};
static const float RATIO[3][6] = {{3.90f, 2.28f, 1.57f, 1.18f, .94f, .78f}, {3.90f, 2.28f, 1.57f, 1.18f, .94f, .78f}, {3.75f, 2.381f, 1.72f, 1.344f, 1.08f, .88f}}, FINAL[3] = {3.39f, 3.39f, 4.3f}, TYRE[3] = {.352f, .352f, .361f};
static const float SHOT[] = {40, 360, 690, 1000, 1250, 1500, 1770, 1960, 2120, 2230, 2390, 2620, 2820, 3100, 3310, 3450, 3640, 3730, 3990, 4320};
static TPSnapshot S = {.mode = TP_BOOT, .shot = -1, .camera = TP_CAM_CHASE, .road = TP_BIGSUR}; static TPInput I; static TPDrive D; static int frozen, order[3]; static float loadT, gap[3], shiftT; static double last;
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
static float C(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static void step(float dt);
void tp_mock_run(float dt) { step(dt); } // for the walk-through: do not wait for the clock
void tp_mock_freeze(const TPSnapshot *s) { S = *s; frozen = 1; } // for pictures: hold exactly this
static void begin(void) {
  S.card = 0; S.loading = 1; S.time = S.speed = 0; S.gear = 1; S.finished = 0; S.ncars = 1;
  if (S.mode == TP_FILM) { S.ncars = 3; S.shot = 0; S.film = 0; S.speed = 40; for (int i = 0; i < 3; i++) { S.cars[i].car = i; S.cars[i].s = 40 - 13 * i; } return; }
  S.mode = TP_DRIVE; S.car = D.car; S.easy = D.easy; S.camera = D.camera; S.full = D.start < 1000; S.flow = .5f; if (D.easy) S.speed = 15;
  S.cars[0] = (TPCar){D.car, D.start < 0 ? 100 : D.start, 0}; if (D.rivals) for (int c = 0; c < 3; c++) if (c != D.car) { S.cars[S.ncars] = (TPCar){c, 0, 0}; gap[S.ncars] = 11.f * S.ncars; S.ncars++; }
}
static void step(float dt) {
  if (S.mode == TP_BOOT) { S.loading += dt * .6f; if (S.loading >= 1) S.mode = TP_HOME; return; }
  if (S.card) { loadT += dt; S.loading = C(loadT / 2.2f, 0, 1); if (loadT > 2.6f) begin(); return; }
  if (S.paused || (S.mode != TP_DRIVE && S.mode != TP_FILM)) return;
  float L = LEN[S.road], bend = .5f + .5f * sinf(S.cars[0].s / 90), aim = 24 + 42 * bend * bend, g = I.throttle, b = I.brake; int film = S.mode == TP_FILM;
  if (S.easy || film) { S.push += C((I.throttle > .3f) - S.push, -2.8f * dt, 2.2f * dt); aim *= 1 + .15f * S.push; if (b < .05f) { g = C((aim - S.speed) * .2f + .3f, 0, 1); b = C((S.speed - aim) * .12f, 0, 1); } else g = 0; }
  if (S.finished) { g = 0; b = .5f; }
  float was = S.speed; S.speed = C(S.speed + (g * (9 - S.speed * .1f) - b * 11 - .2f) * dt, 0, 88); S.throttle = g; S.brake = b; S.steer = film || fabsf(I.steer) < .02f ? .3f * sinf(S.cars[0].s / 60) : I.steer;
  (void)was; if (S.easy && S.speed == 0 && b > .3f && S.gear > 0) { S.gear = -1; S.note = TP_NOTE_REVERSE; S.noteV = 1; S.noteN++; } if (S.easy && S.gear < 0 && b < .3f) S.gear = 1;
  int c = S.car, q = S.gear < 1 ? 0 : S.gear - 1; float rpm = S.speed / TYRE[c] * RATIO[c][q] * FINAL[c] * 9.549f; if (S.easy || film) { if (rpm > RED[c] * .96f && S.gear < 6) S.gear++, shiftT = .3f; else if (rpm < RED[c] * .45f && S.gear > 1) S.gear--, shiftT = .25f; }
  shiftT -= dt; S.shifting = shiftT > 0; S.limiter = rpm > RED[c]; S.rpm = C(rpm, 850, RED[c]); S.boost += (g * (c != TP_CAR_G) - S.boost) * C(dt * 3, 0, 1); S.flow = C(S.flow + dt * (.12f - .22f * (sinf(S.time * .4f) > .7f)), 0, 1); if (S.speed > 1 && !S.finished) S.time += dt;
  S.cars[0].s = fmodf(S.cars[0].s + S.speed * dt, L); S.place = 1; for (int i = 1; i < S.ncars; i++) { gap[i] += sinf(S.time * .3f + i * 2) * dt * 4; S.cars[i].gap = gap[i]; S.cars[i].s = fmodf(S.cars[0].s + gap[i] + L, L); if (gap[i] > 0) S.place++; }
  if (film) { S.film = S.cars[0].s / L; for (int i = 0; i < 20; i++) if (S.cars[0].s >= SHOT[i]) S.shot = i; S.inside = S.shot == 2 || S.shot == 5; S.dash = 0; S.car = S.shot == 5 ? TP_CAR_G : TP_CAR_T; } else S.inside = S.camera < 2;
  if (!film && S.time > 75 && !S.finished) { S.finished = 1; S.clean = .86f; S.simLap = S.road >= TP_LAGUNA ? 96.4f : 0; }
}
void tp_snapshot(TPSnapshot *o) { double t = now(); if (!frozen) step(C(last ? (float)(t - last) : 0, 0, .05f)); last = t; S.letting = S.mode == TP_DRIVE && fabsf(I.steer) > .6f ? S.brake > .3f ? 1 : 2 : 0; S.saving = S.easy && S.letting > 0; if (S.saving) S.letting = 0; S.helpOff = S.mode == TP_DRIVE && !S.easy && !D.stability; *o = S; } // hard steering stands in for a slide
void tp_input(const TPInput *i) { I = *i; }
static void go(int mode, int road) { S.failed = S.paused = 0; S.finished = 0; S.mode = mode; S.card = 1; S.loading = loadT = 0; S.road = road; S.inside = S.dash = 0; S.shot = -1; }
void tp_home(int32_t car) { S.mode = TP_HOME; S.car = car; S.card = S.paused = S.failed = S.finished = S.inside = 0; S.shot = -1; }
void tp_drive(const TPDrive *d) { D = *d; go(TP_LOAD, d->road); }
void tp_film(const int32_t o[3]) { memcpy(order, o, sizeof order); go(TP_FILM, TP_RING); S.easy = 0; }
void tp_podium(const int32_t o[3]) { memcpy(order, o, sizeof order); S.mode = TP_PODIUM; S.card = S.paused = S.inside = 0; S.car = o[0]; S.shot = -1; }
void tp_skip(void) { tp_podium(order); }
void tp_pause(int32_t on) { S.paused = on; }
void tp_reset(void) { S.speed = 0; S.gear = 1; }
void tp_shift(int32_t d) { if (S.gear < 0 ? d > 0 : d < 0 && S.gear == 1) { if (S.speed > 2.2f) S.note = TP_NOTE_STOP; else { S.gear = S.gear < 0 ? 1 : -1; S.note = S.gear < 0 ? TP_NOTE_REVERSE : 0; S.noteV = 0; } S.noteN++; } else if (S.gear > 0) S.gear = (int)C(S.gear + d, 1, 6); shiftT = .3f; }
void tp_easy(int32_t on) { S.easy = on; }
void tp_assist(int32_t a, int32_t b, int32_t c) { D.stability = a; D.liftBrake = b; D.drift = c; }
void tp_camera(int32_t c) { S.camera = c; }
void tp_paint(int32_t c, int32_t p, int32_t s, int32_t build) { (void)c; (void)p; (void)s; }
void tp_volume(float v) { (void)v; }
void tp_quality(int32_t q) { (void)q; }
void tp_calm(int32_t on) { (void)on; }
void tp_clear(float x, float y, float w, float h) { (void)x; (void)y; (void)w; (void)h; }
