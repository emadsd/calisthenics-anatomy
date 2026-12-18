# Calisthenics Anatomy

A 3D body for calisthenics athletes: myofascial trigger points, referred-pain maps, kinetic chains,
release, mobility and stability exercises, and skill prehab for handstand, planche, front lever,
muscle-up and pancake.

## What is here

- `web/` is the working web build: `index.html`, the compiled app bundle `app.js` (React / react-native-web
  with a custom WebGL renderer) and `atlas.js`, the 3D anatomy. Serve the folder with any static server.
- `mobile/` is the phone app: an Expo (React Native) project that runs the web build in a
  WebView and opens in Expo Go. See `mobile/README.md`.
- `atlas-tools/` holds the scripts that build `atlas.js` from the Z-Anatomy models:
  `dump.mjs` reads the FBX files with three.js, `stage1.py` to `stage3.py` match meshes to the app's
  structures, simplify them, place the trigger points and pain zones and write the atlas, and
  `parse.mjs` and `render.py` check the result. `preview.png` shows the built body.

The original TypeScript source of the app is not in this repository yet; `web/app.js` is the compiled build.

## 3D anatomy licence

The 3D body comes from [Z-Anatomy](https://www.z-anatomy.com) (CC BY-SA 4.0), based on BodyParts3D
(c) DBCLS (CC BY-SA 2.1 Japan). `web/atlas.js` is shared under CC BY-SA 4.0; see `web/ATLAS-LICENSE.txt`.
