// The iPhone and iPad host: one full-screen view with the engine's Metal layer in it, a display link that draws, and the SwiftUI screens (native/app) on top.
// PROOF=1 puts the test app (src/proof.*) here in place of the game. Launch options: --stats, and those of native/mac/game.mm or main.mm.
#ifdef TP_PROOF
#include "../src/proof.h"
#else
#include "../src/robot.h"
#include "../src/sfx.h"
extern "C" void* tp_screens(const char* root); extern "C" void tp_tick(double dt); // a retained UIViewController; and its clock, once before each picture
#endif
#import <UIKit/UIKit.h>
#import <Metal/Metal.h>
#include <os/proc.h>
#include <mach/mach.h>
#include <atomic>
#include <malloc/malloc.h>

#if TARGET_OS_SIMULATOR // two names the simulator's Metal does not have, so that the app links. It has no Metal 4 either, so the engine stops the app as it starts
extern "C" { extern NSString* const MTLIOErrorDomain; extern NSString* const MTLTensorDomain; NSString* const MTLIOErrorDomain = nil; NSString* const MTLTensorDomain = nil; }
#endif
extern std::atomic<bool> tp_asleep; // the engine: nothing goes to the graphics chip while this is set
static bool stats = !TARGET_OS_MACCATALYST; // always on a real iPhone, while 2.0 is only tested by the owner
#ifdef TP_PROOF
static Proof app;
static void begin(int c, char** v, const std::string& data) { // no shot ever ends here, so the picture stays up. Any launch options replace these
	static const char* usual[] = { "", "--level", "1", "--settle", "2000000000", "--set", "res=.6", "--shot", "none.png", "1500,0|3.4,1.5,-6.2|0,.6,0|38" };
	app.path.data = data; if (c > 1) app.args(c, v); else app.args(sizeof(usual) / sizeof(*usual), (char**)usual);
}
static void frame() { app.Run(); if (app.GetActivePath()) app.path.after(); }
static wi::RenderPath3D& path() { return app.path; }
static UIViewController* screens() { return nil; }
static void sleepy(bool) {}
static double nap() { return 0; }
static void sized() { app.SetWindow(app.window); }
#else
struct App : wi::Application { Game play; std::string data; void Initialize() override { wi::Application::Initialize(); infoDisplay.active = false; setFrameRateLock(false); play.init(canvas); play.begin(data); ActivatePath(&play); } };
static App app; static Robot robot;
static void begin(int c, char** v, const std::string& data) { app.data = data; robot.naps = true; for (int i = 1; i < c; i++) { std::string a = v[i]; if (a == "--play") robot.read(v[++i]); else if (a == "--out") robot.out = v[++i]; } app.play.fixed = robot.active(); app.play.automatic = !robot.active(); }
static bool screensUp = false;
static void frame() { if (!robot.active()) { if (screensUp) tp_tick(-1); if (!app.play.covered()) { if (game) app.play.fit(app); app.Run(); } return; } if (game) { robot.before(app.play); if (app.play.automatic) app.play.fit(app); } app.Run(); if (game) robot.after(app.play); }
static wi::RenderPath3D& path() { return app.play; }
static UIViewController* screens() { if (!game || robot.active()) return nil; screensUp = true; return (__bridge_transfer UIViewController*)tp_screens(app.data.c_str()); }
static void sized() { if (game) app.play.fit(app, true); else app.SetWindow(app.window); } // they ask the game at once, so it has to exist
static void sleepy(bool on) { if (game) sfx::mute(on); }
static double nap() { if (!robot.active() || robot.left > 0 || robot.at >= robot.steps.size() || robot.steps[robot.at][0] != "nap") return 0; return atof(robot.steps[robot.at++][1].c_str()); } // test: `nap seconds` leaves the app and comes back
#endif

// --stats: what a real iPhone has to answer, in log.txt and the console every 5 seconds
static void tell(double now) {
	static double last = now, prev = now, worst = 0; static int n = 0; worst = std::max(worst, now - prev); prev = now; n++; if (now - last < 5) return; task_vm_info_data_t t; mach_msg_type_number_t k = TASK_VM_INFO_COUNT; task_info(mach_task_self(), TASK_VM_INFO, (task_info_t)&t, &k); malloc_statistics_t m; malloc_zone_statistics(nullptr, &m);
	wilog("STATS %.1f frames a second, slowest %.1f ms, app memory %llu MB, at most %lld MB, left before iOS stops it %zu MB, Metal %lu MB, C++ and Swift %zu MB in use of %zu, heat %ld, drawn at %ux%u", n / (now - last), worst * 1000, t.phys_footprint >> 20, t.ledger_phys_footprint_peak >> 20, os_proc_available_memory() >> 20, (unsigned long)(MTLCreateSystemDefaultDevice().currentAllocatedSize >> 20), m.size_in_use >> 20, m.size_allocated >> 20, (long)NSProcessInfo.processInfo.thermalState, path().GetInternalResolution().x, path().GetInternalResolution().y); last = now; n = 0; worst = 0;
}

@interface TPView : UIView @end
@implementation TPView { CGSize had; }
- (void)layoutSubviews { // also every turn of the phone: the engine sizes its layer only once
	[super layoutSubviews]; if (!self.window || CGSizeEqualToSize(had, self.bounds.size)) return; had = self.bounds.size; if (!app.window) app.SetWindow((__bridge wi::platform::window_type)self.window); else sized();
	[CATransaction begin]; [CATransaction setDisableActions:YES]; for (CALayer* l in self.layer.sublayers) if ([l isKindOfClass:CAMetalLayer.class]) { l.frame = self.bounds; l.zPosition = -1; } [CATransaction commit];
}
@end

