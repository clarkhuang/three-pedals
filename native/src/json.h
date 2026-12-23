// Just enough JSON to read what native/tools writes.
#pragma once
#include <string>
#include <vector>
#include <map>
#include <cstdlib>
#include <cstdint>
struct Json {
	enum { Null, Num, Str, Arr, Obj } type = Null; double n = 0; std::string s; std::vector<Json> a; std::map<std::string, Json> o;
	const Json& operator[](const char* k) const { static const Json none; auto i = o.find(k); return i == o.end() ? none : i->second; }
	const Json& operator[](int i) const { return (*this)[(size_t)i]; }
	const Json& operator[](size_t i) const { static const Json none; return i < a.size() ? a[i] : none; }
	explicit operator bool() const { return type != Null && !(type == Num && n == 0); }
	bool has(const char* k) const { return o.count(k) > 0; }
	size_t size() const { return a.size(); }
	float f(float d = 0) const { return type == Num ? (float)n : d; }
	int i(int d = 0) const { return type == Num ? (int)n : d; }
	static Json parse(const std::string& t) { const char* p = t.c_str(); return value(p); }
private:
	static void ws(const char*& p) { while (*p == ' ' || *p == '\n' || *p == '\t' || *p == '\r' || *p == ',' || *p == ':') p++; }
	static std::string str(const char*& p) {
		std::string r; for (p++; *p && *p != '"'; p++) { if (*p != '\\') { r += *p; continue; } p++;
			if (*p == 'u') { unsigned c = (unsigned)strtoul(std::string(p + 1, 4).c_str(), nullptr, 16); p += 4; if (c < 0x80) r += (char)c; else if (c < 0x800) { r += (char)(0xC0 | c >> 6); r += (char)(0x80 | (c & 63)); } else { r += (char)(0xE0 | c >> 12); r += (char)(0x80 | (c >> 6 & 63)); r += (char)(0x80 | (c & 63)); } }
			else r += *p == 'n' ? '\n' : *p == 't' ? '\t' : *p; } if (*p) p++; return r;
	}
	static Json value(const char*& p) {
		ws(p); Json v; switch (*p) {
		case '{': v.type = Obj; for (p++, ws(p); *p && *p != '}'; ws(p)) { std::string k = str(p); v.o[k] = value(p); } if (*p) p++; break;
		case '[': v.type = Arr; for (p++, ws(p); *p && *p != ']'; ws(p)) v.a.push_back(value(p)); if (*p) p++; break;
		case '"': v.type = Str; v.s = str(p); break;
		case 't': p += 4; v.type = Num; v.n = 1; break; case 'f': p += 5; v.type = Num; break; case 'n': p += 4; break; case 0: break;
		default: { char* e; v.type = Num; v.n = strtod(p, &e); p = e == p ? p + 1 : e; } } return v;
	}
};
