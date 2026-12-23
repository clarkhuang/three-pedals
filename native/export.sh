#!/bin/bash
# bash native/export.sh [road ...] : all cars, or the roads named ("all" for the seven), from the 1.x scene into build/native. Three at a time
cd "$(dirname "$0")/.."; if [ $# = 0 ]; then printf '%s\n' t s g | xargs -P 3 -I{} node native/tools/export.mjs car {}; exit; fi; [ "$1" = all ] && set -- bigsur drag ring laguna sebring vir roadamerica; printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'node native/tools/export.mjs world {} 2>&1 | tail -1'
