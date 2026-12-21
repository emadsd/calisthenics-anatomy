# Calisthenics Anatomy for Android and iOS (Expo)

This folder is the phone app. It is an Expo (React Native) app, SDK 58, that runs the
web build from `../web` inside a full-screen WebView, so the phone app and the web page
show exactly the same app: the 3D body, trigger points, exercises with demos and the
guided session player.

How it works:

- `npm install` runs `scripts/sync-web.js`, which copies `../web/index.html`, `app.js` and
  `atlas.js` into `assets/web/` (the `.js` files are renamed `.webjs` so Metro ships them
  as plain files). Run `npm run sync-web` again after you change anything in `../web`.
- On first launch `src/prepareWeb.ts` copies those files into the app's documents folder
  under their real names, and `src/App.tsx` opens `index.html` from there in a WebView.
  Progress, routines and settings stay in the WebView's local storage between launches.
- The Android back button closes what is open in the app (a dialog, full screen, a
  session, a detail screen) and leaves the app when nothing is open.
- Web links open in the phone's browser.

## Run it

```sh
cd mobile
npm install
npx expo start
```

Then scan the QR code with Expo Go on the phone (the phone and the computer on the same
network, or add `--tunnel`).

## Licence of the 3D body

The 3D anatomy comes from Z-Anatomy (CC BY-SA 4.0), based on BodyParts3D (c) DBCLS
(CC BY-SA 2.1 JP). The app shows this credit; see `../web/ATLAS-LICENSE.txt`.
