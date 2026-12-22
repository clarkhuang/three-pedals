// What differs from road to road. No three.js here: the physics and the tools in tools/sim read it too.
// circuit: a closed lap, driven on the racing line. real: walls, run-off and tarmac tone come from the map and the aerial photo.
// photo: how much of the photo's colour the verge takes. canopy: height in metres of distant woods, drawn as raised ground. fill: how far from the road the ground is shaped to meet it. wall: from the edge of the road to the rail. tuft: how many blades beside the road, and how tall.
// bank: [per unit of curvature, most]. home: where the menu's car drives. grass, oc: ground colours. grip: what tyres keep off the tarmac when the ground there is paved.
export const LOOK = {
  bigsur: { bank: [3.2, .07], home: [6640, .5], grass: [.128, .118, .058], blade: [.215, .190, .095], oc: [.92, .92, .78], photo: .75, canopy: 1.2, fill: 17, wall: 2.2, tar: [.098, .094, .088], tuft: [70, .32] },
  drag: { bank: [3.2, .07], home: [2450, .7], grass: [.070, .098, .028], blade: [.085, .118, .032], oc: [1.05, 1.05, .8], tuft: [22, .26] },
  ring: { circuit: 1, bank: [1.6, .045], home: [11300, .7], grass: [.085, .125, .032], blade: [.098, .142, .036], oc: [1.30, 1.15, .72], photo: .35, title: 'NORDSCHLEIFE' },
  laguna: { circuit: 1, real: 1, bank: [2.2, .055], home: [2330, .7], grass: [.200, .148, .070], blade: [.300, .225, .105], oc: [.74, .62, .49], leaf: [.56, .42, .52], title: 'LAGUNA SECA', kerb: [[.60, .59, .56], [.46, .022, .018]], strip: [.020, .200, .190], tone: [.052, .118], tyre: [[.62, .62, .60], [.030, .030, .032]], grip: .5 },
  sebring: { circuit: 1, real: 1, bank: [.5, .012], home: [4900, .7], grass: [.125, .140, .052], blade: [.215, .225, .085], oc: [.500, .478, .430], leaf: [.82, .80, .80], title: 'SEBRING', kerb: [[.60, .61, .60], [.115, .275, .420]], tone: [.060, .290], tyre: [[.60, .62, .62], [.070, .200, .360]], grip: .86, slabs: 1, bumps: .010 },
  vir: { circuit: 1, real: 1, bank: [1.6, .045], home: [3700, .7], grass: [.085, .125, .032], blade: [.120, .172, .042], oc: [.400, .480, .235], leaf: [.70, .78, .56], title: 'VIRGINIA INTERNATIONAL RACEWAY', kerb: [[.60, .60, .58], [.040, .110, .330]], tone: [.055, .125], tyre: [[.62, .62, .60], [.030, .070, .240]], grip: .5 },
  roadamerica: { circuit: 1, real: 1, bank: [1.6, .045], home: [1000, .7], grass: [.080, .125, .030], blade: [.115, .172, .040], oc: [.500, .560, .340], leaf: [.64, .74, .52], title: 'ROAD AMERICA', kerb: [[.60, .60, .58], [.46, .022, .018]], tone: [.055, .125], tyre: [[.62, .62, .60], [.36, .025, .020]], grip: .5 },
};
export const look = n => LOOK[n] ?? {};
