#!/bin/bash
# bash native/closeup.sh t [paint] [satin] [road] : five close views of one car on the start screen's road, dev/out/n/close.jpg
cd "$(dirname "$0")/.."; bash native/play.sh "home $1; paint $1 ${2:-6} ${3:-1}; run 1; calm 1; at 2.6 1.0 3.6 0 .6 .6 40; run .3; shot k1; at 3.4 1.5 -2.6 0 .7 -.4 40; run .1; shot k2; at 1.9 .5 1.9 .8 .35 1.2 34; run .1; shot k3; at -2.9 1.2 3.0 0 .6 .4 40; run .1; shot k4; at 1.7 1.45 .9 0 .95 .1 45; run .1; shot k5; at 0 .9 -4.6 0 .65 0 38; run .1; shot k6" 2>&1 | grep -E "FAIL|rror|ault|stopped"; bash native/look.sh ${OUT:-close} k1 k2 k3 k4 k5 k6
