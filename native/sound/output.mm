#import <AVFoundation/AVFoundation.h>
#include <TargetConditionals.h>
#if TARGET_OS_IPHONE
#import <UIKit/UIKit.h>
#endif
#include "output.h"
#include "synth.h"
// built with -fobjc-arc, like the rest of native/
namespace tp {
struct Output::Impl {
  Synth* synth; AVAudioEngine* engine; AVAudioSourceNode* node; NSMutableArray* watch; bool wanted = false;
  bool run() {
    if (!wanted) return false; NSError* err = nil;
#if TARGET_OS_IPHONE
    [[AVAudioSession sharedInstance] setActive:YES error:&err]; if (err) NSLog(@"sound: session %@", err);
#endif
    if (!engine.isRunning && ![engine startAndReturnError:&err]) { NSLog(@"sound: engine %@", err); return false; }
    return true;
  }
  void on(NSNotificationName name, id object, void (^block)(NSNotification*)) { [watch addObject:[NSNotificationCenter.defaultCenter addObserverForName:name object:object queue:NSOperationQueue.mainQueue usingBlock:block]]; }
};
Output::Output(Synth& synth) : m(std::make_unique<Impl>()) {
  Impl* p = m.get(); p->synth = &synth; p->engine = [AVAudioEngine new]; p->watch = [NSMutableArray new];
  AVAudioFormat* fmt = [[AVAudioFormat alloc] initStandardFormatWithSampleRate:synth.sampleRate() channels:2];
  Synth* s = &synth;
  p->node = [[AVAudioSourceNode alloc] initWithFormat:fmt renderBlock:^OSStatus(BOOL* silence, const AudioTimeStamp* at, AVAudioFrameCount n, AudioBufferList* out) {
    s->render((float*)out->mBuffers[0].mData, (float*)out->mBuffers[1].mData, (int)n); return noErr; }];
  [p->engine attachNode:p->node]; [p->engine connect:p->node to:p->engine.mainMixerNode format:fmt];
  // the engine stops itself when the device or its format changes
  p->on(AVAudioEngineConfigurationChangeNotification, p->engine, ^(NSNotification*) { p->run(); });
#if TARGET_OS_IPHONE
  p->on(AVAudioSessionInterruptionNotification, nil, ^(NSNotification* n) { if ([n.userInfo[AVAudioSessionInterruptionTypeKey] unsignedIntegerValue] == AVAudioSessionInterruptionTypeEnded) p->run(); });
  p->on(AVAudioSessionRouteChangeNotification, nil, ^(NSNotification*) { p->run(); });
  p->on(UIApplicationDidBecomeActiveNotification, nil, ^(NSNotification*) { p->run(); }); // an interruption does not always say it ended
#endif
}
Output::~Output() { stop(); for (id o in m->watch) [NSNotificationCenter.defaultCenter removeObserver:o]; }
bool Output::start() {
#if TARGET_OS_IPHONE
  NSError* err = nil; AVAudioSession* a = [AVAudioSession sharedInstance];
  [a setCategory:AVAudioSessionCategoryPlayback error:&err]; if (err) NSLog(@"sound: category %@", err);
  [a setPreferredIOBufferDuration:.005 error:nil]; // the web app asks for 'interactive' latency
#endif
  m->wanted = true; return m->run();
}
void Output::stop() { m->wanted = false; [m->engine stop]; }
double Output::hardwareRate() {
#if TARGET_OS_IPHONE
  const double r = [AVAudioSession sharedInstance].sampleRate;
#else
  const double r = [[AVAudioEngine new].outputNode outputFormatForBus:0].sampleRate;
#endif
  return r > 0 ? r : 48000;
}
}
