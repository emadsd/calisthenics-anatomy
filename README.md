# Calisthenics Anatomy

A 3D body for calisthenics athletes: myofascial trigger points, referred-pain maps, kinetic chains,
release, mobility and stability exercises, skill prehab for handstand, planche, front lever,
muscle-up and pancake, a guided "Find your cause" check, and graded Train tracks (flexibility,
isometric holds, strength) with a level test.

## What is here

- **`app/`** — the app. Its full TypeScript source (React Native + Expo SDK 57). The Android APK is built
  from this folder with EAS Build (`baseDirectory: app`); `app/eas-setup.sh` turns the kit into the full
  Expo project on the build server. Start with `app/README.md` and `app/ARCHITECTURE.md`.
- **`atlas-tools/`** — the scripts that built the Z-Anatomy 3D atlas: `dump.mjs` reads the FBX files with
  three.js, `stage1.py` to `stage3.py` match meshes to the app's structures, simplify them, place the
  trigger points and pain zones and write the atlas, and `parse.mjs` and `render.py` check the result.
  The app ships the atlas as `app/assets/anatomy/atlas.bin`.
- **`archive/`** — earlier versions, kept for reference and no longer built: `archive/web/` (the compiled
  web build with `atlas.js`) and `archive/mobile/` (an Expo shell that opened the web build in a WebView).
  They stay side by side, so `archive/mobile` still finds `../web`.

## Checks

Every push that changes `app/` runs **App checks** (GitHub Actions, `.github/workflows/ci.yml`): it builds
the app from `app/` the same way the EAS build does and runs the type check and all content, 3D, demo,
session, guided-check and atlas checks. Release builds report crashes to Expo Observe (`expo-observe`).

## 3D anatomy licence

The 3D body comes from [Z-Anatomy](https://www.z-anatomy.com) (CC BY-SA 4.0), based on BodyParts3D
(c) DBCLS (CC BY-SA 2.1 Japan). The atlas (`app/assets/anatomy/atlas.bin`, and `archive/web/atlas.js`)
is shared under CC BY-SA 4.0; see `app/assets/anatomy/LICENSE.txt` and `archive/web/ATLAS-LICENSE.txt`.
