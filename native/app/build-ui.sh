#!/bin/bash
# bash native/app/build-ui.sh            build the screens with the stand-in game (mock.c) as a Mac tool in build/native/ui
# bash native/app/build-ui.sh --run      then open it in a window
# bash native/app/build-ui.sh --shots [names]   then draw every screen (or those whose name contains a word) to dev/out/n/ui, off screen
# bash native/app/build-ui.sh --check    compare the value model with js/roi.js, play through the screens with key events, and type-check the same files for iPhone
# bash native/app/build-ui.sh --phone [models]   the screens for iPhone, put on simulators and started (17 16 15; also Duo, "18 Pro"). Then use fingers: a Mac has no touch code, and a fault there closed 2.0 (1) to (3) at the first touch
# The real app compiles native/app/*.swift with `-import-objc-header native/app/bridge.h -swift-version 5 -default-isolation MainActor`, and does not take mock.c or preview/.
set -e; cd "$(dirname "$0")/../.."; R=$PWD; export DEVELOPER_DIR=${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}; B=$R/build/native; O=$B/ui; A=native/app; F="-swift-version 5 -default-isolation MainActor"; mkdir -p "$O"
node --no-warnings native/tools/ui-data.mjs
if [ "$1" = --check ]; then xcrun -sdk iphoneos swiftc -target arm64-apple-ios26.0 -typecheck $F -import-objc-header $A/bridge.h $A/*.swift && echo "iPhone: type-checks"; fi
if [ "$1" = --phone ]; then shift; P=$O/phone; D=$P/UI.app; T=arm64-apple-ios26.0-simulator; I=io.github.clarkhuang.threepedals.ui; mkdir -p $D/data; X="xcrun -sdk iphonesimulator"; K=$(xcrun --sdk iphonesimulator --show-sdk-path)
  $X clang -target $T -fobjc-arc -c $A/preview/phone.m -o $P/phone.o; $X clang -target $T -O1 -c $A/mock.c -o $P/mock.o; $X swiftc -target $T -sdk $K -Onone $F -module-name Screens -parse-as-library -import-objc-header $A/bridge.h $A/*.swift $P/phone.o $P/mock.o -framework UIKit -framework QuartzCore -o $D/UI
  cp native/ios/Info.plist $D/; for q in "Executable UI" "Identifier $I" "Name UI" "DisplayName UI" "Version 1" "ShortVersionString 2"; do plutil -replace CFBundle${q% *} -string "${q#* }" $D/Info.plist; done; rsync -aL $B/data $O/res/assets $D/data/; codesign -s - -f $D 2>/dev/null
  [ $# -gt 0 ] || set -- 17 16 15; for m in "$@"; do U=$(xcrun simctl list devices available | grep -E "^ +iPhone $m \(" | head -1 | grep -oE "[0-9A-F-]{36}" || true); [ -n "$U" ] || U=$(xcrun simctl create "iPhone $m" com.apple.CoreSimulator.SimDeviceType.iPhone-${m// /-}); xcrun simctl bootstatus $U -b >/dev/null; xcrun simctl install $U $D; xcrun simctl launch --terminate-running-process $U $I >/dev/null; echo "iPhone $m $U"; done; exit; fi
if [ ! -x "$O/ui" ] || [ -n "$(find $A \( -name '*.swift' -o -name '*.h' -o -name '*.c' \) -newer "$O/ui")" ]; then
  xcrun clang -O1 -mmacosx-version-min=26.0 -c $A/mock.c -o "$O/mock.o"
  xcrun swiftc -target arm64-apple-macosx26.0 -Onone -j 12 $F -import-objc-header $A/preview/preview.h $A/*.swift $A/preview/*.swift "$O/mock.o" -o "$O/ui"
fi
case $1 in --run) "$O/ui" "$R" ;; --shots) shift; mkdir -p dev/out/n/ui; "$O/ui" "$R" --shots "$@" ;; --check) "$O/ui" "$R" --check-roi; "$O/ui" "$R" --walk ;; esac
