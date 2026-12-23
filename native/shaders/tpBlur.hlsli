// Motion blur by the film camera's rule: every picture smears by part of its movement (stage.cpp), no more than .04 of the width. Included in motionblurCS.
// Half the taps follow this point's own movement and half the fastest thing near it. A tap counts if it is in front and its own smear reaches here, or if this point's smear reaches it, both measured along the line of taps (McGuire 2012, Guertin 2014).
	const float2 res = postprocess.resolution; const float most = .04 * res.x;
	#define SMEAR(v) ((v) * min(1, most / max(length(v), 1e-3))) // in pixels, the whole length
	const float2 near_v = SMEAR(neighborhoodmax[(pixel + (dither((float2)pixel) - .5) * 16) / MOTIONBLUR_TILESIZE] * motionblur_strength);
	const float4 center_color = input[pixel]; const float2 own_v = SMEAR(texture_velocity.SampleLevel(sampler_point_clamp, uv, 0).xy * motionblur_strength); const float own_l = length(own_v), near_l = length(near_v), zc = texture_lineardepth.SampleLevel(sampler_point_clamp, uv, 0) * GetCamera().z_far;
	const float j = frac(52.9829189 * frac(dot(float2(pixel), float2(.06711056, .00583715)) + (GetFrame().frame_count % 8) * .618)) - .5; const uint N = 12; float4 sum = 0;
	for (uint i = 0; i < N; i++)
	{
		const bool mine = (i & 1) && own_l > .5; const float2 dir = mine ? own_v : near_v; const float at = (i + .5 + j) / N - .5, off = abs(at) * (mine ? own_l : near_l); const float2 along = dir / max(length(dir), 1e-3), uv2 = GetCamera().clamp_uv_to_scissor(uv + dir * at * postprocess.resolution_rcp);
		const float zs = texture_lineardepth.SampleLevel(sampler_point_clamp, uv2, 0) * GetCamera().z_far, reach = .5 * abs(dot(SMEAR(texture_velocity.SampleLevel(sampler_point_clamp, uv2, 0).xy * motionblur_strength), along)), mineReach = .5 * abs(dot(own_v, along)); const float soft = max(.15, zc * .03), front = saturate(.5 + (zc - zs) / soft), back = 1 - front;
		sum += float4(min(input.SampleLevel(sampler_linear_clamp, uv2, 0).rgb, 18), 1) * saturate(front * saturate(reach - off + 1) + back * saturate(mineReach - off + 1));
	}
	sum /= N; color.rgb = sum.rgb + (1 - sum.w) * center_color.rgb;
