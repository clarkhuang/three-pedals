#!/bin/bash
# bash native/sheet.sh name "script" ["script" ...] : play the scripts (one after the other: they share the graphics card), then one sheet of the pictures they saved, in order, dev/out/n/name.jpg
cd "$(dirname "$0")/.."; n=$1; shift; f=$(printf '%s; ' "$@" | grep -oE 'shot [a-z0-9]+' | cut -d' ' -f2); (cd dev/out/n && for x in $f; do rm -f $x.png; done)
for s in "$@"; do bash native/play.sh "$s" 2>&1 | grep -E "FAIL|rror|ault|stopped|TIME|SAY|Pedals  "; done; o=; for x in $f; do [ -f dev/out/n/$x.png ] && o="$o $x" || echo "no picture: $x"; done; bash native/look.sh $n $o
