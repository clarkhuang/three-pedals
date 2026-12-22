#!/bin/bash
# Packs the game into "Three Pedals.app" for Apple Silicon. Runs on macOS or Linux, after npm install.
# usage: mac/build.sh [work dir, default build/mac]
# ELECTRON_ZIPS  folder that already holds electron-v45.8.2-darwin-arm64.zip (otherwise it is downloaded)
# SIGN_ID        certificate to sign with on a Mac; by default the Developer ID Application one in the keychain. SIGN_ID=- signs ad hoc.
# NOTARY_PROFILE notarytool keychain profile. When set, the signed app is sent to Apple to be notarised and the ticket is stapled on.
# RCODESIGN      path to rcodesign, for signing on Linux. The signature is ad hoc.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); W=${1:-$ROOT/build/mac}; mkdir -p "$W"; W=$(cd "$W" && pwd); A="$W/app"; N="$ROOT/node_modules"
FONT="$N/@fontsource-variable/archivo"; VERSION=$(node -p "require('$ROOT/package.json').version")
rm -rf "$A"; mkdir -p "$A/game/vendor" # a file the game no longer has must not be packed again
cp "$ROOT/mac/main.js" "$A/"; cp -r "$ROOT/js" "$ROOT/css" "$ROOT/assets" "$ROOT/index.html" "$A/game/"
cp "$N/three/build/three.module.min.js" "$A/game/vendor/"; cp "$N/three/LICENSE" "$A/game/vendor/three-LICENSE.txt"
cp "$FONT/files/archivo-latin-standard-normal.woff2" "$A/game/vendor/archivo.woff2"; cp "$FONT/LICENSE" "$A/game/vendor/archivo-LICENSE.txt"
echo "@font-face{font-family:Archivo;src:url(archivo.woff2) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:block}" > "$A/game/vendor/font.css"
sed -i.bak -e '/fonts.gstatic.com/d' -e 's#href="https://fonts.googleapis.com[^"]*"#href="vendor/font.css"#' -e 's#https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js#./vendor/three.module.min.js#' "$A/game/index.html" && rm "$A/game/index.html.bak"
echo "{\"name\":\"three-pedals\",\"productName\":\"Three Pedals\",\"version\":\"$VERSION\",\"main\":\"main.js\"}" > "$A/package.json"
[ "${ONLY_APP:-}" ] && exit 0
node "$ROOT/mac/pack.mjs" "$A" "$W/out" "$ROOT/mac/icon.icns"
APP="$W/out/Three Pedals-darwin-arm64/Three Pedals.app"
if [ "${RCODESIGN:-}" ]; then "$RCODESIGN" sign "$APP"; elif [ "$(uname)" = Darwin ]; then [ "${SIGN_ID:-}" != - ] || codesign --force --deep --sign - "$APP"; else echo "not signed: set RCODESIGN"; fi
echo "$APP"
