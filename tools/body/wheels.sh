#!/bin/bash
# wheels.sh : photo of each front wheel above the game's, both straight on. Writes compare_wheels.jpg
cd "$(dirname "$0")"; for c in t s g; do (cd ../..; W=1080 H=1080 node dev/shot.mjs "car.html?c=$c&studio=1" dev/out/wheel_$c.png "6,.345,1.225|0,.345,1.225|6.1"; mv dev/out/wheel_${c}0.png dev/out/wheel_$c.png 2>/dev/null) & done; wait; python3 wheelref.py compare_wheels.jpg t s g
