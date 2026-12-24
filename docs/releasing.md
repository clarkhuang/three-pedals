# Releasing

Bump `version` in `package.json`, then `npm test`.

## Mac
```bash
bash native/bake.sh           # after any change to cars, roads or pictures: ready-made pictures and lighter cars
N=5 bash native/pack.sh       # build/native/mac/Three Pedals.app, standalone, signed with the Developer ID. N is the build number
ditto -c -k --keepParent "build/native/mac/Three Pedals.app" build/native/Three-Pedals.zip
```
The app is not notarised, so a copy that arrives over the network is blocked on first launch until it is allowed in Privacy & Security. The owner has not asked for notarising yet; it would be `xcrun notarytool submit` with the login saved as `three-pedals`, then `xcrun stapler staple`. Check a build with `codesign --verify --deep --strict` and `spctl -a -vv -t exec`. `SIGN_ID=- N=5 bash native/pack.sh` signs without the certificate, for a test copy; put "test" in that zip's name.

## iPhone
```bash
bash native/ios/build.sh engine phone mac && bash native/ios/build.sh shaders && bash native/ios/build.sh archive 2
mv build/native/ios/ThreePedals-2.0.0-2.xcarchive build/ios/ && node tools/ios/asc.mjs upload 2
```
Needs Xcode. `asc.mjs` takes the version from `package.json` and signs the archive as it uploads, with the Apple Distribution certificate and an App Store Connect profile. The settings for that, `ExportOptions.plist` and `UploadOptions.plist`, are in `build/ios` on the owner's Mac only. A build number can be used once per version.

The app declares that it uses no encryption (`ITSAppUsesNonExemptEncryption = NO`), the owner's standing answer to Apple's export question.

Upload and TestFlight need no browser and no unlocked Mac:
```bash
node tools/ios/asc.mjs status                      # builds, review state, who is in each group
node tools/ios/asc.mjs upload 6                    # signs and uploads the archive with that build number
node tools/ios/asc.mjs give 6 "External Testers"   # once status says VALID
node tools/ios/asc.mjs review 6                    # outside testers get a build only after Apple's TestFlight review
node tools/ios/asc.mjs expire 5                    # takes a build away from every tester, for good
```
Apple reviews one build of a version at a time: `review` is refused while an older one waits, until that one is done or expired. 1.4.1 (3) was expired for that reason on 22 December 2026, so that (5) could be reviewed.

They use an App Store Connect API key with the App Manager role, named "Three Pedals releases". It is on the owner's Mac only, in `~/.appstoreconnect/`, and covers every app on the team's account. To cancel it: App Store Connect > Users and Access > Integrations. `UploadOptions.plist` is `ExportOptions.plist` with destination `upload`.

## App icons
```bash
python3 icons/make.py "artwork.png"   # a square picture with no transparency; needs Pillow and a Mac
```
Writes `native/mac/icon.icns` and the iOS `icon.png` from the same picture, uncropped. The current artwork is the owner's "Midnight sports car in motion", 1254 x 1254, which is over the 1 MB file limit and so is not in the repo. The first icon and the script that drew it are in `icons/pedals`. The Mac build's warning about a missing `.icon` file is harmless: that is a newer, optional format.

## 1.x
The web page and its wrappers for Mac and iPhone ended with 1.5.0 and are no longer in this folder. Code and release steps are in the history: `git show 50a6d35:docs/releasing.md`. Apple approved 2.0.0 (5) for outside testers on TestFlight by 24 December 2026; 1.5.0 (2) is still there too.
