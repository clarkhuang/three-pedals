// How fine the picture is. A ladder of steps: the first is guessed from the graphics chip and the size of the view, then the game moves up or down it while you play, by what the chip really takes per picture.
#pragma once
#include <cstdint>
struct Pace {
	struct Step { int level; float size; }; // level: LEVELS in stage.cpp. size: share of the view's pixels across that are drawn; the rest is stretched, and the screens on top stay sharp
	static constexpr int TOP = 9;
	double power = 1, view = 3.7; int now = -1, want = 0, mode = 0; char chip[96] = ""; double took = 0, shown = 0, clock = 0; // the last second's average: ms on the chip, ms between pictures; seconds played
	void begin(double megapixels); // reads the chip, picks the first step
	void prefer(int quality, bool restart = true); // 0 automatic, 1 smoother, 2 sharper
	void resize(double megapixels) { view = megapixels; }
	Step step(int i) const; double guess(int i) const; // ms per picture the step should take here
	bool frame(double ms, double wall); // once a picture: what the chip took and what the clock says. True when `want` has changed
private:
	double budget() const { return mode == 1 ? 9.5 : mode == 2 ? 22 : 16; } double slower = 1, sum = 0, walls = 0; int n = 0, calm = 0; double barred[TOP + 1] = {}, wait[TOP + 1] = {}; bool same(int a, int b) const;
};
