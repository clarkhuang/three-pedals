#ifndef TP_AIR
#define TP_AIR
// Haze, sky photo and film grade carried over from 1.x (1.x's post.js, js/world.js).
// The weather's horizon is the haze colour, its zenith the light coming off the ground, fog.start how much the sun lights the haze.
inline half3 tpHazeColor(float3 D) { float s = max(dot(D, GetSunDirection()), 0.0); return GetHorizonColor() + GetSunColor() * GetWeather().fog.start * (0.030 * pow(s, 4.0) + 0.10 * pow(s, 24.0)); }
inline half4 tpHaze(float dist, float3 O, float3 D) { float k = GetWeather().fog.density, h = exp(-max(0.0, D.y * dist + 40.0) * 0.0025); return half4(tpHazeColor(D), min(1.0 - exp(-dist * k * lerp(0.6, 1.25, h) - pow(dist * k * 0.55, 2.0)), 0.97)); }
inline float3 tpSky(float3 sky, float3 V, bool disc) {
	if (V.y < 0) return lerp(GetHorizonColor(), GetZenithColor(), saturate(-V.y * 5.0));
	sky = lerp(sky, tpHazeColor(V), exp(-V.y * 13.0) * 0.80); float s = max(dot(V, GetSunDirection()), 0.0);
	return sky + GetSunColor() * ((disc ? smoothstep(0.99992, 0.99997, s) * 30.0 + pow(s, 900.0) * 0.6 : 0.0) + GetWeather().fog.start * 0.006 * pow(s, 6.0));
}
#endif
