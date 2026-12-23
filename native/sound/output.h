// Plays a Synth through AVAudioEngine on macOS and iOS. On iOS the session is Playback, so the Silent switch does not mute it, and
// it restarts after interruptions, route changes and coming back to the foreground. The engine converts from the synth's sample rate
// to the hardware's, so a new device needs no new Synth.
#pragma once
#include <memory>
namespace tp {
class Synth;
class Output {
public:
  explicit Output(Synth& synth); // synth must outlive this
  ~Output();
  bool start(); // false if the device would not start
  void stop();
  static double hardwareRate(); // the rate to make the Synth with
private:
  struct Impl; std::unique_ptr<Impl> m;
};
}
