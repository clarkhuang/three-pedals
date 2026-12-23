#include "pack.h"
using namespace wi::ecs; using namespace wi::scene;
static Entity material(Scene& S, Pack& P, const Json& m) {
	Entity e = S.Entity_CreateMaterial("m"); MaterialComponent& M = *S.materials.GetComponent(e); const Json& c = m["c"]; auto tex = [&](MaterialComponent::TEXTURESLOT s, const std::string& f) { M.textures[s].name = P.dir + f; };
	M.baseColor = c.size() ? XMFLOAT4(c[0].f(), c[1].f(), c[2].f(), 1) : XMFLOAT4(1, 1, 1, 1); M.roughness = m["r"].f(.8f); M.metalness = m["m"].f(); M.reflectance = m["f0"].f(.04f); M.emissiveColor = XMFLOAT4(1, 1, 1, 0);
	if (m.has("cc")) { M.shaderType = MaterialComponent::SHADERTYPE_PBR_CLEARCOAT; M.clearcoat = m["cc"].f(); M.clearcoatRoughness = m["cr"].f(.05f); }
	if (m.has("a")) { M.userBlendMode = wi::enums::BLENDMODE_ALPHA; M.baseColor.w = m["a"].f(1); M.SetCastShadow(false); }
	if (m.has("at")) M.alphaRef = 1 - m["at"].f(.5f); if (m.has("d2")) M.SetDoubleSided(true); if (m.has("vc") || m["kind"].i() == 2 || m["kind"].i() == 8) M.SetUseVertexColors(true);
	if (m.has("e")) { const Json& q = m["e"]; M.emissiveColor = XMFLOAT4(q[0].f(), q[1].f(), q[2].f(), q[3].f()); } if (m["unlit"].i()) M.shaderType = MaterialComponent::SHADERTYPE_UNLIT;
	if (m.has("tx")) tex(MaterialComponent::BASECOLORMAP, m["tx"].s); if (m.has("nx")) tex(MaterialComponent::NORMALMAP, m["nx"].s); if (m.has("ex")) tex(MaterialComponent::EMISSIVEMAP, m["ex"].s); if (m.has("sx")) tex(MaterialComponent::SURFACEMAP, m["sx"].s);
	if (int k = m["kind"].i()) if (k != 7) { // the engine's cartoon shader is ours: see native/engine.patch and native/shaders/tpSurface.hlsli
		static const char* ROADS[] = { "bigsur", "drag", "ring", "laguna", "sebring", "vir", "roadamerica" }; int r = 0; while (r < 6 && P.j["id"].s != ROADS[r]) r++; const float hw = P.j["width"].f(13.4f) / 2; M.shaderType = MaterialComponent::SHADERTYPE_CARTOON; M.userdata.x = k | r << 8; memcpy(&M.userdata.y, &hw, 4); const std::string t = P.dir + "../../tex/", as = t + (r > 1 ? "asphalt_track" : "asphalt_road"); auto put = [&](MaterialComponent::TEXTURESLOT s, const std::string& f) { M.textures[s].name = f; };
		if (k == 2) { put(MaterialComponent::SHEENCOLORMAP, as + "_d.jpg"); put(MaterialComponent::SHEENROUGHNESSMAP, as + "_n.jpg"); if (r == 2) put(MaterialComponent::CLEARCOATMAP, t + "paint.png"); }
		if (k == 1 || k == 3) { put(MaterialComponent::SHEENCOLORMAP, t + "grass_d.jpg"); put(MaterialComponent::SHEENROUGHNESSMAP, t + "grass_n.jpg"); put(MaterialComponent::CLEARCOATMAP, t + "gravel_d.jpg"); put(MaterialComponent::CLEARCOATNORMALMAP, t + "gravel_n.jpg"); put(MaterialComponent::TRANSMISSIONMAP, t + "forest_d.jpg"); put(MaterialComponent::ANISOTROPYMAP, t + "rock_d.jpg"); put(MaterialComponent::DISPLACEMENTMAP, t + "crowns.png"); put(MaterialComponent::OCCLUSIONMAP, t + "forest_n.jpg"); }
		if (k == 1 || k == 3 || k == 9) put(MaterialComponent::CLEARCOATROUGHNESSMAP, P.dir + "mask.png"); M.SetTextureStreamingDisabled(true); }
	if (m.has("a") || m.has("at")) M.SetTextureStreamingDisabled(true); M.CreateRenderData(); if (m.has("tag")) P.tags[m["tag"].s].push_back(e); return e;
}
bool Pack::open(Scene& S, const std::string& d, const std::string& name) {
	dir = d; wi::vector<uint8_t> t; if (!wi::helper::FileRead(dir + name + ".json", t) || !wi::helper::FileRead(dir + name + ".bin", bin)) return false; j = Json::parse(std::string(t.begin(), t.end()));
	root = CreateEntity(); S.transforms.Create(root); S.names.Create(root) = name; for (const Json& m : j["mats"].a) mats.push_back(material(S, *this, m)); return true;
}
Entity Pack::merged(Scene& S, const std::string& start, const XMFLOAT3& tint) {
	Entity me = S.Entity_CreateMesh(start); MeshComponent& M = *S.meshes.GetComponent(me);
	for (const Json& m : j["meshes"].a) { if (m["name"].s.rfind(start, 0)) continue; size_t n = m["nv"].i(), ni = m["ni"].i(); uint32_t b = (uint32_t)M.vertex_positions.size(); const XMFLOAT3 *p = at<XMFLOAT3>(m["p"]), *q = at<XMFLOAT3>(m["n"]); const XMFLOAT2* u = at<XMFLOAT2>(m["uv"]); const uint32_t* ix = at<uint32_t>(m["i"]); const float* w = m.has("w") ? at<float>(m["w"]) : nullptr;
		M.vertex_positions.insert(M.vertex_positions.end(), p, p + n); M.vertex_normals.insert(M.vertex_normals.end(), q, q + n); M.vertex_uvset_0.insert(M.vertex_uvset_0.end(), u, u + n); if (w) for (size_t i = 0; i < n; i++) M.vertex_windweights.push_back(uint8_t(255 * std::min(1.f, w[i] * w[i])));
		MeshComponent::MeshSubset sub; sub.materialID = mats[m["mat"].i()]; sub.indexOffset = (uint32_t)M.indices.size(); sub.indexCount = (uint32_t)ni; M.subsets.push_back(sub); for (size_t i = 0; i < ni; i++) M.indices.push_back(b + ix[i]);
		if (j["mats"][m["mat"].i()].has("at")) { MaterialComponent& L = *S.materials.GetComponent(sub.materialID); L.baseColor = XMFLOAT4(tint.x, tint.y, tint.z, 1); L.subsurfaceScattering = XMFLOAT4(.55f, .75f, .18f, .35f); L.SetDirty(); } }
	M.CreateRenderData(); return me;
}
bool Pack::load(Scene& S, const std::string& d, const std::string& name, bool moving) {
	if (!open(S, d, name)) return false;
	for (const Json& n : j["nodes"].a) { Entity e = CreateEntity(); TransformComponent& T = S.transforms.Create(e); S.names.Create(e) = n["name"].s; const Json &p = n["pos"], &q = n["quat"]; T.translation_local = XMFLOAT3(p[0].f(), p[1].f(), p[2].f()); T.rotation_local = XMFLOAT4(q[0].f(), q[1].f(), q[2].f(), q[3].f()); T.SetDirty(); T.UpdateTransform(); int up = n["parent"].i(-1); S.Component_Attach(e, up < 0 ? root : nodes[up], true); nodes.push_back(e); }
	for (const Json& m : j["meshes"].a) {
		Entity me = S.Entity_CreateMesh(m["name"].s); MeshComponent& M = *S.meshes.GetComponent(me); size_t n = m["nv"].i(), ni = m["ni"].i(); const Json& mt = j["mats"][m["mat"].i()]; const XMFLOAT3 *p = at<XMFLOAT3>(m["p"]), *q = at<XMFLOAT3>(m["n"]); const uint32_t* ix = at<uint32_t>(m["i"]);
		M.vertex_positions.assign(p, p + n); M.vertex_normals.assign(q, q + n); M.indices.assign(ix, ix + ni); if (m.has("uv")) { auto u = at<XMFLOAT2>(m["uv"]); M.vertex_uvset_0.assign(u, u + n); } if (m.has("uv2")) { auto u = at<XMFLOAT2>(m["uv2"]); M.vertex_uvset_1.assign(u, u + n); } if (m.has("c")) { auto u = at<uint32_t>(m["c"]); M.vertex_colors.assign(u, u + n); }
		MeshComponent::MeshSubset sub; sub.materialID = mats[m["mat"].i()]; sub.indexCount = (uint32_t)ni; M.subsets.push_back(sub); if (mt.has("d2")) M.SetDoubleSided(true); if (!moving) M.SetQuantizedPositionsDisabled(true); M.CreateRenderData();
		auto put = [&](const float* f) { Entity e = S.Entity_CreateObject(m["name"].s); ObjectComponent& O = *S.objects.GetComponent(e); O.meshID = me; O.SetCastShadow(!mt.has("a") && mt["kind"].i() != 2 && mt["kind"].i() != 3 && mt["kind"].i() != 9); TransformComponent& T = *S.transforms.GetComponent(e); if (f) { T.translation_local = XMFLOAT3(f[0], f[1], f[2]); T.rotation_local = XMFLOAT4(f[3], f[4], f[5], f[6]); T.scale_local = XMFLOAT3(f[7], f[8], f[9]); T.SetDirty(); T.UpdateTransform(); } if (mt["tag"].s.rfind("blur", 0) == 0) O.SetRenderable(false); int nd = m["node"].i(-1); if (moving) S.Component_Attach(e, nd < 0 ? root : nodes[nd], true); objects.push_back(e); };
		if (m.has("inst")) { const float* f = at<float>(m["inst"][0]); for (int i = 0; i < m["inst"][1].i(); i++) put(f + i * 10); } else put(nullptr);
	}
	return true;
}
