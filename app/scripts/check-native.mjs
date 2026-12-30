// Native code QA: everything src relies on in native code is really going to be built in. A module that Expo's
// autolinking doesn't see fails without a word — the app builds and runs, and the feature just isn't there.
// Run (in the installed app): npm run check:native
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const WANTED = [
  { what: 'heart-rate sensors (modules/heart-rate-sensor)', module: 'expo.modules.heartratesensor.HeartRateSensorModule' },
  { what: 'why the app ended last time (modules/app-exits)', module: 'expo.modules.appexits.AppExitsModule' },
  { what: 'cues on the watch (expo-notifications)', module: 'expo.modules.notifications.notifications.scheduling.NotificationScheduler' },
  { what: 'the dark style of questions (expo-system-ui)', module: 'expo.modules.systemui.SystemUIModule' },
];
const errors = [];

const out = execFileSync('npx', ['expo-modules-autolinking', 'resolve', '--platform', 'android', '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
const { modules } = JSON.parse(out.slice(out.indexOf('{')));
const linked = new Set(modules.flatMap((m) => m.projects ?? []).flatMap((p) => p.modules ?? []).map((m) => m.classifier ?? m.class ?? m));
for (const { what, module } of WANTED) if (!linked.has(module)) errors.push(`${what}: ${module} isn't linked`);

// The name JavaScript asks for is the name the module gives itself.
const dir = 'modules/heart-rate-sensor/android/src/main/java/expo/modules/heartratesensor';
const kotlin = existsSync(dir) ? readdirSync(dir).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join('\n') : '';
const asked = readFileSync('src/lib/heartRateSensor.ts', 'utf8').match(/requireOptionalNativeModule<\w+>\('(\w+)'\)/)?.[1];
if (!asked || !kotlin.includes(`Name("${asked}")`)) errors.push(`src asks for the module "${asked}", which the Kotlin code doesn't define`);
// Every call and event of the contract (src/features/watch/sensorLink.ts, src/lib/heartRateSensor.ts) exists on the other side.
for (const f of ['getState', 'startScan', 'stopScan', 'connectedDevices', 'connect', 'disconnect', 'turnOn']) if (!new RegExp(`Function\\("${f}"\\)`).test(kotlin)) errors.push(`${f}() is missing in Kotlin`);
for (const e of ['onAdapter', 'onFound', 'onScanFailed', 'onLink', 'onReading']) if (kotlin.split(`"${e}"`).length < 3) errors.push(`the event ${e} isn't declared or never sent`);

// The exit reports (src/lib/useExitReport.ts) ask for the module and the call that modules/app-exits defines.
const exitsKt = readFileSync('modules/app-exits/android/src/main/java/expo/modules/appexits/AppExitsModule.kt', 'utf8');
const exitsAsked = readFileSync('src/lib/useExitReport.ts', 'utf8').match(/requireOptionalNativeModule<\w+>\('(\w+)'\)/)?.[1];
if (!exitsAsked || !exitsKt.includes(`Name("${exitsAsked}")`)) errors.push(`src asks for the module "${exitsAsked}", which modules/app-exits doesn't define`);
if (!/Function\("recentExits"\)/.test(exitsKt)) errors.push('recentExits() is missing in modules/app-exits');

const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
const icon = expo.plugins?.find((p) => Array.isArray(p) && p[0] === 'expo-notifications')?.[1]?.icon;
if (!icon || !existsSync(icon)) errors.push(`the notification icon (${icon}) is missing`);
if (expo.userInterfaceStyle !== 'dark') errors.push(`the app's style is ${expo.userInterfaceStyle}, not dark`);

for (const e of errors) console.error(`ERROR ${e}`);
console.log(`native: ${linked.size} modules linked · ${errors.length} errors`);
if (errors.length) process.exit(1);
