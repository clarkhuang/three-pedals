// The film grade, in place of the engine's plain ACES curve: 1.x's (1.x's post.js) with a deeper toe, cool shadows and warm light, and grain.
inline half3 tpGrade(half3 c, float2 uv, float2 rcp) {
	c = ACESFitted(c * 1.42); half l = dot(c, half3(.2126, .7152, .0722)); c = lerp(l.xxx, c, 1.20); c = max(c - .006, 0) * 1.012; c = lerp(c * c * (3 - 2 * c), c, .45);
	c *= lerp(half3(.88, .98, 1.16), half3(1.03, 1.0, .945), smoothstep(.03, .85, l));
	float2 e = (uv - .5) * float2(rcp.y / rcp.x, 1); c *= 1 - .34 * smoothstep(.10, .95, dot(e, e));
	const float2 p = floor(uv / rcp / max(1, 1 / (rcp.y * 1440))); const half g = frac(52.9829189 * frac(dot(p + 5.588 * floor(GetWeather().tp[6].w * 24), float2(.06711056, .00583715)))) - .5; return max(c + g * .030 * (.25 + sqrt(saturate(l)) * (1 - l)), 0);
}
