# Releasing

Bump `version` in `package.json`, then `npm test`.

## 2.0, the native apps
```bash
bash native/bake.sh                     # after any change to cars, roads or pictures: ready-made pictures and lighter cars
N=5 bash native/pack.sh                 # build/native/mac/Three Pedals.app, standalone, signed with the Developer ID. N is the build number
bash native/ios/build.sh engine phone mac && bash native/ios/build.sh shaders && bash native/ios/build.sh archive 2
mv build/native/ios/ThreePedals-2.0.0-2.xcarchive build/ios/ && node tools/ios/asc.mjs upload 2
```
`asc.mjs` takes the version from `package.json`. The Mac app is not notarised, so a copy that arrives over the network is blocked on first launch until it is allowed in Privacy & Security. `SIGN_ID=- N=5 bash native/pack.sh` signs without the certificate, for a test copy; put "test" in that zip's name. Everything below is 1.x.

## Web version (Claude artifact)
Dropped by the owner on 23 December 2026: 1.5.0 is the last version there. The steps stay for reference.

The page is the artifact "Three pedals": <https://claude.ai/artifact/MrcmRmBvvnVn98E9b2Wdai>, private to the owner. It is made of `index.html`, `css/`, `js/` and `assets/` only. List its files first, then update the ones that changed and remove any the game no longer uses. Leave out `mac/`, `dev/`, `tools/`, `reference/`.

Any static web host works too: serve those same four.

## iPhone and iPad app
```bash
bash ios/build.sh          # for the simulator
bash ios/build.sh device   # for a real iPhone or iPad, unsigned: proves it compiles
bash ios/build.sh archive  # unsigned .xcarchive for TestFlight, build 1. For the next upload of the same version: archive 2
```
Needs Xcode, after `npm install`. `ios/` holds only the wrapper: one full-screen web view and an icon. `ios/build.sh` packs the game from the same `index.html`, `css/`, `js/` and `assets/` as the web page and the Mac app into `build/ios/app/game`, which the Xcode project copies in, and takes the version from `package.json`. Do not edit that copy.

The project declares that the app uses no encryption (`ITSAppUsesNonExemptEncryption = NO`), the owner's standing answer to Apple's export question, so App Store Connect no longer asks it for each build.

Make archives with the command above, not Xcode's Product > Archive. The menu skips `ios/build.sh`: it packs whatever that script last left in `build/ios/app/game`, calls itself version 0.0.0, and asks for a development profile, which needs a registered device. The archive is signed later, at export, with the Apple Distribution certificate and an App Store Connect profile:
```bash
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcodebuild -exportArchive -archivePath build/ios/ThreePedals-1.5.0-1.xcarchive -exportPath build/ios/ThreePedals-1.5.0-1-export -exportOptionsPlist build/ios/ExportOptions.plist
```
This makes a signed `ThreePedals.ipa` on the Mac and uploads nothing. `ExportOptions.plist` is on the owner's Mac only: method `app-store-connect`, destination `export`, manual signing, with the team, certificate and profile named. The profile has to be in `~/Library/Developer/Xcode/UserData/Provisioning Profiles`. 1.4.1 (1) went to TestFlight on 22 December 2026, so that build number is used up. 1.4.1 (3), with the new icon, playback sound and the Nürburgring film, was uploaded the same day, so 3 is used up too. 1.4.1 (4), with the detailed cars, new exhaust sound, reverse and slide-to-steer, followed that afternoon. 1.4.1 (5), with Easy mode, Big Sur, VIR and Road America, went up that evening; the next upload of 1.4.1 is 6. 1.5.0 (1), with the glass menu, the Easy switch and the new start screen, is a new version, so it does not wait behind 1.4.1 in Apple's review. It was uploaded but given to nobody, because a loading stutter left the picture soft; 1.5.0 (2) fixes that, so the next upload of 1.5.0 is 3. 1.4.1 (2), with only the new icon, is signed on the owner's Mac and was never uploaded.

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
Writes `mac/icon.icns` and the iOS `icon.png` from the same picture, uncropped. The current artwork is the owner's "Midnight sports car in motion", 1254 x 1254, which is over the 1 MB file limit and so is not in the repo. The first icon and the script that drew it are in `icons/pedals`. The Mac build's warning about a missing `.icon` file is harmless: that is a newer, optional format.

## Mac app
```bash
npm run mac                                                          # on a Mac: signed with the Developer ID certificate in the keychain
NOTARY_PROFILE=three-pedals npm run mac                              # the same, then notarised by Apple and stapled: use this for a release
SIGN_ID=- npm run mac                                                # on a Mac without the certificate: signed ad hoc
ELECTRON_ZIPS=/folder RCODESIGN=/path/rcodesign npm run mac           # on Linux
cd "build/mac/out/Three Pedals-darwin-arm64" && zip -qry -6 ~/Three-Pedals-Mac-Apple-Silicon.zip "Three Pedals.app"
```
### Build without downloading Electron
```bash
ELECTRON_ZIPS=.cache/electron npm run mac
```
Run it from the top folder, after `npm install`. It takes Electron from `.cache/electron/electron-v45.8.2-darwin-arm64.zip`, which git ignores, so each machine needs its own copy. Signing still asks Apple for a timestamp, so it needs the internet; with `SIGN_ID=-` as well, the whole build works offline.

The copy on the owner's Mac was taken from the 1.4.0 app, with the game removed and Electron's own names put back. It is not Electron's official download. SHA-256: `95cd3f67f5d8f4496b1a9b811a88df4cb321180f067e199fbeae13f18210ae57`. The official zip of the same name, from Electron's GitHub releases, can replace it. When the Electron version in `mac/pack.mjs` changes, the zip has to change too.

### Zip it
Zip with `-y`, or the app's internal links break. To drive the packed game on Linux: `ELECTRON_LINUX=/path/electron xvfb-run -a node mac/test-linux.cjs`.

Signing alone does not remove the first-launch warning; notarising does. `NOTARY_PROFILE` names a login saved once with `xcrun notarytool store-credentials three-pedals`. Check a build with `codesign --verify --deep --strict` and `spctl -a -vv -t exec` on the app: before notarising, `spctl` says `Unnotarized Developer ID`.
