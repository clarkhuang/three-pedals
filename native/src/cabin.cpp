#include "cabin.h"
#include <CoreGraphics/CoreGraphics.h>
#include <CoreText/CoreText.h>
#include <algorithm>
#include <cmath>
using namespace wi::graphics;
namespace {
struct Constants { XMFLOAT4 win, res, paint, sunT, lit; XMUINT4 gauge; };
BlendState blend; RasterizerState raster; DepthStencilState depth;
int slot(char car) { return car == 't' ? 0 : car == 's' ? 1 : 2; }
// the little of the canvas API the gauges use, on CoreGraphics
struct Pen {
	CGContextRef g;
	void fill(uint32_t c) { CGContextSetRGBFillColor(g, (c >> 16) / 255.0, ((c >> 8) & 255) / 255.0, (c & 255) / 255.0, 1); }
	void stroke(uint32_t c, double w) { CGContextSetRGBStrokeColor(g, (c >> 16) / 255.0, ((c >> 8) & 255) / 255.0, (c & 255) / 255.0, 1); CGContextSetLineWidth(g, w); }
	void disc(double x, double y, double r) { CGContextFillEllipseInRect(g, CGRectMake(x - r, y - r, r * 2, r * 2)); }
	void line(double x, double y, double X, double Y) { CGContextBeginPath(g); CGContextMoveToPoint(g, x, y); CGContextAddLineToPoint(g, X, Y); CGContextStrokePath(g); }
	void arc(double x, double y, double r, double a, double b) { CGContextBeginPath(g); CGContextAddArc(g, x, y, r, a, b, 0); CGContextStrokePath(g); }
	void round(double x, double y, double w, double h, double r, bool filled) { r = std::min(r, std::min(w, h) / 2); CGPathRef p = CGPathCreateWithRoundedRect(CGRectMake(x, y, w, h), r, r, nullptr); CGContextAddPath(g, p); filled ? CGContextFillPath(g) : CGContextStrokePath(g); CGPathRelease(p); }
	// y is the middle of the letters, as textBaseline='middle'
	void text(const char* s, double x, double y, double size, bool bold, bool centre) {
		CTFontRef f = CTFontCreateWithName(bold ? CFSTR("Arial-BoldMT") : CFSTR("ArialMT"), size, nullptr); CFStringRef t = CFStringCreateWithCString(nullptr, s, kCFStringEncodingUTF8);
		const void* k[] = { kCTFontAttributeName, kCTForegroundColorFromContextAttributeName }; const void* val[] = { f, kCFBooleanTrue }; CFDictionaryRef d = CFDictionaryCreate(nullptr, k, val, 2, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks);
		CFAttributedStringRef a = CFAttributedStringCreate(nullptr, t, d); CTLineRef l = CTLineCreateWithAttributedString(a); if (centre) x -= CTLineGetTypographicBounds(l, nullptr, nullptr, nullptr) / 2;
		CGContextSetTextPosition(g, x, y + size * .31); CTLineDraw(l, g); CFRelease(l); CFRelease(a); CFRelease(d); CFRelease(t); CFRelease(f);
	}
};
}
bool Cabin::load(const std::string& data) {
	const std::string d = data + "/cabin/"; const char* id = "tsg"; bool ok = true; auto pic = [&](const std::string& f) { wi::Resource r = wi::resourcemanager::Load(d + f); ok &= r.IsValid() && r.GetTexture().IsValid(); return r; };
	for (int i = 0; i < 3; i++) { base[i] = pic(std::string("cabin_") + id[i] + ".png"); wheel[i] = pic(std::string("wheel_") + id[i] + ".png"); }
	mask = pic("cabin_mask.png"); FILE* f = fopen((d + "redline.txt").c_str(), "r"); ok &= f && fscanf(f, "%f %f %f", redline, redline + 1, redline + 2) == 3; if (f) fclose(f);
	wi::renderer::LoadShader(ShaderStage::VS, vs, "screenVS.cso"); ok &= wi::renderer::LoadShader(ShaderStage::PS, ps, "tpCabinPS.cso");
	auto& b = blend.render_target[0]; b.blend_enable = true; b.src_blend = Blend::ONE; b.dest_blend = Blend::INV_SRC_ALPHA; b.blend_op = BlendOp::ADD; b.src_blend_alpha = Blend::ONE; b.dest_blend_alpha = Blend::INV_SRC_ALPHA; b.blend_op_alpha = BlendOp::ADD; b.render_target_write_mask = ColorWrite::ENABLE_ALL; raster.cull_mode = CullMode::NONE;
	PipelineStateDesc p; p.vs = &vs; p.ps = &ps; p.bs = &blend; p.rs = &raster; p.dss = &depth; p.pt = PrimitiveTopology::TRIANGLELIST; ok &= GetDevice()->CreatePipelineState(&p, &pso); return ok;
}
Cabin::Frame Cabin::frame(float W, float H, int mode) {
	const float s = std::max(W / 1920, H / 1080) * (mode ? 1 : 1.42f), w = W / s, h = H / s, fx = mode ? 900 : 850, fy = mode ? 520 : 345;
	return { std::max(0.f, std::min(1920 - w, fx - w * (mode ? .5f : .46f))), std::max(0.f, std::min(1080 - h, fy - h * .5f)), w, h };
}
void Cabin::update(const CabinView& view, int m, float dt) {
	v = view; mode = m; static const float G[7][2] = { { 0, 0 }, { -15, -17 }, { -15, 15 }, { 0, -17 }, { 0, 15 }, { 15, -17 }, { 15, 15 } };
	const float* to = G[v.shifting ? 0 : v.gear < 0 ? 1 : std::min(v.gear, 6)]; const float k = 1 - powf(.68f, dt * 60); for (int i = 0; i < 2; i++) knob[i] += (to[i] - knob[i]) * k;
}
void Cabin::mirror(const XMFLOAT3& pos, const XMFLOAT3& dir) {
	wi::scene::Scene& S = wi::scene::GetScene(); wi::scene::CameraComponent* c = S.cameras.GetComponent(cam);
	if (!c) { cam = wi::ecs::CreateEntity(); c = &S.cameras.Create(cam); c->CreatePerspective(512, 128, .4f, 3000, XMConvertToRadians(15)); c->render_to_texture.resolution = XMUINT2(512, 128); c->render_to_texture.update_interval = 1e9f; mirrorTick = 0; }
	c->Eye = pos; XMStoreFloat3(&c->At, XMVector3Normalize(XMLoadFloat3(&dir))); c->Up = XMFLOAT3(0, 1, 0);
	if (mirrorTick++ % 3 == 0) c->render_to_texture.time_accumulator = 1e9f;
}
void Cabin::gauge(int W, int H) {
	dials.assign((size_t)W * H, 0); CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB); Pen P{ CGBitmapContextCreate(dials.data(), W, H, 8, W * 4, space, kCGImageAlphaPremultipliedLast) }; CGContextRef g = P.g;
	CGContextTranslateCTM(g, 0, H); CGContextScaleCTM(g, W / 830.0, -H / 280.0); CGContextSetTextMatrix(g, CGAffineTransformMakeScale(1, -1)); CGContextSetLineCap(g, kCGLineCapRound);
	const bool gt = v.car == 'g', five = v.car != 't'; const double rl = redline[slot(v.car)], top = gt ? 10000 : 8000; char s[32];
	P.fill(0x050506); P.round(0, 6, 830, 268, 60, true);
	auto dial = [&](double x, double y, double r, double mx, double val, double step, double div, double red) {
		const double a0 = 2.35, a1 = 6.95; auto an = [&](double q) { return a0 + (a1 - a0) * q / mx; };
		const CGFloat cols[] = { 26 / 255.0, 26 / 255.0, 28 / 255.0, 1, 10 / 255.0, 10 / 255.0, 11 / 255.0, 1 }; CGGradientRef gr = CGGradientCreateWithColorComponents(space, cols, nullptr, 2);
		CGContextSaveGState(g); CGContextAddEllipseInRect(g, CGRectMake(x - r, y - r, r * 2, r * 2)); CGContextClip(g); CGContextDrawRadialGradient(g, gr, CGPointMake(x, y), r * .2, CGPointMake(x, y), r, kCGGradientDrawsBeforeStartLocation | kCGGradientDrawsAfterEndLocation); CGContextRestoreGState(g); CGGradientRelease(gr);
		P.stroke(0x6a6b6d, r * .035); P.arc(x, y, r, 0, 7); if (red) { P.stroke(0xd3161c, r * .085); P.arc(x, y, r * .91, an(red), an(mx)); }
		const uint32_t col = 0xe9e9e6; P.fill(col);
		for (double q = 0; q <= mx + 1e-6; q += step / 2) { const double a = an(q), c = cos(a), n = sin(a); const bool big = std::abs(q / step - std::round(q / step)) < 1e-6; P.stroke(col, big ? r * .03 : r * .014); P.line(x + c * r * .94, y + n * r * .94, x + c * r * (big ? .82 : .87), y + n * r * (big ? .82 : .87)); if (big) { snprintf(s, sizeof s, "%d", (int)(q / div)); P.text(s, x + c * r * .67, y + n * r * .67, r * .19, true, true); } }
		const double a = an(std::min(mx, val)), c = cos(a), n = sin(a); P.stroke(gt ? 0xf2c500 : 0xf3f3f0, r * .045); P.line(x - c * r * .12, y - n * r * .12, x + c * r * .86, y + n * r * .86); P.fill(0x0c0c0d); P.disc(x, y, r * .10);
	};
	const double cx = 370, cy = 128, r = 122; if (five) { dial(cx - 208, cy + 12, 92, 220, v.mph, 40, 1, 0); dial(cx + 208, cy + 12, 92, 10, 3 + v.rpm / 1600, 2, 1, 0); }
	dial(cx, cy, r, top, v.rpm, 1000, 1000, rl);
	P.fill(0xffffff); snprintf(s, sizeof s, "%d", (int)v.mph); P.text(s, cx + 26, cy + 58, 46, true, true); P.fill(0xa9abad); P.text("mph", cx + 26, cy + 88, 15, true, true);
	P.fill(v.rpm > rl * .95 ? 0xff4a3a : gt ? 0xf2c500 : 0xffffff); snprintf(s, sizeof s, "%d", v.gear); P.text(v.shifting ? "·" : v.gear < 0 ? "R" : s, cx, cy - 34, 34, true, true);
	if (!five) {
		P.fill(0xcfd1d3); P.text("SPORT PLUS", 545, 236, 21, true, false); char boost[16], lat[16]; snprintf(boost, sizeof boost, "%.1f psi", v.boost * 17.4); snprintf(lat, sizeof lat, "%.2f g", std::abs(v.ay / 9.81));
		const char* rows[3][2] = { { "Boost", boost }, { "Lat", lat }, { "Exh", "Sport" } }; for (int i = 0; i < 3; i++) { P.fill(0x8d9093); P.text(rows[i][0], 545, 66 + i * 42, 20, false, false); P.fill(0xf0f0ee); P.text(rows[i][1], 612, 66 + i * 42, 20, false, false); }
		P.stroke(0xd9dadb, 3); P.round(120, 52, 64, 140, 26, false); P.fill(0xcfd1d3); P.text("33", 70, 84, 20, false, false); P.text("33", 212, 84, 20, false, false); P.text("36", 70, 160, 20, false, false); P.text("36", 212, 160, 20, false, false);
	}
	CGContextRelease(g); CGColorSpaceRelease(space);
}
void Cabin::draw(CommandList cmd, const wi::Canvas& canvas) {
	GraphicsDevice* device = GetDevice(); const float W = (float)canvas.GetPhysicalWidth(), H = (float)canvas.GetPhysicalHeight(); const int car = slot(v.car); const Frame f = frame(W, H, mode);
	const float shake = v.calm ? 0 : std::min(1.0, std::max(0.0, v.speed / 45)) * 1.3, sx = sin(v.time * 31) * shake - v.ay * .45, sy = cos(v.time * 37) * shake + v.ax * .35;
	// the instruments are drawn at the size they take on screen, every other frame
	const int w = (int)ceilf(336 * W / f.w), h = (int)ceilf(113 * H / f.h); if (drawTick++ % 2 == 0 || w != gw || h != gh) gauge(gw = w, gh = h); auto dialMem = device->AllocateGPU(dials.size() * 4, cmd); memcpy(dialMem.data, dials.data(), dials.size() * 4);
	const wi::scene::CameraComponent* m = wi::scene::GetScene().cameras.GetComponent(cam); const Texture* road = m && m->render_to_texture.rendertarget_render.IsValid() ? &m->render_to_texture.rendertarget_render : nullptr;
	Constants c; c.win = XMFLOAT4(f.x + sx, f.y + sy, f.w, f.h); c.res = XMFLOAT4(W, H, knob[0], knob[1]); c.paint = XMFLOAT4(v.paint[0], v.paint[1], v.paint[2], (float)std::max(-3.6, std::min(3.6, -v.steer * 11.5))); c.sunT = XMFLOAT4(v.sunT[0], v.sunT[1], v.sunT[2], float(v.s * .16)); c.lit = XMFLOAT4(v.light, v.dapple, road ? 1.f : 0.f, 0); c.gauge = XMUINT4(gw, gh, (uint32_t)dialMem.offset, 0);
	device->EventBegin("Cabin", cmd); Viewport vp; vp.width = W; vp.height = H; device->BindViewports(1, &vp, cmd); wi::graphics::Rect sc; sc.right = (int)W; sc.bottom = (int)H; device->BindScissorRects(1, &sc, cmd);
	device->BindPipelineState(&pso, cmd); device->BindDynamicConstantBuffer(c, 3, cmd);
	device->BindResource(&base[car].GetTexture(), 0, cmd); device->BindResource(&mask.GetTexture(), 1, cmd); device->BindResource(&wheel[car].GetTexture(), 2, cmd); device->BindResource(road ? road : wi::texturehelper::getBlack(), 3, cmd); device->BindResource(&dialMem.buffer, 4, cmd);
	device->Draw(3, 0, cmd); device->EventEnd(cmd);
}
