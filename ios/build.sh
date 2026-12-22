#!/bin/bash
# Builds the iPhone and iPad app around the same game files as the web page and the Mac app. Needs Xcode, after npm install.
# usage: ios/build.sh [sim|device|archive] [build number, default 1], default sim. Nothing is signed: sim runs in the simulator,
# device proves the iPhone build compiles, archive makes the .xcarchive that is signed later for TestFlight.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); W="$ROOT/build/ios"; VERSION=$(node -p "require('$ROOT/package.json').version")
export DEVELOPER_DIR=${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}
rm -rf "$W/app"; ONLY_APP=1 bash "$ROOT/mac/build.sh" "$W" # the shared game, with three.js and the font packed in
if [ "${1:-}" = archive ]; then
  N=${2:-1} A="$W/ThreePedals-$VERSION-$N.xcarchive"; rm -rf "$A" "$W/archive"
  xcodebuild -quiet -project "$ROOT/ios/ThreePedals.xcodeproj" -scheme ThreePedals -configuration Release -destination 'generic/platform=iOS' -derivedDataPath "$W/archive" -archivePath "$A" MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$N" CODE_SIGNING_ALLOWED=NO archive
  echo "$A"; exit
fi
case ${1:-sim} in sim) SDK=iphonesimulator CONF=Debug;; device) SDK=iphoneos CONF=Release;; esac
xcodebuild -quiet -project "$ROOT/ios/ThreePedals.xcodeproj" -target ThreePedals -configuration $CONF -sdk $SDK ARCHS=arm64 SYMROOT="$W/$SDK" OBJROOT="$W/obj" MARKETING_VERSION="$VERSION" CODE_SIGNING_ALLOWED=NO build
echo "$W/$SDK/$CONF-$SDK/ThreePedals.app"
