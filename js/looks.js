// What differs from road to road. No three.js here: the physics and the tools in tools/sim read it too.
// circuit: a closed lap, driven on the racing line. real: walls, run-off and tarmac tone come from the map and the aerial photo.
// bank: [per unit of curvature, most]. home: where the menu's car drives. grass, oc: ground colours. grip: what tyres keep off the tarmac when the ground there is paved.
export const LOOK = {
  pike: { bank: [3.2, .07], home: [5150, .5], grass: [.105, .150, .034], blade: [.120, .168, .040], oc: [1.25, 1.12, .62] },
  drag: { bank: [3.2, .07], home: [2450, .7], grass: [.070, .098, .028], blade: [.085, .118, .032], oc: [1.05, 1.05, .8] },
  ring: { circuit: 1, bank: [1.6, .045], home: [11300, .7], grass: [.085, .125, .032], blade: [.098, .142, .036], oc: [1.30, 1.15, .72], title: 'NORDSCHLEIFE' },
  laguna: { circuit: 1, real: 1, bank: [2.2, .055], home: [2330, .7], grass: [.200, .148, .070], blade: [.300, .225, .105], oc: [.74, .62, .49], leaf: [.56, .42, .52], title: 'LAGUNA SECA', kerb: [[.60, .59, .56], [.46, .022, .018]], strip: [.020, .200, .190], tone: [.052, .118], tyre: [[.62, .62, .60], [.030, .030, .032]], grip: .5 },
  sebring: { circuit: 1, real: 1, bank: [.5, .012], home: [4900, .7], grass: [.125, .140, .052], blade: [.215, .225, .085], oc: [.500, .478, .430], leaf: [.82, .80, .80], title: 'SEBRING', kerb: [[.60, .61, .60], [.115, .275, .420]], tone: [.060, .290], tyre: [[.60, .62, .62], [.070, .200, .360]], grip: .86, slabs: 1, bumps: .010 },
};
export const look = n => LOOK[n] ?? {};
