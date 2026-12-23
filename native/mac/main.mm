#include "../src/proof.h"
#import <AppKit/AppKit.h>
static Proof app; static bool running = true;
@interface TPWindow : NSObject <NSWindowDelegate> @end
@implementation TPWindow
- (void)windowWillClose:(NSNotification*)n { running = false; }
- (void)windowDidResize:(NSNotification*)n { app.SetWindow((__bridge wi::platform::window_type)(NSWindow*)n.object); }
@end
int main(int argc, char** argv) {
	@autoreleasepool {
		app.allow_hdr = false; app.args(argc, argv); float w = 1600, h = 900; if (const char* s = getenv("TP_SIZE")) sscanf(s, "%fx%f", &w, &h);
		[NSApplication sharedApplication]; [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular]; NSWindow* win = [[NSWindow alloc] initWithContentRect:NSMakeRect(60, 60, w, h) styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
		win.title = @"Three Pedals"; TPWindow* d = [TPWindow new]; win.delegate = d; [win makeKeyAndOrderFront:nil]; [NSApp finishLaunching]; app.SetWindow((__bridge wi::platform::window_type)win);
		while (running && !app.path.done) @autoreleasepool { NSEvent* e; while ((e = [NSApp nextEventMatchingMask:NSEventMaskAny untilDate:[NSDate distantPast] inMode:NSDefaultRunLoopMode dequeue:YES])) [NSApp sendEvent:e]; app.Run(); if (app.GetActivePath()) app.path.after(); }
		wi::jobsystem::ShutDown();
	}
	return 0;
}
