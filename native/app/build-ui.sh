#!/bin/bash
# bash native/app/build-ui.sh            build the screens with the stand-in game (mock.c) as a Mac tool in build/native/ui
# bash native/app/build-ui.sh --run      then open it in a window
# bash native/app/build-ui.sh --shots [names]   then draw every screen (or those whose name contains a word) to dev/out/n/ui, off screen
# bash native/app/build-ui.sh --check    compare the value model with js/roi.js, play through the screens with key events, and type-check the same files for iPhone
# The real app compiles native/app/*.swift with `-import-objc-header native/app/bridge.h -swift-version 5 -default-isolation MainActor`, and does not take mock.c or preview/.
set -e; cd "$(dirname "$0")/../.."; R=$PWD; export DEVELOPER_DIR=${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}; O=$R/build/native/ui; A=native/app; F="-swift-version 5 -default-isolation MainActor"; mkdir -p "$O"
node --no-warnings native/tools/ui-data.mjs
if [ "$1" = --check ]; then xcrun -sdk iphoneos swiftc -target arm64-apple-ios26.0 -typecheck $F -import-objc-header $A/bridge.h $A/*.swift && echo "iPhone: type-checks"; fi
if [ ! -x "$O/ui" ] || [ -n "$(find $A \( -name '*.swift' -o -name '*.h' -o -name '*.c' \) -newer "$O/ui")" ]; then
  xcrun clang -O1 -mmacosx-version-min=26.0 -c $A/mock.c -o "$O/mock.o"
  xcrun swiftc -target arm64-apple-macosx26.0 -Onone -j 12 $F -import-objc-header $A/preview/preview.h $A/*.swift $A/preview/*.swift "$O/mock.o" -o "$O/ui"
fi
case $1 in --run) "$O/ui" "$R" ;; --shots) shift; mkdir -p dev/out/n/ui; "$O/ui" "$R" --shots "$@" ;; --check) "$O/ui" "$R" --check-roi; "$O/ui" "$R" --walk ;; esac
