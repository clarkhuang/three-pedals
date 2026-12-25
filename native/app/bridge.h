// The only contact between the screens (Swift, native/app) and the game (C++, native/src, core, sound).
// All calls come from the main thread. The screens call tp_input, then tp_snapshot, once per displayed frame; every other command is sent when something is pressed.
// Commands return at once: a road that has to load reports through mode, card and loading. A newer command wins over one still loading.
// The game sends numbers; every word on the screen, key names and hints included, is written in Swift. Units: metres, seconds, radians unless it says so.
#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif

enum { TP_CAR_T, TP_CAR_S, TP_CAR_G };                                                                   // js/specs.js ORDER
enum { TP_BIGSUR, TP_DRAG, TP_RING, TP_LAGUNA, TP_SEBRING, TP_VIR, TP_ROADAMERICA };                     // the order of `roads` in ui.json
enum { TP_BLACK, TP_VANADIUM, TP_SILVER, TP_ICE, TP_GUARDS, TP_GENTIAN, TP_CARTAGENA, TP_PROVENCE, TP_LUGANO }; // js/carbody.js PAINTS
enum { TP_CAM_DRIVER, TP_CAM_CABIN, TP_CAM_CHASE, TP_CAM_LOW, TP_CAM_HOOD, TP_CAM_WHEEL, TP_CAM_SIDE, TP_CAM_DRONE, TP_CAM_ORBIT, TP_CAM_TRACK, TP_CAM_FILM }; // 1.x's cameras.js DRIVE_CAMS; FILM cuts between them by itself
enum { TP_BOOT, TP_HOME, TP_LOAD, TP_DRIVE, TP_FILM, TP_PODIUM };                                        // mode. LOAD: a drive was asked for and its road is not ready
enum { TP_NOTE_NONE, TP_NOTE_REVERSE, TP_NOTE_STUCK, TP_NOTE_PUT_BACK,                                    // went into reverse, noteV: 0 the player's gear lever, 1 Easy with Brake held, 2 Easy getting itself out; on the gas and not moving; Easy put the car back on the road
       TP_NOTE_PASS, TP_NOTE_PASSED, TP_NOTE_BENDS, TP_NOTE_SLIDE, TP_NOTE_TOW, TP_NOTE_HIT,
       TP_NOTE_STOP, TP_NOTE_ASK, TP_NOTE_WRONG };                                                        // Manual: too fast for that gear, reverse or out of it; standing on the brake, so perhaps looking for reverse; driving the wrong way
                 // Easy: you passed noteV (a car); noteV passed you; noteV clean bends in a row; held a slide noteV tenths of a second; in a slipstream; a hard knock, noteV 0 a car, 1 a barrier

typedef struct {
  int32_t road, car;
  float   start;                 // metres along the road; below 0: the usual start. Above 1000 the car is already rolling, and the run is not a full lap
  int32_t easy;                  // the car works the pedals and gears, the player steers
  int32_t rivals;                // the other two cars drive too
  int32_t stability, liftBrake;  // Manual only: stability control (0 off, 1 on, 2 Sport: lets the car slide some way before it steps in); brake when the gas is let go
  int32_t drift;                 // Easy only: Power Drift, the tail steps out on the gas and the car holds it
  int32_t camera;                // the view to begin with
} TPDrive;

typedef struct {
  float steer;                   // -1 full right .. 1 full left (+x is the car's left). Already smoothed, as 1.x's input.js read() returns it
  float throttle, brake;         // 0..1, smoothed. In Easy they override the car's own pedals, and Brake held on once stopped backs the car up. In reverse gear the gas backs up and the brake brakes
  float clutch, handbrake;       // 0..1. Always 0 today: the game has no key or button for them
} TPInput;

typedef struct {
  int32_t car;                   // TP_CAR_*
  float   s;                     // metres along the road, for the map
  float   gap;                   // metres ahead of the player, minus: behind. 0 for the player
} TPCar;

