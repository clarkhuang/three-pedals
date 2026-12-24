// The touch screens on an iPhone simulator, with the stand-in game behind them: the engine needs Metal 4, which no simulator has. build-ui.sh --phone
#import <UIKit/UIKit.h>
#import <QuartzCore/QuartzCore.h>
#include "../bridge.h"
extern void* tp_screens(const char*); extern void tp_tick(double);
@interface C : UIViewController @end
@implementation C { CADisplayLink* l; }
- (void)viewDidLoad { [super viewDidLoad]; self.view.backgroundColor = [UIColor colorWithRed:.25 green:.35 blue:.3 alpha:1]; UIViewController* u = (__bridge_transfer UIViewController*)tp_screens([NSBundle.mainBundle.resourcePath stringByAppendingString:@"/data"].UTF8String); [self addChildViewController:u]; u.view.frame = self.view.bounds; u.view.autoresizingMask = 18; [self.view addSubview:u.view]; [u didMoveToParentViewController:self]; l = [CADisplayLink displayLinkWithTarget:self selector:@selector(t)]; [l addToRunLoop:NSRunLoop.mainRunLoop forMode:NSRunLoopCommonModes]; }
- (void)t { tp_tick(-1); }
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { return UIInterfaceOrientationMaskAllButUpsideDown; }
@end
@interface Sc : UIResponder <UIWindowSceneDelegate> @property (nonatomic, strong) UIWindow* window; @end
@implementation Sc - (void)scene:(UIScene*)s willConnectToSession:(UISceneSession*)a options:(UISceneConnectionOptions*)o { self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene*)s]; self.window.rootViewController = [C new]; [self.window makeKeyAndVisible]; } @end
@interface D : UIResponder <UIApplicationDelegate> @end
@implementation D - (UISceneConfiguration*)application:(UIApplication*)a configurationForConnectingSceneSession:(UISceneSession*)s options:(UISceneConnectionOptions*)o { UISceneConfiguration* c = [[UISceneConfiguration alloc] initWithName:nil sessionRole:s.role]; c.delegateClass = Sc.class; return c; } @end
int main(int c, char** v) { @autoreleasepool { return UIApplicationMain(c, v, nil, @"D"); } }
