#!/bin/bash
# bash native/fetch.sh   gets the engine at the pinned version into .cache/WickedEngine (not committed), applies our changes and links our shaders in. Then: bash native/build.sh engine && bash native/build.sh game
set -euo pipefail; cd "$(dirname "$0")/.."; E=.cache/WickedEngine; TAG=v0.72.156
[ -d $E ] || { git clone --depth 1 --branch $TAG --filter=blob:none --no-checkout https://github.com/turanszkij/WickedEngine.git $E; git -C $E sparse-checkout set --no-cone '/*' '!/Content/models/' '!/Content/scripts/' '!/Content/terrain/'; git -C $E checkout -q $TAG; git -C $E apply ../../native/engine.patch; }
for f in native/shaders/*; do ln -sf ../../../../$f $E/WickedEngine/shaders/$(basename $f); done; echo "engine $(git -C $E rev-parse --short HEAD), $(git -C $E diff --stat | tail -1)"
