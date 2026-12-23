#!/bin/bash
# bash native/shot.sh [app options] : runs the test app, prints what it logged. Pictures go where --shot says.
cd "$(dirname "$0")/.."; "build/native/Three Pedals.app/Contents/MacOS/Three Pedals" -ApplePersistenceIgnoreState YES --data "$PWD/build/native" "$@" 2>&1 & p=$!; for i in $(seq ${LIMIT:-100}); do sleep 1; kill -0 $p 2>/dev/null || exit 0; done; echo "stopped after ${LIMIT:-100} s"; kill $p
