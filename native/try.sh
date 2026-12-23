#!/bin/bash
# bash native/try.sh "camera" name "k=v,k=v" [name "k=v"]... : the same view several ways, in one run. Settings stay on until changed. A name starting with @ takes its own camera: @name "camera|k=v"
cd "$(dirname "$0")/.."; C=$1; shift; o=$PWD/dev/out/n; mkdir -p $o; LOG=$o/log${TAG}.txt; A=(); N=(); while [ $# -gt 0 ]; do n=${1#@}; if [ "$1" = "$n" ]; then A+=(--shot $o/$n.png "$C|$2"); else A+=(--shot $o/$n.png "$2"); fi; N+=($n); rm -f $o/$n.png; shift 2; done
TP_SIZE=${TP_SIZE:-960x540} LIMIT=${LIMIT:-58} bash native/shot.sh --settle ${SETTLE:-60} $EXTRA "${A[@]}" > $LOG; grep -hE "stopped|FAILED|TIME| error|assert" $LOG | sed "s#$o/##" | cut -c1-1200 | head -20; python3 native/tile.py t${TAG}.jpg ${N[@]}
