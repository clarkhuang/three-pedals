# Releasing

Bump `version` in `package.json`, then `npm test`.

## Web version (Claude artifact)
The page is the artifact "Three pedals": <https://claude.ai/artifact/MrcmRmBvvnVn98E9b2Wdai>, private to the owner. It is made of `index.html`, `css/`, `js/` and `assets/` only. List its files first, then update the ones that changed and remove any the game no longer uses. Leave out `mac/`, `dev/`, `tools/`, `reference/`.

Any static web host works too: serve those same four.

## Mac app
```bash
npm run mac                                                          # on a Mac
ELECTRON_ZIPS=/folder RCODESIGN=/path/rcodesign npm run mac           # on Linux
cd "build/mac/out/Three Pedals-darwin-arm64" && zip -qry -6 ~/Three-Pedals-Mac-Apple-Silicon.zip "Three Pedals.app"
```
Zip with `-y`, or the app's internal links break. To drive the packed game on Linux: `ELECTRON_LINUX=/path/electron xvfb-run -a node mac/test-linux.cjs`.

A paid Apple Developer account would allow proper signing and notarising, and remove the first-launch warning.
