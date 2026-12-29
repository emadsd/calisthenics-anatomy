// Writes the app's settings into the template's app.json (run by setup.sh after the installs).
//
// app.json stays a static file on purpose: EAS CLI (`eas init`, `eas build`) and `npx expo install` can only
// write to a static config — with an app.config.ts they stop and ask you to add the project id by hand.
//
// Usage: node scripts/configure-app.mjs            (package / bundle id com.calisthenicsanatomy.app)
//        APP_ID=com.yourname.calisthenics node scripts/configure-app.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'app.json';
const DEFAULT_ID = 'com.calisthenicsanatomy.app';
const BACKGROUND = '#05070B'; // ink-950, the app's background: no white flash before the first screen

const appId = process.env.APP_ID?.trim() || DEFAULT_ID;
// Valid as both an Android package and an iOS bundle id: dot-separated words that start with a letter.
if (!/^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z][A-Za-z0-9]*)+$/.test(appId)) {
  console.error(`APP_ID "${appId}" won't work: use letters and digits in two or more dot-separated parts, e.g. com.yourname.calisthenics`);
  process.exit(1);
}

const json = JSON.parse(readFileSync(FILE, 'utf8'));
const expo = (json.expo ??= {});

expo.name = 'Calisthenics Anatomy';
expo.slug = 'calisthenics-anatomy';
expo.scheme = 'calisthenics-anatomy';
expo.userInterfaceStyle = 'dark'; // Android needs expo-system-ui for it (setup.sh)
expo.backgroundColor = BACKGROUND; // the window behind the app: seen when it opens and when the keyboard moves
expo.web = { ...expo.web, bundler: 'metro' };

// An id already in app.json is kept unless APP_ID is given (pick it before the first store upload: it can't change after).
const keepOrSet = (current) => (process.env.APP_ID ? appId : current || appId);
expo.android = { ...expo.android, package: keepOrSet(expo.android?.package) };
expo.ios = { ...expo.ios, bundleIdentifier: keepOrSet(expo.ios?.bundleIdentifier) };

// Expo Router's plugin exactly once (`npx expo install expo-router` may already have added it — keep its options).
const pluginName = (p) => (Array.isArray(p) ? p[0] : p);
const plugins = expo.plugins ?? [];
const routerAt = plugins.findIndex((p) => pluginName(p) === 'expo-router');
expo.plugins = routerAt >= 0 ? plugins.filter((p, i) => pluginName(p) !== 'expo-router' || i === routerAt) : [...plugins, 'expo-router'];

// Dark for what Android itself draws in the app, such as its questions.
if (!expo.plugins.some((p) => pluginName(p) === 'expo-system-ui')) expo.plugins.push('expo-system-ui');

// The cues for the watch are notifications: Android draws their icon in one colour, so it needs a white one of its own.
const NOTIFICATIONS = ['expo-notifications', { icon: './assets/notification-icon.png', color: '#22D3EE' }];
expo.plugins = [...expo.plugins.filter((p) => pluginName(p) !== 'expo-notifications'), NOTIFICATIONS];

// Dark splash wherever the template configures it (the top-level field or the expo-splash-screen plugin).
if (expo.splash) expo.splash = { ...expo.splash, backgroundColor: BACKGROUND };
expo.plugins = expo.plugins.map((p) =>
  Array.isArray(p) && p[0] === 'expo-splash-screen' && p[1] && typeof p[1] === 'object'
    ? [p[0], { ...p[1], backgroundColor: BACKGROUND, ...(p[1].dark ? { dark: { ...p[1].dark, backgroundColor: BACKGROUND } } : {}) }]
    : p,
);

writeFileSync(FILE, `${JSON.stringify(json, null, 2)}\n`);
console.log(`app.json: ${expo.name} · ${expo.android.package} (Android) · ${expo.ios.bundleIdentifier} (iOS)`);
