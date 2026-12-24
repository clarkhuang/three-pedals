// Between the sun and the ground: leaves that let flecks of light through onto a forest road, and clouds that drift their shadows over open country. Called from the engine's light_directional (native/engine.patch).
// weather tp[7]: how strong the flecks are, how much a cloud takes away, how far the clouds have drifted in metres
#ifndef TP_SUN
#define TP_SUN
inline float tpH(float2 p) { float3 q = frac(p.xyx * float3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return frac((q.x + q.y) * q.z); }
inline float tpN(float2 p) { const float2 i = floor(p); float2 f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(tpH(i), tpH(i + float2(1, 0)), f.x), lerp(tpH(i + float2(0, 1)), tpH(i + 1), f.x), f.y); }
inline float2 tpFall(float3 P, float3 L) { return P.xz - L.xz / max(L.y, .15) * P.y; } // where the ray to the sun leaves the ground
inline half tpFleck(float3 P, float3 L) { const float k = GetWeather().tp[7].x; if (k <= 0) return 0; const float2 q = tpFall(P, L); return k * smoothstep(.56, .80, tpN(q * .23) * .50 + tpN(q * .71 + 7) * .32 + tpN(q * 1.9 + 3) * .18); }
inline half tpCloud(float3 P, float3 L) { const float2 k = GetWeather().tp[7].yz; if (k.x <= 0) return 1; const float2 q = tpFall(P, L) + float2(k.y, k.y * .35); return 1 - k.x * smoothstep(.47, .62, tpN(q * .0019) * .62 + tpN(q * .0061 + 5) * .27 + tpN(q * .021) * .11); }
#endif
