#!/bin/bash
# bash native/bake.sh   makes every picture of the cars and roads ready for the graphics card (.dds beside the .png) and the lighter versions of the cars (.lod), so that the apps need not unpack and squeeze them while loading. After native/export.sh
set -euo pipefail; cd "$(dirname "$0")/.."; find build/native/{cars,tex,trees,roads} -name '*.dds' -delete; s=; for r in bigsur drag ring laguna sebring vir roadamerica; do s="$s drive $r t easy; run 1; bake;"; done
TP_BAKE=1 TP_SIZE=640x360 LIMIT=${LIMIT:-110} bash native/play.sh "$s" > dev/out/bake.log 2>&1 || true; grep -c "BAKE.*ok" dev/out/bake.log; grep -E "FAILED|stopped|ault" dev/out/bake.log | head || true; du -ch $(find build/native/{cars,tex,trees,roads} -name '*.dds') | tail -1