@interface TPController : UIViewController @end
@implementation TPController { CADisplayLink* link; UIViewController* ui; }
- (void)loadView { self.view = [TPView new]; self.view.backgroundColor = UIColor.blackColor; self.view.multipleTouchEnabled = YES; }
- (void)viewDidLoad {
	[super viewDidLoad]; link = [CADisplayLink displayLinkWithTarget:self selector:@selector(tick)]; link.preferredFrameRateRange = CAFrameRateRangeMake(30, 60, 60); [link addToRunLoop:NSRunLoop.mainRunLoop forMode:NSRunLoopCommonModes];
}
- (void)tick { @autoreleasepool { if (!app.window) return; frame(); if (const double s = nap()) { wilog("NAP %.0f s", s); [self awake:NO]; dispatch_after(dispatch_time(DISPATCH_TIME_NOW, int64_t(s * 1e9)), dispatch_get_main_queue(), ^{ wilog("BACK"); [self awake:YES]; }); } if (stats) tell(link.timestamp); if (!ui && (ui = screens())) [self lay]; } }
- (void)lay { [self addChildViewController:ui]; ui.view.frame = self.view.bounds; ui.view.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight; [self.view addSubview:ui.view]; [ui didMoveToParentViewController:self]; [self setNeedsStatusBarAppearanceUpdate]; }
- (void)awake:(BOOL)on { tp_asleep = !on; link.paused = !on; app.is_window_active = on; sleepy(!on); } // iOS stops an app that draws in the background
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return UIInterfaceOrientationMaskAllButUpsideDown; }
- (BOOL)prefersStatusBarHidden { return YES; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
- (UIRectEdge)preferredScreenEdgesDeferringSystemGestures { return UIRectEdgeAll; } // the pedals sit at the bottom edge
@end

@interface TPScene : UIResponder <UIWindowSceneDelegate> @property (nonatomic, strong) UIWindow* window; @end
@implementation TPScene
- (void)scene:(UIScene*)scene willConnectToSession:(UISceneSession*)session options:(UISceneConnectionOptions*)o { self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene*)scene]; 
#if TARGET_OS_MACCATALYST // TP_SIZE=1278x590: a phone's shape, in points
	float w = 0, h = 0; if (const char* t = getenv("TP_SIZE")) if (sscanf(t, "%fx%f", &w, &h) == 2) { ((UIWindowScene*)scene).sizeRestrictions.minimumSize = CGSizeMake(w, h); ((UIWindowScene*)scene).sizeRestrictions.maximumSize = CGSizeMake(w, h); }
#endif
	self.window.rootViewController = [TPController new]; [self.window makeKeyAndVisible]; UIApplication.sharedApplication.idleTimerDisabled = YES; }
- (void)sceneDidEnterBackground:(UIScene*)s { [(TPController*)self.window.rootViewController awake:NO]; }
- (void)sceneWillEnterForeground:(UIScene*)s { [(TPController*)self.window.rootViewController awake:YES]; }
@end

@interface TPDelegate : UIResponder <UIApplicationDelegate> @end
@implementation TPDelegate
- (void)applicationWillTerminate:(UIApplication*)a { [NSUserDefaults.standardUserDefaults synchronize]; tp_asleep = true; usleep(60000); _exit(0); } // swiped away: iOS would go on to take the app apart while a road may still be loading
- (void)applicationDidReceiveMemoryWarning:(UIApplication*)a { wilog("iOS warns about memory: %zu MB left", os_proc_available_memory() >> 20); }
- (UISceneConfiguration*)application:(UIApplication*)a configurationForConnectingSceneSession:(UISceneSession*)s options:(UISceneConnectionOptions*)o { UISceneConfiguration* c = [[UISceneConfiguration alloc] initWithName:nil sessionRole:s.role]; c.delegateClass = TPScene.class; return c; }
@end

int main(int c, char** v) {
	@autoreleasepool {
		NSFileManager* fm = NSFileManager.defaultManager;
#if TARGET_OS_MACCATALYST
		NSString* logs = [NSSearchPathForDirectoriesInDomains(NSCachesDirectory, NSUserDomainMask, YES).firstObject stringByAppendingPathComponent:@"ThreePedals"];
#else
		NSString* logs = NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, YES).firstObject; // Files app, On My iPhone, Three Pedals. The run before this one is kept, since iOS leaves no report when it closes an app for memory
		[fm removeItemAtPath:[logs stringByAppendingPathComponent:@"log-before.txt"] error:nil]; [fm moveItemAtPath:[logs stringByAppendingPathComponent:@"log.txt"] toPath:[logs stringByAppendingPathComponent:@"log-before.txt"] error:nil];
#endif
		[fm createDirectoryAtPath:logs withIntermediateDirectories:YES attributes:nil error:nil]; wi::backlog::SetLogFile(std::string(logs.UTF8String) + "/log.txt"); // the engine's usual place is inside the app, which can't be written
		app.allow_hdr = false; for (int i = 1; i < c; i++) if (!strcmp(v[i], "--stats")) stats = true; begin(c, v, std::string(NSBundle.mainBundle.resourcePath.UTF8String) + "/data"); return UIApplicationMain(c, v, nil, NSStringFromClass(TPDelegate.class));
	}
}
