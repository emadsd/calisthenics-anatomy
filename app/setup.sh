#!/usr/bin/env bash
# Bootstraps a fresh Expo app and drops this kit into it.
# Usage (from the folder that CONTAINS this kit):  bash calisthenics-anatomy/setup.sh [app-folder]
# Own package / bundle id:                          APP_ID=com.yourname.calisthenics bash calisthenics-anatomy/setup.sh
set -euo pipefail

KIT="$(cd "$(dirname "$0")" && pwd)"
APP="${1:-calisthenics-anatomy-app}"

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 22 LTS or 24 LTS is needed (found: $(node -v 2>/dev/null || echo none))." >&2
  exit 1
elif [ "$NODE_MAJOR" -lt 22 ] || [ $((NODE_MAJOR % 2)) -ne 0 ]; then
  echo "Note: Node $(node -v) — Node 22 LTS or 24 LTS is recommended (Expo SDK 58+ requires it)." >&2
fi
command -v git >/dev/null || echo "Note: Git isn't installed — EAS Build needs it (or set EAS_NO_VCS=1)." >&2

# Pinned to the SDK this kit was written and checked against (React Native 0.86).
npx create-expo-app@latest "$APP" --template blank-typescript@sdk-57
cd "$APP"

# Sources + config from the kit (the template's App.tsx/index.ts are replaced by expo-router).
cp -R "$KIT/src" "$KIT/scripts" "$KIT/tools" "$KIT/modules" .   # modules/: the app's own native code
[ -d "$KIT/docs" ] && cp -R "$KIT/docs" .   # screenshots, optional
cp "$KIT"/{eas.json,babel.config.js,metro.config.js,tailwind.config.js,global.css,nativewind-env.d.ts,tsconfig.json} .
cp "$KIT"/{README.md,ARCHITECTURE.md} .
# assets/: the Z-Anatomy body (anatomy/atlas.bin, CC BY-SA 4.0 — src/anatomy3d/generated/atlas.ts loads it), the pictures
# of the demonstrations (demos/, src/components/exercise/pictures.ts) and the notification icon (configure-app.mjs names it).
mkdir -p assets && cp -R "$KIT/assets/." assets/
rm -f App.tsx index.ts

# `expo install` resolves versions that match the installed Expo SDK. react-dom is pinned with them: otherwise
# npm resolves expo-router's optional react-dom peer to a newer React and the install fails (ERESOLVE); expo-font
# likewise, or @expo/vector-icons pulls the next SDK's expo-font and the Android build fails in autolinking.
npx expo install react-dom expo-font expo-router expo-linking expo-constants expo-status-bar expo-haptics \
  react-native-screens react-native-safe-area-context react-native-svg \
  react-native-reanimated react-native-worklets expo-gl expo-keep-awake expo-asset expo-file-system \
  @react-native-async-storage/async-storage @expo/vector-icons expo-observe expo-application expo-notifications \
  expo-system-ui   # without it Android ignores userInterfaceStyle: the app's own questions would be white boxes
npx expo install babel-preset-expo -- --save-dev
npm install nativewind@^4.2.7 zustand three@^0.187.0
npm install --save-dev tailwindcss@^3.4.17 prettier-plugin-tailwindcss@^0.5.11 tsx @types/three@^0.187.0 @types/node

# Name, scheme, dark UI, Expo Router, package / bundle id — into app.json, which EAS CLI can update itself.
node scripts/configure-app.mjs

npm pkg set main=expo-router/entry
npm pkg set scripts.typecheck="tsc --noEmit && tsc --noEmit -p scripts/tsconfig.json"
npm pkg set scripts.validate:data="tsx scripts/validate-data.ts"
npm pkg set scripts.build:scene="tsx scripts/build-anatomy-scene.ts"
npm pkg set scripts.check:3d="tsx scripts/check-3d.ts"
npm pkg set scripts.check:demos="tsx scripts/check-demos.ts"
npm pkg set scripts.check:mix="tsx scripts/check-mix.ts"
npm pkg set scripts.check:session="tsx scripts/check-session.ts"
npm pkg set scripts.check:progress="tsx scripts/check-progress.ts"
npm pkg set scripts.check:watch="tsx scripts/check-watch.ts"
npm pkg set scripts.check:native="node scripts/check-native.mjs"
npm pkg set scripts.check:checks="tsx scripts/check-checks.ts"
npm pkg set scripts.demo:sheets="tsx scripts/demo-sheets.ts"
npm pkg set scripts.import:atlas="tsx scripts/import-atlas.ts"
npm pkg set scripts.check:atlas="tsx scripts/check-atlas.ts"
npm pkg set scripts.build:views="tsx scripts/build-views.ts"

npm run typecheck
npm run validate:data
npm run check:3d
npm run check:demos
npm run check:mix
npm run check:session
npm run check:progress
npm run check:watch
npm run check:native
npm run check:checks
npm run check:atlas
npm run build:views -- --check
echo
echo "Done."
echo "  Try it in Expo Go (for SDK 57):   cd $APP && npx expo start -c"
echo "  Installable Android app (.apk):   cd $APP && npx eas-cli@latest build -p android --profile preview"
