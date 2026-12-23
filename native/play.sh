#!/bin/bash
# bash native/play.sh "script" : plays the game from a script (native/src/robot.h) and prints what it logged. Pictures go to dev/out/n
cd "$(dirname "$0")/.."; mkdir -p dev/out/n; TP_SIZE=${TP_SIZE:-1280x720} "build/native/Game.app/Contents/MacOS/Three Pedals" -ApplePersistenceIgnoreState YES --data "$PWD/build/native" --out "$PWD/dev/out/n/" $EXTRA --play "$1" 2>&1 & p=$!; for i in $(seq ${LIMIT:-58}); do sleep 1; kill -0 $p 2>/dev/null || exit 0; done; echo "stopped after ${LIMIT:-58} s"; kill $p
