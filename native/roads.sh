#!/bin/bash
# bash native/roads.sh "s,d|eye|at|fov" [settings] : the same view on every road, two runs at a time, on one sheet
cd "$(dirname "$0")/.."; V=${1:-"home|0,1.6,-7|0,1.2,12|55"}; S=${2:-"fsr=0"}; R=(${ROADS:-bigsur drag ring laguna vir roadamerica})
one() { v=$V; [ "${v%%|*}" = home ] && v="$(python3 -c "import json;print(json.load(open('build/native/roads/$1/road.json'))['home'][0])"),${LAT:--1.6}|${v#*|}"; TAG=_$1 EXTRA="--road $1" bash native/try.sh "$v" r_$1 "$S" | grep -v "^$"; }
for k in 0 1; do (for i in "${!R[@]}"; do [ $((i % 2)) = $k ] && one ${R[$i]}; done) & done; wait; python3 native/tile.py roads.jpg ${R[@]/#/r_}
