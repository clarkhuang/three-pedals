// The Mac app: one window with the engine's picture at the back and the SwiftUI screens over it.
#include <execinfo.h>
#include <map>
#include <signal.h>
#include "../src/robot.h"
#import <AppKit/AppKit.h>
extern "C" void* tp_screens(const char* root); extern "C" void tp_tick(double dt); extern "C" void tp_draw(const char* file, double w, double h);
struct App : wi::Application { Game play; std::string data; void Initialize() override { wi::Application::Initialize(); infoDisplay.active = false; setFrameRateLock(false); play.init(canvas); play.begin(data); ActivatePath(&play); } };
static App app; static Robot robot; static bool running = true, hidden = false;
@interface TPWindow : NSObject <NSWindowDelegate, NSApplicationDelegate> @end
@implementation TPWindow
- (void)windowWillClose:(NSNotification*)n { running = false; }
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication*)a { running = false; return NSTerminateCancel; }
- (void)windowDidResize:(NSNotification*)n { if (game) app.play.fit(app, true); else app.SetWindow((__bridge wi::platform::window_type)(NSWindow*)n.object); }
- (void)windowDidChangeOcclusionState:(NSNotification*)n { hidden = !(((NSWindow*)n.object).occlusionState & NSWindowOcclusionStateVisible); if (hidden && game && !robot.active()) tp_volume(0); }
@end
static void menu() {
	NSMenu *bar = [NSMenu new], *one = [NSMenu new], *win = [NSMenu new]; NSMenuItem *a = [NSMenuItem new], *w = [NSMenuItem new]; [bar addItem:a]; [bar addItem:w]; a.submenu = one; w.submenu = win; win.title = @"Window"; [one addItemWithTitle:@"About Three Pedals" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""]; [one addItem:NSMenuItem.separatorItem]; [one addItemWithTitle:@"Hide Three Pedals" action:@selector(hide:) keyEquivalent:@"h"]; [one addItem:NSMenuItem.separatorItem]; [one addItemWithTitle:@"Quit Three Pedals" action:@selector(terminate:) keyEquivalent:@"q"];
	[win addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"]; NSMenuItem* f = [win addItemWithTitle:@"Enter Full Screen" action:@selector(toggleFullScreen:) keyEquivalent:@"f"]; f.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagControl; NSApp.mainMenu = bar; NSApp.windowsMenu = win;
}
// scripted runs with --ui also carry the screens: `key code [seconds]` and `tap x y` (from the top left) arrive as real events, and each `shot` saves the screens beside the picture as name_ui.png
static void hands(NSWindow* w, NSView* ui) { if (robot.left > 0) return; while (robot.at < robot.steps.size()) { const auto& q = robot.steps[robot.at]; if (q[0] == "key") { const int c = atoi(q[1].c_str()); static const std::map<int, unichar> K = { { 123, NSLeftArrowFunctionKey }, { 124, NSRightArrowFunctionKey }, { 125, NSDownArrowFunctionKey }, { 126, NSUpArrowFunctionKey }, { 36, 13 }, { 53, 27 }, { 49, 32 } }; auto it = K.find(c); NSString* s = it == K.end() ? @"" : [NSString stringWithCharacters:&it->second length:1]; static int held = -1; const bool up = held == c; [NSApp sendEvent:[NSEvent keyEventWithType:up ? NSEventTypeKeyUp : NSEventTypeKeyDown location:NSZeroPoint modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber context:nil characters:s charactersIgnoringModifiers:s isARepeat:NO keyCode:c]]; if (!up) { held = c; robot.left = q.size() > 2 ? atof(q[2].c_str()) : .05; return; } held = -1; robot.at++; }
	else if (q[0] == "close") { robot.at++; [w performClose:nil]; return; } else if (q[0] == "tap") { const NSPoint a = NSMakePoint(atof(q[1].c_str()), ui.bounds.size.height - atof(q[2].c_str())); for (NSEventType k : { NSEventTypeLeftMouseDown, NSEventTypeLeftMouseUp }) [NSApp sendEvent:[NSEvent mouseEventWithType:k location:a modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:w.windowNumber context:nil eventNumber:0 clickCount:1 pressure:1]]; robot.at++; } else return; } }
static void trace(int s) { void* f[40]; backtrace_symbols_fd(f, backtrace(f, 40), 2); signal(s, SIG_DFL); raise(s); } // scripted runs only: macOS keeps no report of every crash
int main(int argc, char** argv) {
	@autoreleasepool {
		float w = 1440, h = 810; if (const char* s = getenv("TP_SIZE")) sscanf(s, "%fx%f", &w, &h); std::string data = NSBundle.mainBundle.resourcePath.UTF8String; bool time = false, screens = false; for (int i = 1; i < argc; i++) { std::string a = argv[i]; if (a == "--data") data = argv[++i]; else if (a == "--play") { robot.read(argv[++i]); signal(SIGSEGV, trace); signal(SIGBUS, trace); signal(SIGABRT, trace); signal(SIGTRAP, trace); } else if (a == "--out") robot.out = argv[++i]; else if (a == "--time") time = true; else if (a == "--ui") screens = true; }
		wi::backlog::SetLogFile([NSHomeDirectory() stringByAppendingPathComponent:@"Library/Logs/Three Pedals.log"].UTF8String); // never inside the app: that would break its signature
		app.allow_hdr = false; app.data = data; [NSApplication sharedApplication]; [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular]; menu();
		NSWindow* win = [[NSWindow alloc] initWithContentRect:NSMakeRect(60, 60, w, h) styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable | NSWindowStyleMaskFullSizeContentView backing:NSBackingStoreBuffered defer:NO]; win.title = @"Three Pedals"; win.releasedWhenClosed = NO; /* or closing it lets go of it twice and quitting crashes */ win.titlebarAppearsTransparent = YES; win.titleVisibility = NSWindowTitleHidden; win.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary; win.contentMinSize = NSMakeSize(900, 506); win.backgroundColor = NSColor.blackColor;
		NSView *back = [[NSView alloc] initWithFrame:win.contentView.bounds], *all = [[NSView alloc] initWithFrame:win.contentView.bounds]; back.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable; [all addSubview:back]; win.contentView = all; TPWindow* d = [TPWindow new]; win.delegate = d; NSApp.delegate = d; if (robot.active()) app.play.fixed = !time; else { [win center]; [win setFrameAutosaveName:@"game"]; }
		[win makeKeyAndOrderFront:nil]; [NSApp finishLaunching]; [NSApp activate]; app.play.automatic = !robot.active(); app.SetWindow((__bridge wi::platform::window_type)win); if (robot.active() && time) app.swapChain.desc.vsync = false; app.Run();
		while (!game) app.Run(); app.play.fit(app); NSView* ui = nil; if (!robot.active() || screens) { ui = (__bridge_transfer NSView*)tp_screens(data.c_str()); ui.frame = all.bounds; ui.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable; [all addSubview:ui]; [win makeFirstResponder:ui]; }
		bool was = false; while (running && !robot.done) @autoreleasepool { NSEvent* e; while ((e = [NSApp nextEventMatchingMask:NSEventMaskAny untilDate:hidden && !robot.active() ? [NSDate dateWithTimeIntervalSinceNow:.05] : [NSDate distantPast] inMode:NSDefaultRunLoopMode dequeue:YES])) [NSApp sendEvent:e]; if (was && !hidden) tp_volume(.8f); was = hidden; if (ui) { tp_tick(robot.active() ? 1 / 60. : -1); [ui layoutSubtreeIfNeeded]; } if (robot.active()) { if (ui) hands(win, ui); robot.before(app.play); } if (robot.active() || (!hidden && !app.play.covered())) { app.play.fit(app); app.Run(); } else [NSThread sleepForTimeInterval:.008]; if (robot.active()) { const size_t k = robot.at; robot.after(app.play); if (ui && robot.at > k && robot.steps[k][0] == "shot") tp_draw((robot.out + robot.steps[k][1] + "_ui.png").c_str(), ui.bounds.size.width, ui.bounds.size.height); } }
		wi::jobsystem::ShutDown();
	}
	return 0;
}