typedef struct {
  // what is on the screen
  int32_t mode, paused, road;
  int32_t car;                   // the car the camera follows
  int32_t camera;                // TP_CAM_*, while driving
  int32_t inside;                // the camera sits in the cabin: the screen names the car
  int32_t dash;                  // the cabin draws its own working gauges, so the rev counter on the screen goes away
  int32_t card;                  // cover the picture with the road's title card (loading, and the opening of the film)
  float   loading;               // 0..1 for that card, and for TP_BOOT
  int32_t failed;                // the road asked for did not load
  // the car the camera follows
  float   speed, rpm;            // m/s, 1/min
  int32_t gear;                  // 1..6, -1 reverse
  int32_t shifting, limiter;     // clutch is down between gears; ignition is cutting at the red line
  float   boost;                 // 0..1 of full boost, turbo cars
  float   throttle, brake, steer; // what the car is really given, by Easy or by the player
  // the run
  float   time;                  // seconds since the car first moved
  int32_t ncars; TPCar cars[3];  // cars[0] is the player, or in the film the car the camera follows
  int32_t place;                 // 1..ncars
  int32_t easy;                  // Easy is on, and with it the painted line on the road
  float   flow, push;            // Easy: how clean the line is, 0..1; how far the gas is pushing past the usual pace, 0..1
  int32_t letting;               // which end of the car is letting go: 1 the front (understeer), 2 the rear (oversteer), 0 neither
  float   saving;                // 1 while stability or traction control is at work, and for a moment after
  int32_t helpOff;               // Manual with stability control off
  // the end of a run: finished goes to 1 and stays until the next start. The car brakes to a stop by itself
  int32_t finished, full;        // full: from the usual start, so the time counts as a best
  float   clean;                 // Easy: share of the time on a clean line, 0..1
  float   simLap;                // this car's simulated lap here (1.x's main.js: prof.time * 1.024), 0 where the game does not quote one
  // things to say
  int32_t note, noteN, noteV;    // TP_NOTE_*; noteN goes up by one each time; noteV is what the note is about
  int32_t bumpN; float bump;     // knocks against cars and barriers: how many so far, and how hard the last one was, 0..1
  float rumble;                  // the car is on a kerb, grass or dirt: how much of that comes through the wheels, 0..1
  int32_t shot;                  // film: index into film.shots in ui.json, which holds the caption. -1: none
  float   film;                  // film: 0..1 of the whole
} TPSnapshot;

void tp_snapshot(TPSnapshot *out);
void tp_input(const TPInput *in);

// where to go. order: the three cars from first to last by the value model, which the player can change
void tp_home(int32_t car);                                      // the start screen: this car driving behind the panels. Sent again there when another car is picked: swap it in place
void tp_drive(const TPDrive *d);                                // also Restart, and Go again
void tp_film(const int32_t order[3]);                           // one lap of the Nürburgring, then the podium
void tp_podium(const int32_t order[3]);
void tp_skip(void);                                             // film: on to the podium

// while driving or watching
void tp_pause(int32_t on);                                      // also sent at the start screen and podium while a full page covers them: nothing needs drawing
void tp_reset(void);                                            // back on the road, standing still
void tp_shift(int32_t dir);                                     // 1 up, -1 down, and down from first once stopped is reverse. Pressed in Easy, the screens send tp_easy(0) right after it
void tp_easy(int32_t on);
void tp_assist(int32_t stability, int32_t liftBrake, int32_t drift);
void tp_camera(int32_t cam);

// how things look and sound
void tp_paint(int32_t car, int32_t paint, int32_t satin, int32_t build); // sent for all three at the start, then on every change. build: 0 the owner's car, 1 the fully optioned one
void tp_volume(float v);                                        // 0..1
void tp_quality(int32_t q);                                     // 0 automatic, 1 smoother, 2 sharper
void tp_calm(int32_t on);                                       // Reduce Motion is on: no camera shake, orbiting or motion blur
void tp_clear(float x, float y, float w, float h);              // start screen and podium: the part of the view free of panels, 0..1 from the top left. Keep the car in it

#ifdef __cplusplus
}
#endif
