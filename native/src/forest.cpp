#include "forest.h"
#include <algorithm>
using namespace wi::ecs; using namespace wi::scene;
static constexpr float CELL = 32; static uint64_t key(int a, int b) { return (uint64_t)(uint32_t)a << 32 | (uint32_t)b; } static int cell(float v) { return (int)floorf(v / CELL); }
static const char* NAMES[] = { "oak", "maple", "pine", "fir", "shrub" };
// each kind's colour against the painted leaves, and how much a road's own look bends it
static XMFLOAT3 tint(const std::string& k, const Json& leaf) { XMFLOAT3 t = k == "pine" ? XMFLOAT3(1.15f, 1.1f, .9f) : k == "shrub" ? XMFLOAT3(.85f, .85f, .75f) : XMFLOAT3(1, 1, 1); if (leaf.size()) { const float k2 = 1.9f; /* 1.x darkened its leaves for a flatter light */ t.x *= leaf[0].f(1) * k2; t.y *= leaf[1].f(1) * k2; t.z *= leaf[2].f(1) * k2; } const float up = 1.3f; /* what shade() takes away again */ return XMFLOAT3(t.x * up, t.y * up, t.z * up); }
// no two trees the same green. The far trees work out the same in impostor_prepareCS.hlsl
static XMFLOAT4 shade(const XMFLOAT3& p) { uint32_t x, z; memcpy(&x, &p.x, 4); memcpy(&z, &p.z, 4); uint32_t h = x * 73856093u ^ z * 19349663u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; const float a = (h & 255) / 255.f, b = (h >> 8 & 255) / 255.f, l = .68f + .32f * a; if ((h >> 16 & 255) / 255.f > .94f) return XMFLOAT4(l, .84f * l, .42f * l, 1); return XMFLOAT4((1 - .20f * b) * l, (.93f + .07f * b) * l, (.62f + .24f * b) * l, 1); }
void Forest::load(Scene& S, const std::string& data, const Pack& road, float reach, float sw, int pool) {
	swap = sw; const Json& T = road.j["trees"]; if (!pack.open(S, data + "/trees/", "trees")) return;
	const float* L = road.at<float>(road.j["line"][0]); int n = road.j["line"][1].i(); std::unordered_map<uint64_t, char> near; int r = (int)ceilf(reach / 64); for (int i = 0; i < n; i += 4) { int a = (int)floorf(L[i * 8] / 64), b = (int)floorf(L[i * 8 + 2] / 64); for (int x = -r; x <= r; x++) for (int z = -r; z <= r; z++) if (x * x + z * z <= r * r) near[key(a + x, b + z)] = 1; }
	for (const char* k : NAMES) {
		if (!T.has(k)) continue; const float* f = road.at<float>(T[k][0]); int m = T[k][1].i(), first = (int)kinds.size(); std::vector<ImpostorComponent::StaticImpostor> flat[3]; const XMFLOAT3 c = tint(k, road.j["look"]["leaf"]);
		for (int v = 0; v < 3; v++) { Kind K; K.mesh = pack.merged(S, std::string(k) + char('0' + v), c); kinds.push_back(K); }
		for (int i = 0; i < m; i++, f += 6) { if (!near.count(key((int)floorf(f[0] / 64), (int)floorf(f[2] / 64)))) continue; int v = std::min(2, (int)(fmodf(f[5] * 37.7f, 1) * 3)); Tree t{ XMFLOAT3(f[0], f[1], f[2]), f[3], f[4], first + v }; grid[key(cell(f[0]), cell(f[2]))].push_back((int)trees.size()); trees.push_back(t); ImpostorComponent::StaticImpostor q; q.Create(t.p, fmodf(t.yaw, XM_2PI), t.h); flat[v].push_back(q); }
		for (int v = 0; v < 3; v++) {
			Kind& K = kinds[first + v]; ImpostorComponent& I = S.impostors.Create(K.mesh); I.swapInDistance = swap; if (!flat[v].empty()) { wi::graphics::GPUBufferDesc d; d.size = flat[v].size() * sizeof(flat[v][0]); d.bind_flags = wi::graphics::BindFlag::SHADER_RESOURCE; d.misc_flags = wi::graphics::ResourceMiscFlag::BUFFER_RAW; wi::graphics::GetDevice()->CreateBuffer(&d, flat[v].data(), &I.static_impostors); I.static_impostor_count = (uint32_t)flat[v].size(); }
			for (int i = 0; i < pool; i++) { Entity e = S.Entity_CreateObject("tree"); ObjectComponent& O = *S.objects.GetComponent(e); O.meshID = K.mesh; O.SetRenderable(false); O.fadeDistance = swap; K.pool.push_back(e); }
		}
	}
	wilog("forest: %d trees", (int)trees.size());
}
void Forest::update(Scene& S, const XMFLOAT3& eye) {
	if (near != had) { had = near; last.x = 1e9f; for (Kind& K : kinds) { S.impostors.GetComponent(K.mesh)->swapInDistance = swap * near; for (Entity e : K.pool) S.objects.GetComponent(e)->fadeDistance = swap * near; } }
	const float dx = eye.x - last.x, dz = eye.z - last.z; if (dx * dx + dz * dz < 64) return; last = eye; const float R = swap * near + 24; const int r = (int)ceilf(R / CELL), cx = cell(eye.x), cz = cell(eye.z); std::vector<std::pair<float, int>> L;
	for (int a = -r; a <= r; a++) for (int b = -r; b <= r; b++) { auto g = grid.find(key(cx + a, cz + b)); if (g != grid.end()) for (int i : g->second) { float x = trees[i].p.x - eye.x, z = trees[i].p.z - eye.z, d = x * x + z * z; if (d < R * R) L.push_back({ d, i }); } }
	std::sort(L.begin(), L.end()); std::vector<size_t> used(kinds.size(), 0); count = 0;
	for (auto& [d, i] : L) { const Tree& t = trees[i]; Kind& K = kinds[t.kind]; size_t& u = used[t.kind]; if (u >= K.pool.size()) continue; Entity e = K.pool[u++]; S.objects.GetComponent(e)->SetRenderable(true); TransformComponent& T = *S.transforms.GetComponent(e); T.translation_local = t.p; XMStoreFloat4(&T.rotation_local, XMQuaternionRotationRollPitchYaw(0, t.yaw, 0)); T.scale_local = XMFLOAT3(t.h, t.h, t.h); T.SetDirty(); S.objects.GetComponent(e)->color = shade(t.p); count++; }
	for (size_t k = 0; k < kinds.size(); k++) for (size_t u = used[k]; u < kinds[k].pool.size(); u++) S.objects.GetComponent(kinds[k].pool[u])->SetRenderable(false);
}
void Turf::load(Scene& S, const Pack& road, const std::string& tex) {
	static const char* ROADS[] = { "bigsur", "drag", "ring", "laguna", "sebring", "vir", "roadamerica" }; const Json &j = road.j, &q = j["turf"], &at = q["at"]; if (!at.size()) return; int r = 0; while (r < 6 && j["id"].s != ROADS[r]) r++; const bool wild = q["wild"].i(); size_t o = 0;
	for (const Json& m : j["meshes"].a) {
		const Entity ob = road.objects[o]; o += m.has("inst") ? m["inst"][1].i() : 1; if (!m.has("turf")) continue; const Entity me = S.objects.GetComponent(ob)->meshID, e = S.Entity_CreateHair("turf"); wi::HairParticleSystem& H = *S.hairs.GetComponent(e); const float* L = road.at<float>(m["turf"]); const size_t n = m["nv"].i();
		H.meshID = me; H.vertex_lengths.assign(L, L + n); H.length = wild ? .55f : .5f; H.width = wild ? 1 : 1.9f; H.segmentCount = 1; H.billboardCount = 2; H.randomness = .5f; H.stiffness = 1.1f; H.drag = .35f; H.gravityPower = .05f; H.uniformity = 1.7f; H.strandCount = 0; H.randomSeed = (uint32_t)o; H._flags &= ~wi::HairParticleSystem::CAMERA_BEND_ENABLED;
		auto rect = [&](float u, float w, float size) { wi::HairParticleSystem::AtlasRect a; a.texMulAdd = XMFLOAT4(w, 1, u, 0); a.size = size; H.atlas_rects.push_back(a); }; if (wild) { rect(0, 1, 1); rect(1, -1, .85f); rect(.25f, .5f, 1.1f); rect(.05f, .4f, .7f); } else for (int i = 0; i < 4; i++) rect(i * .25f, .25f, 1);
		MaterialComponent& M = *S.materials.GetComponent(e); M.roughness = 1; M.reflectance = .01f; M.alphaRef = .62f; M.SetDoubleSided(true); M.SetCastShadow(false); M.textures[MaterialComponent::BASECOLORMAP].name = tex + (wild ? "turf_wild.png" : "turf_lawn.png"); M.textures[MaterialComponent::SHEENCOLORMAP].name = road.dir + "photo.png"; M.SetTextureStreamingDisabled(true); M.subsurfaceScattering = XMFLOAT4(.7f, .8f, .25f, .3f);
		const float px = at[2].f(), f[3] = { at[0].f(), at[1].f(), px }; M.userdata.x = 12 | r << 8 | (uint32_t)at[3].i() << 16 | (uint32_t)at[4].i() << 24; memcpy(&M.userdata.y, f, 12); M.CreateRenderData(); wi::primitive::AABB B; const XMFLOAT3* p = road.at<XMFLOAT3>(m["p"]); XMFLOAT3 a(1e9f, 1e9f, 1e9f), b(-1e9f, -1e9f, -1e9f); for (size_t i = 0; i < n; i++) { a = wi::math::Min(a, p[i]); b = wi::math::Max(b, p[i]); } patches.push_back({ e, wi::primitive::AABB(a, b), false, wild ? 1.f : 2.6f });
	}
	wilog("turf: %d stretches", (int)patches.size());
}
void Turf::update(Scene& S, const XMFLOAT3& eye, uint32_t k, float far) {
	many = k; reach = far; // every frame: the engine rebuilds a stretch in the background and then puts back the numbers it started with
	for (Patch& p : patches) { const XMFLOAT3 a = p.box.getMin(), b = p.box.getMax(); const float x = std::max({ a.x - eye.x, eye.x - b.x, 0.f }), z = std::max({ a.z - eye.z, eye.z - b.z, 0.f }), d = sqrtf(x * x + z * z); const bool on = d < far + (p.on ? 70 : 40); p.on = on; wi::HairParticleSystem& H = *S.hairs.GetComponent(p.e); H.viewDistance = far; if (!H.background_generation.IsValid()) H.strandCount = on ? uint32_t(many * p.more) : 0; }
}
