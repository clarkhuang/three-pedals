#!/bin/bash
# bash native/sim.sh specs | bump | laps [roads] | easy [roads] [cars] | race [roads] [cars] | walls [roads] | drift [cars]   the driving without a picture: see native/tools/sim.cpp. Roads are worked out side by side
cd "$(dirname "$0")/.."; B=build/native/check; mkdir -p $B; [ -e build/native/data/cars.json ] || node native/tools/core-data.mjs > /dev/null
if [ ! -x $B/sim ] || [ -n "$(find native/core native/tools/sim.cpp native/src/json.h -newer $B/sim)" ]; then for f in native/core/*.cpp native/tools/sim.cpp; do echo "$f $B/$(basename $f).o"; done | xargs -P 8 -L 1 sh -c 'xcrun clang++ -std=gnu++20 -O2 -Wall -Wno-unused-parameter -c $0 -o $1' || exit 1; xcrun clang++ $B/{easy,guide,num,physics,race,rail,track,sim}.cpp.o -o $B/sim || exit 1; fi
j=$1; shift; case $j in specs|drift|bump) exec $B/sim $j "$@" ;; esac; r=${1:-ring,drag,bigsur,sebring,roadamerica,vir,laguna}; shift; echo "$r" | tr , '\n' | xargs -P 7 -I{} $B/sim $j {} "$@"
