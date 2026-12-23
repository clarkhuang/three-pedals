// Reads the meshes, materials and nodes written by native/tools/pack.js into the engine's scene.
#pragma once
#include "WickedEngine.h"
#include "json.h"
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
// a file read where it lies on the disk: a copy in memory counts against the app, and a phone has little to spare
struct Mapped {
	const uint8_t* p = nullptr; size_t n = 0; Mapped() = default; Mapped(const Mapped&) = delete; Mapped& operator=(const Mapped&) = delete; ~Mapped() { close(); }
	bool open(const std::string& f) { close(); const int d = ::open(f.c_str(), O_RDONLY); if (d < 0) return false; struct stat s; if (!fstat(d, &s) && s.st_size) { void* q = mmap(nullptr, (size_t)s.st_size, PROT_READ, MAP_PRIVATE, d, 0); if (q != MAP_FAILED) p = (const uint8_t*)q, n = (size_t)s.st_size; } ::close(d); return p; }
	void close() { if (p) munmap((void*)p, n); p = nullptr; n = 0; } const uint8_t* data() const { return p; }
};
struct Pack {
	Json j; Mapped bin; std::string dir; wi::vector<wi::ecs::Entity> mats, nodes, objects; wi::ecs::Entity root = wi::ecs::INVALID_ENTITY; std::map<std::string, std::vector<wi::ecs::Entity>> tags; // materials by what they are for
	bool open(wi::scene::Scene& S, const std::string& dir, const std::string& name); // files and materials only
	wi::ecs::Entity merged(wi::scene::Scene& S, const std::string& start, const XMFLOAT3& tint); // every mesh whose name starts so, as one
	bool load(wi::scene::Scene& S, const std::string& dir, const std::string& name, bool moving);
	void close() { bin.close(); } // when nothing reads the numbers any more
	template<class T> const T* at(const Json& off) const { return (const T*)(bin.data() + (size_t)off.n); }
};
