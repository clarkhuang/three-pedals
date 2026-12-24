// 1.x's cabin.js and the cabin part of 1.x's post.js in one pass: the layers in linear light, then the 1.x grade, blended over the finished picture.
#include "globals.hlsli"
static const half3x3 ACESIn = { 0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777 };
static const half3x3 ACESOut = { 1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602 };
half3 ACESFitted(half3 c) { c = clamp(mul(ACESIn, c), 0, 100); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return saturate(mul(ACESOut, c)); }
#include "tpGrade.hlsli"
cbuffer CabCB : register(b3) { float4 win; /* x,y,w,h in cabin pixels */ float4 res; /* screen w,h, knob */ float4 paint; /* rgb, wheel angle */ float4 sunT; /* rgb, road scroll */ float4 lit; /* light, dapple, mirror on */ uint4 gauge; /* w, h, byte offset */ };
Texture2D<float4> tBase : register(t0); Texture2D<float4> tMask : register(t1); Texture2D<float4> tWheel : register(t2); Texture2D<float4> tMirror : register(t3); ByteAddressBuffer tDials : register(t4);
float3 lin(float3 c) { return select(c <= 0.04045, c / 12.92, pow(max((c + 0.055) / 1.055, 0), 2.4)); }
float hs(float2 p) { return frac(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453); }
float ns(float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(hs(i), hs(i + float2(1, 0)), f.x), lerp(hs(i + float2(0, 1)), hs(i + 1), f.x), f.y); }
float3 light(float3 c, float2 p) { float d = ns(float2(p.x * .0035 + p.y * .0012, p.y * .0042 + sunT.w * .55)) * .65 + ns(float2(p.x * .011, p.y * .010 + sunT.w * 1.3)) * .35; d = smoothstep(.38, .66, d); return c * lit.x * lerp(1, lerp(float3(.62, .66, .74), sunT.rgb * 1.75, d), lit.y); }
float4 texel(int2 q) { q = clamp(q, 0, int2(gauge.xy) - 1); uint c = tDials.Load(gauge.z + (q.y * gauge.x + q.x) * 4); return float4(c & 255, (c >> 8) & 255, (c >> 16) & 255, c >> 24) / 255.0; }
float4 main(float4 pos : SV_Position) : SV_Target {
	const float2 uv = pos.xy / res.xy, p = win.xy + uv * win.zw, v = p / float2(1920, 1080);
	// cabin, with the shifter knob pushed out of place, the paint tinted and the mirror
	float2 q = p - float2(1171, 668); float f = smoothstep(1, .30, length(q / float2(62, q.y < 0 ? 52 : 118)));
	float4 a = tBase.Sample(sampler_linear_clamp, (p - res.zw * f) / float2(1920, 1080)); float3 g = tMask.Sample(sampler_linear_clamp, v).rgb, r = lin(a.rgb);
	float l = dot(r, float3(.3, .6, .1)); r = lerp(r, paint.rgb * (l * 5.5 + .02) + l * .35, g.r); float3 o = light(r, p);
	float2 mu = float2(1 - (p.x - 1064) / 266, (p.y - 80) / 86); o = lerp(o, tMirror.SampleLevel(sampler_linear_clamp, mu, 0).rgb * lit.z * .62, g.g * .92);
	const float inside = all(v >= 0) && all(v <= 1); float4 k = float4(o * a.a, a.a) * inside;
	// instruments
	float2 c = (p - float2(632, 390)) / float2(336, 113);
	if (all(c >= 0) && all(c <= 1)) { float2 t = c * gauge.xy - .5; int2 i = floor(t); float2 w = t - i; float4 d = lerp(lerp(texel(i), texel(i + int2(1, 0)), w.x), lerp(texel(i + int2(0, 1)), texel(i + 1), w.x), w.y); float3 col = lin(d.rgb / max(d.a, 1e-4)); k = float4(col * 1.5 * d.a, d.a) + k * (1 - d.a); }
	// wheel
	float2 e = p - float2(780, 568); float sn, cs; sincos(paint.w, sn, cs); float2 wu = float2(cs * e.x + sn * e.y, -sn * e.x + cs * e.y) / 480 + .5; float4 h = tWheel.Sample(sampler_linear_clamp, wu) * all(abs(wu - .5) <= .5); k = float4(light(lin(h.rgb), p) * h.a, h.a) + k * (1 - h.a);
	// 1.x: mix(world * .93, k.rgb, k.a), then the sky's bloom over the dark trim (the .012), before the tone curve. The world here is
	// already toned, so this is a plain "over": exact where the cabin is solid or clear, close on the 1% of pixels in between.
	return float4(pow(max(tpGrade(k.rgb / max(k.a, 1e-4) + .012, uv, 1 / res.xy), 0), 1 / 2.2) * k.a, 1 - .968 * (1 - k.a));
}
