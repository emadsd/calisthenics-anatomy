#!/usr/bin/env bash
# EAS Build hook (eas-build-pre-install): turns this kit into the full Expo app on the build server,
# exactly as setup.sh does on a computer, then puts the generated app files in place of this starter.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
PROJECT_ID="$(node -p "require('./app.json').expo.extra.eas.projectId")"
SLUG="$(node -p "require('./app.json').expo.slug")"
VERSION="$(node -p "require('./app.json').expo.version")"
rm -rf _gen
CI=1 bash ./setup.sh _gen
rm -rf _gen/src _gen/scripts _gen/tools _gen/modules _gen/.git   # the kit's own copies stay
cp -a _gen/. .
rm -rf _gen
# setup.sh wrote a fresh app.json: keep this project's id, slug and version in it. (The build number isn't in any
# file: EAS counts it up for every build — eas.json, appVersionSource "remote" + autoIncrement.)
node -e "
const fs = require('fs');
const a = JSON.parse(fs.readFileSync('app.json', 'utf8'));
a.expo.slug = process.argv[2];
a.expo.version = process.argv[3];
a.expo.extra = { ...a.expo.extra, eas: { projectId: process.argv[1] } };
fs.writeFileSync('app.json', JSON.stringify(a, null, 2) + '\n');" "$PROJECT_ID" "$SLUG" "$VERSION"
echo "eas-setup: app ready (expo $(node -p "require('./package.json').dependencies.expo"))"
