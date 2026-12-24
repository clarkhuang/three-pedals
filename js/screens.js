// Small tables the screens show that belong to no other file. native/tools/ui-data.mjs packs them.
// the cameras to drive with, in the order of TP_CAM_* in native/app/bridge.h
export const DRIVE_CAMS = [['driver', 'Driver'], ['cabin', 'Cabin'], ['chase', 'Chase'], ['low', 'Low chase'], ['hood', 'Hood'], ['wheel', 'Wheel'], ['side', 'Side by side'], ['drone', 'Drone'], ['orbit', '360'], ['track', 'Roadside']];
// the choices on the start screen, in order. "ring:13820" starts that many metres along the road
export const STARTS = [['bigsur', 'Big Sur', 'Highway 1, California'], ['laguna', 'Laguna Seca', 'California'], ['ring', 'Nürburgring', 'Nordschleife, Germany'], ['ring:13820', 'Karussell', 'Last third of the Ring'], ['drag', 'Tail of the Dragon', 'Tennessee'], ['roadamerica', 'Road America', 'Wisconsin'], ['vir', 'VIR', 'Virginia'], ['sebring', 'Sebring', 'Florida']];
// Porsche's own pictures of the three builds: assets/photos/<car><view>.webp
export const VIEWS = ['Front three-quarter', 'Side', 'Rear three-quarter', 'From above', 'Front', 'Rear', 'Front wheel', 'Cockpit', 'Front seats', 'Rear seats'];
export const LINKS = { t: 'https://porsche-code.com/PVF34RL1', s: 'https://configurator.porsche.com/en-US/mode/model/9921A2?options=2T.Q1J.4D3.3FE.8IU.FZ1.2UH.0I2.KA6.7Y8.QK3.9VL.AX.3UG.G0W.6RD.00480.', g: 'https://porsche-code.com/PVKA5UT6' };
export const PAINT = { t: 'your build, Vanadium Grey Metallic', s: 'Jet Black Metallic', g: 'your build, Vanadium Grey Metallic' };
