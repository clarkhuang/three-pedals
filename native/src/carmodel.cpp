#include "carmodel.h"
using namespace wi::ecs; using namespace wi::scene;
static const char* PAINTS[] = { "black", "vanadium", "silver", "ice", "guards", "gentian", "cartagena", "provence", "lugano" };
void CarModel::load(Scene& S, const std::string& data, const std::string& i) {
	id = i; pack.load(S, data + "/cars/", i, true); for (int k = 0; k < 17 && k < (int)pack.nodes.size(); k++) node[k] = pack.nodes[k]; parts.resize(17); only.resize(17); size_t o = 0; for (const Json& m : pack.j["meshes"].a) { int n = m["node"].i(-1); if (n >= 0) { parts[n].push_back(pack.objects[o]); only[n].push_back(m["b"].i(-1)); } o++; } pack.close();
	show(S, false);
}
void CarModel::draw(Scene& S, int n, bool on) { for (size_t k = 0; k < parts[n].size(); k++) S.objects.GetComponent(parts[n][k])->SetRenderable(on && (only[n][k] < 0 || only[n][k] == build)); }
void CarModel::show(Scene& S, bool on) { if (on == shown) return; shown = on; for (int n = 0; n < 17; n++) { const bool smear = n && (n - 1) % 4 == 3, cast = n && (n - 1) % 4 == 2; draw(S, n, on && !smear && (!cast || casting[(n - 1) / 4])); } }
void CarModel::pose(Scene& S, const View& v) {
	auto put = [&](Entity e, const V3& p, const Quat& q) { TransformComponent& T = *S.transforms.GetComponent(e); T.translation_local = xyz(p); T.rotation_local = quat(q); T.SetDirty(); }; auto turn = [&](Entity e, const Quat& q) { TransformComponent& T = *S.transforms.GetComponent(e); T.rotation_local = quat(q); T.SetDirty(); };
	put(pack.root, { v.x, v.y, v.z }, about(1, v.yaw) * about(0, -std::atan(v.pitchG)) * about(2, std::atan(v.bankG))); put(node[0], { 0, -std::fabs(v.roll) * .12 + v.heave, 0 }, about(0, v.pitch) * about(2, v.roll));
	const float b = (float)tp::clamp((v.w - 55) / 70, 0, 1) * .8f; const bool cast = v.w < 130;
	for (int i = 0; i < 4; i++) {
		const int n = 1 + i * 4; turn(node[n], about(1, i < 2 ? v.steer : v.rs)); turn(node[n + 1], about(0, std::fmod(v.spin[i], tp::PI * 2)));
		draw(S, n + 3, shown && b > 0); if (casting[i] != cast) { casting[i] = cast; draw(S, n + 2, shown && cast); }
		if (shown && b > 0) for (Entity e : pack.tags["blur" + std::to_string(i)]) { MaterialComponent& M = *S.materials.GetComponent(e); M.baseColor.w = b; M.SetDirty(); }
	}
	const bool on = v.brake > .04; if (on != braking) { braking = on; for (Entity e : pack.tags["lampR"]) { MaterialComponent& M = *S.materials.GetComponent(e); M.emissiveColor.w = on ? 7.f : 1.3f; M.SetDirty(); } for (Entity e : pack.tags["bar"]) { MaterialComponent& M = *S.materials.GetComponent(e); M.emissiveColor = XMFLOAT4(1, .012f, .015f, on ? 5.6f : 1.5f); M.SetDirty(); } }
}
void CarModel::paint(Scene& S, int k, bool satin, int b) {
	if (b != build) { build = b; if (shown) { shown = false; show(S, true); } }
	const Json &p = pack.j["paints"][PAINTS[k]], &c = p["c"], &F = pack.j["satin"]; colour = XMFLOAT3(c[0].f(), c[1].f(), c[2].f()); auto f = [&](int i) { return satin ? c[i].f() * F["dim"].f() + F["haze"].f() * .4f : c[i].f() * .68f; }; /* gloss: the clear coat adds the sky back on top, so the colour under it is darker than the photographs measure */
	for (Entity e : pack.tags["paint"]) { MaterialComponent& M = *S.materials.GetComponent(e); M.baseColor = XMFLOAT4(f(0), f(1), f(2), 1); M.metalness = satin ? p["m"].f() * .7f : p["m"].f(); M.reflectance = satin ? .02f : .04f; /* the film: dark underneath, one soft highlight on top */ M.roughness = satin ? std::max(p["r"].f(), F["base"].f()) : p["r"].f() * .8f; M.clearcoat = satin ? F["coat"].f() * 1.4f : 1; M.clearcoatRoughness = satin ? F["r"].f() * .42f : .03f; M.SetDirty(); }
	for (Entity e : pack.tags["bar"]) { MaterialComponent& M = *S.materials.GetComponent(e); M.emissiveColor = XMFLOAT4(1, .012f, .015f, braking ? 5.6f : 1.5f); M.SetDirty(); }
}
