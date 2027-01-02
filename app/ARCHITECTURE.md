# Calisthenics Anatomy — Architecture

Expo (React Native) · TypeScript (strict) · Expo Router · NativeWind v4 · **three.js on expo-gl** · Zustand

Milestone 2 turned the shoulder-only, 2D starter into a **3D, whole-body** app; milestone 3 made it something to
train with; milestone 4 makes the anatomy look real and every muscle trainable:

1. **3D body** — a parametric mannequin with 89 anatomical structures, jaw to sole, generated from data
   (`src/anatomy3d/**`), drawn in a **realistic material with baked occlusion** (§5) — or, after
   `npm run import:atlas`, the **Z-Anatomy atlas** (§5.1)
2. **Whole-body content** — 89 structures · 110 trigger points · 58 pain zones · 42 kinetic links · 97 drills
   (36 strengthening) · 12 self-tests · 5 skills · 21 red flags (`src/data/seed/**`)
3. **3D body tab** (Mode A + Mode B on the body) and a **3D referral card** on every muscle/joint page
4. **Animated demo for every drill**: a jointed skeleton solved once per frame, shown as a **skinned human body in
   3D** (WebGL, §6.1) or drawn as an SVG mannequin (`src/demo/**`, §6)
5. **Guided session player**, set by set, for any routine, skill or muscle (`src/features/session/**`, §7)
6. **Strengthen** on every muscle page: its best drills, or why it isn't a strength target (§7.1)
7. **Four tabs and a page for each thing** (1.3): Train · Exercises · Body · Progress (§3)
8. **Exercises found by what they combine** (1.5): mobility and strength, stability and the back (§4.1)

---

## 1. Principles

| Principle | How it shows up |
|---|---|
| **Offline-first** | All content and the 3D scene ship inside the bundle; user data lives in AsyncStorage. No network call anywhere: the watch is reached through the phone's notifications and Bluetooth. |
| **Relational content, stored once** | Every relation is stored on one side only. Reverse lookups are indexes built once in `createRepository()`. |
| **Geometry is data** | Muscles, trigger-point X's and pain zones are *anchors on the body* (`{segment, s, deg, depth}`), not meshes. Edit an anchor, regenerate, done. |
| **Framework-free core** | `src/domain`, `src/data`, `src/anatomy3d` and `src/demo` import nothing from React Native or three.js. Meshing, picking, heat, camera math and the demo solver run in Node for CI and power the preview renderers. |
| **Muscles and joints are both "structures"** | A kinetic link can say *hip (hypomobile) → lumbar spine (compensating)* without special cases. |
| **One colour, one meaning** | Red = referred pain · cyan = stability · green = mobility · indigo = the structure in focus — on the 3D body, the graph and every list. |
| **Safety is part of the data model** | Red flags, “rule out first” lists, release notes for unsafe areas and evidence levels are content. |

---

## 2. Folder structure

```
calisthenics-anatomy/
├─ eas.json (preview .apk · production) · babel.config.js · metro.config.js · tailwind.config.js · global.css · tsconfig.json
├─ setup.sh                   one-shot bootstrap into a fresh Expo app
├─ scripts/
│  ├─ configure-app.mjs       setup.sh: name, scheme, dark UI, Expo Router, package / bundle id → app.json (static, so
│  │                          EAS CLI can write the project id itself; APP_ID=… for your own id)
│  ├─ validate-data.ts        CI gate: content integrity + 3D checks + stale-scene check + Mode A rankings
│  ├─ build-anatomy-scene.ts  generates src/anatomy3d/generated/scene.ts (npm run build:scene)
│  ├─ check-3d.ts             pack round-trip, picking, heat coverage, timings (npm run check:3d)
│  ├─ check-demos.ts          every demo on the drawn body, over its whole loop, and its pictures (npm run check:demos)
│  ├─ check-mix.ts            the Exercises tab's finder: combinations, counts, routines, typed ones (npm run check:mix)
│  ├─ check-session.ts        every drill, skill routine, Strengthen card and Train level expands into a sane
│  │                          session, and continues from any step; check rules; saved-data migration
│  │                          (npm run check:session)
│  ├─ check-progress.ts       history limits, graph maths, time zones, migration (npm run check:progress)
│  ├─ check-watch.ts          heart-rate messages, cues for every session, the sensor connection (npm run check:watch)
│  ├─ check-native.mjs        the app's native code is linked in and matches src (npm run check:native)
│  ├─ check-checks.ts         guided-check scenarios + every subject runs to a result (npm run check:checks)
│  ├─ demo-sheets.ts          contact sheets of the demos' key poses (npm run demo:sheets)
│  ├─ import-atlas.ts         Blender export → assets/anatomy/atlas.bin + generated/atlas.ts (npm run import:atlas)
│  └─ check-atlas.ts          the atlas pipeline on a synthetic atlas (npm run check:atlas)
├─ modules/heart-rate-sensor/ the app's own Android code (Kotlin, an Expo module): finds a Bluetooth heart-rate sensor,
│                             connects, passes its messages on (§7.4)
├─ tools/atlas/               export_blend.py (Blender exporter) + README (step-by-step Z-Anatomy import)
├─ tools/human/               builds the demos' human body: src/demo/human/data.ts and nodes.ts (§6.1)
├─ tools/pictures/            draws the exercise pictures: assets/demos and components/exercise/pictures.ts (§6.2)
├─ assets/demos/              still/ (640 × 400, the player's framing) · thumb/ (396 × 297, closer) · keys.json
├─ docs/preview.webp          the app on Android 16 (screens of the device test, §11)
└─ src/
   ├─ app/                    ── Expo Router: routes only ──
   │  ├─ _layout.tsx          root Stack, theme, dev-time content validation
   │  ├─ (tabs)/index.tsx     → features/train   ★ Train: what to do now
   │  ├─ (tabs)/exercises.tsx → features/library   ★ every exercise, and the search
   │  ├─ (tabs)/body.tsx      → features/body-map   ★ the 3D body (Mode A + Mode B)
   │  ├─ (tabs)/progress.tsx  → features/progress   ★ graphs over time and the session history
   │  ├─ program/[kind].tsx   → features/train   the tracks of one kind
   │  ├─ track/[id].tsx       → features/train   ★ a Train track: level test, levels, Start
   │  ├─ skill/[id].tsx · routine/[id].tsx → features/skills · features/routines
   │  ├─ exercise/[id].tsx    → features/exercise   ★ one exercise: demo, dose, Start, how to, muscles
   │  ├─ about.tsx            → features/about   the build, where the data is, who made the models
   │  ├─ watch.tsx            → features/watch   the buzz on the watch, the heart-rate sensor, longer rests
   │  ├─ structure/[id].tsx   → features/structure-detail   ★ Detail & Kinetic Chain (3D referral card)
   │  ├─ session/[id].tsx     → features/session   ★ guided player (routine rt_…, skill sk_…, st_…, check plan ck_…,
   │  │                          Train track tr_…, a Train kind tk_…, one exercise ex_…)
   │  └─ check/[id].tsx       → features/check   ★ "Find your cause" guided check (muscle/joint or pain zone)
   ├─ domain/schema.ts        all entity types (incl. 3D: SurfaceAnchor, Form3D, Model3D, ZoneVolume)
   ├─ anatomy3d/              ── pure-TS 3D engine (no RN, no three.js) ──
   │  ├─ body.ts              parametric mannequin: 10 lofted segments, surfaceAt / projectToBody
   │  ├─ forms.ts             strap · sheet · blob · column → closed meshes (surface-hugging or buried)
   │  ├─ drape.ts             per-segment height field: superficial layers drape over deep ones
   │  ├─ landmarks.ts         bony landmarks (clavicle, scapular spine, patella, olecranon, tibia)
   │  ├─ model.ts             builds the scene (skin + one mesh per structure and side)
   │  ├─ bundle.ts            scene + trigger-point marker poses (ray-cast onto their muscle) + zone volumes
   │  ├─ pack.ts · base64.ts  compact shipped format (≈13 B/vertex, indices regenerated from loft topology)
   │  ├─ runtime.ts           loadAnatomy(): unpack the shipped scene, or rebuild if content changed (dev)
   │  ├─ generated/scene.ts   ⚙ generated — do not edit
   │  ├─ drawState.ts         intent (highlights, heat, markers, x-ray) → per-mesh render state
   │  ├─ heat.ts · picking.ts · raycast.ts · camera.ts · focus.ts · markerMesh.ts
   │  ├─ shaders.ts           GLSL ES 1.00 shared by device and preview; material "looks"
   │  ├─ validateScene.ts     every structure meshed, every X lands on its own muscle
   │  ├─ bvh.ts · shading.ts  triangle BVH; baked ambient occlusion + tendon ends packed into uv.y
   │  ├─ atlas/               ── realistic atlas import (Z-Anatomy) ──
   │  │  ├─ names.ts          anatomical names → structures / bones / tissue (rules, side, region)
   │  │  ├─ frames.ts         body segments rebuilt from the atlas skeleton; addresses carried over
   │  │  ├─ importer.ts       objects → AnatomyBundle (orientation, matching, markers, zones, shading)
   │  │  ├─ format.ts         atlas.bin encode / decode (Int16 positions, Int8 normals, packed shading)
   │  │  └─ asset.ts          reads assets/anatomy/atlas.bin on device (expo-asset + expo-file-system)
   │  └─ generated/atlas.ts   ⚙ written by import:atlas — null = use the built-in body
   ├─ demo/                   ── pure-TS exercise-demo engine (no RN) ──
   │  ├─ types.ts             DemoSpec: key poses (anatomical angles), props, focus, camera — conventions on top
   │  ├─ rig.ts               180 cm jointed mannequin: forward kinematics, two-bone IK, primitives, surface points
   │  ├─ solve.ts             clip timeline, balance / floor / pin / planted-limb IK, props, the key pose for a picture
   │  ├─ contact.ts           hands, feet, forearms and shins that lie on a floor, box, wall or bar: which, and how
   │  ├─ reach.ts             a hand that lies on the body (self-massage): the arm that gets there, round the trunk
   │  ├─ draw.ts              orthographic camera → painter-sorted SVG paths, floor, shadows, glow, angle gauges, framing
   │  ├─ poses.ts             base postures (stand, supine, quadruped, plank, hang…) and authoring helpers
   │  ├─ scene3d.ts           a solved frame as a 3D scene: human bones (or mannequin shapes), props, glows, shadows
   │  ├─ human/               the 3D human: data.ts ⚙ and nodes.ts ⚙ (written by tools/human) · index.ts (decode,
   │  │                       44 bone matrices from a pose) · skin.ts (where a named place is on the skin, now)
   │  └─ gl/                  renderer.ts (WebGL 1: skinned human, primitives, floor, glow) · driver.ts (clock)
   ├─ data/
   │  ├─ index.ts · dataset.ts (CONTENT_VERSION 0.10.0, mergePacks) · repository.ts · validate.ts · strength.ts
   │  ├─ mix.ts               exercises by what they train, where and with what, several things at once (pure, §4.1)
   │  ├─ gear.ts              what an exercise is done with, in the groups people own it in (pure, §4.2)
   │  ├─ versions.ts          the same movement with other equipment (pure, §4.2)
   │  ├─ train.ts             Train tab: a track level's exercises, a kind's ~40-minute combined session, the Hybrid day
   │  │                       that is next, retest date (pure)
   │  ├─ check.ts             guided check: question walk, scoring with reasons, driver verdicts, plan (pure)
   │  └─ seed/
   │     ├─ anatomy3d/        muscles.ts (forms) · markers.ts (TrP anchors) · zones.ts (zone volumes)
   │     ├─ shoulder/         shoulder complex + shared regions/equipment/red flags (milestone 1, now 3D)
   │     ├─ upper/            head, neck, shoulder girdle, arm, forearm · Front Lever, Muscle-Up
   │     ├─ trunk/            abdominals, back extensors, QL, iliopsoas
   │     ├─ lower/            hip, thigh, lower leg, hip & ankle joints · Pancake & Middle Split
   │     ├─ complete/         jaw & scalp, deep neck, breathing & deep core, hand, pelvic floor, deep hip, deep calf, foot
   │     ├─ strength/         15 strengthening drills + notes for muscles that aren't a strength target
   │     ├─ checks/           guided check: 10 movement questions, 4 non-muscle sources, 11 self-tests
   │     ├─ train/            Train tab: tracks.ts (22 tracks, 3 levels, 3–5 drills each) · hybridTracks.ts (the four Hybrid
   │     │                    days); exercises.ts · upper.ts · lower.ts · mobility.ts · shoulder.ts · hybrid.ts (114
   │     │                    drills); 13 level tests · combined.ts · quick.ts (66 exercises that
   │     │                    train several things at once, slow and fast) · barbell.ts · bands.ts · weights.ts (78 with
   │     │                    equipment; gear.ts: the rules they share)
   │     ├─ versions.ts       which of them are one movement (§4.2)
   │     ├─ sports/           anconeus, plantaris, intercostals, serratus posterior sup./inf., splenius cervicis,
   │     │                    thumb extensors (APL & EPB), subclavius, palmaris longus
   │     └─ demos/            one DemoSpec per drill, by body area (train.ts, trainMore.ts, trainShoulder.ts, hybrid.ts: the
   │                          Train drills; combined.ts; quick.ts; barbell.ts, bands.ts, weights.ts); checks.ts: one per
   │                          movement question and self-test
   ├─ features/
   │  ├─ train/               TrainScreen (continue, programs, routines, skills) · ProgramScreen (a kind's tracks)
   │  │                       · TrackScreen (level test, levels) · trainUi (level dots, rows, pictures of each kind)
   │  ├─ library/             LibraryScreen (the finder, §4.1, and the search)
   │  ├─ exercise/            ExerciseScreen · context (pure: an exercise as part of a plan, or one of what was found)
   │  ├─ skills/ · routines/  SkillScreen · RoutineScreen
   │  ├─ about/               AboutScreen
   │  ├─ body-map/            BodyMapScreen (3D) · BodyMapList (accessible list twin)
   │  ├─ structure-detail/    StructureDetailScreen, components (ReferralMap3DCard, KineticChainGraph, …)
   │  ├─ session/             buildSession (pure: dosage → steps) · SessionScreen (player) · savedSession (pure: leave
   │  │                       and continue) · SavedSessions (the Continue cards on Train)
   │  │                       · sourceTitle (what a session's source is called) · labels (pure: how steps are named)
   │  │                       · weights (pure: the dumbbells and bars there are, what was lifted last time, when to go heavier)
   │  ├─ watch/               cues (pure: what the watch is told, and when) · notifications (cues as notifications, and
   │  │                       their buttons) · heart (pure: messages, curve, rest rule) · sensorLink (pure: finding and
   │  │                       keeping one sensor) · sensor (that, on the real Bluetooth) · WatchPanel · WatchScreen (and
   │  │                       the sheet over a session) · WatchButton
   │  ├─ progress/            ProgressScreen · components (Exercises, Pain, Heart, Levels, History tabs) · progress (pure:
   │  │                       session log → days, series, averages)
   │  ├─ check/               CheckScreen · QuestionCard · PressView (3D) · ResultView · FindCauseCard
   ├─ components/
   │  ├─ anatomy3d/           AnatomyView (gestures, camera, picking) · AnatomySurface (expo-gl)
   │  │                       threeScene (three.js meshes/materials) · ViewerControls (x-ray, presets)
   │  ├─ exercise/            ExerciseDemo (the player: one animation at a time, drag to turn, view presets, freeze
   │  │                       on a step, ½×, full screen) · DemoSurface (its 3D view) · DemoPicture · pictures.ts ⚙
   │  │                       · ExerciseRow · ExerciseGuide · AddToRoutine (which routine, when there are several) · AssessmentCard
   │  ├─ charts/              TimeChart (react-native-svg: lines, dots, read-out, tap and slide), Sparkline, Legend
   │  │                       · scale (pure: ticks, scales, paths)
   │  ├─ safety/ · ui/        SafetyCard · primitives, PageHeader (a tab's title, a page's back bar and title)
   ├─ store/useUserStore.ts   Zustand + AsyncStorage (favourites, history, routines, finished sessions, checks,
   │                          Train levels over time) · history.ts (pure: what is kept, and how much) · migrate.ts
   │                          (pure: any saved version → current) · useSavedSessions.ts (sessions left before the end)
   │                          · useWatchSettings.ts (buzz, sensor, rest limit)
   ├─ theme/                  palette.json (single source) + semantic.ts
   └─ lib/                    format, navigation, haptics, cx, useBackPress (Android's Back and edge swipe),
                              report (crash/error reporting via expo-observe), appInfo (version and build number),
                              heartRateSensor (the native module and its permission), useNow,
                              framePace (no more 3D frames than the phone can draw)
```

**Rules:** routes are one-line re-exports; features own their screens; `components/` never imports from
`features/`; only `data/index.ts` is imported by UI; **only `components/anatomy3d/threeScene.ts` and
`AnatomySurface.tsx` touch three.js;** `src/demo` is drawn only by `ExerciseDemo.tsx` and `DemoSurface.tsx`.

---

## 3. Navigation flow

```mermaid
flowchart TD
  subgraph Tabs["Bottom tabs"]
    TR["Train  /"]
    EX["Exercises  /exercises"]
    MAP["Body  /body"]
    G["Progress  /progress"]
  end
  D["Muscle / joint<br/>/structure/[id]?trp="]
  E["Exercise<br/>/exercise/[id]?from="]
  P["Guided session<br/>/session/[id]"]
  C["Find your cause<br/>/check/[id]?view="]
  PR["Program<br/>/program/[kind]"]
  K["Track<br/>/track/[id]"]
  SK["Skill<br/>/skill/[id]"]
  RT["Routine<br/>/routine/[id]"]

  TR -- "Flexibility · Isometric · Strength" --> PR --> K
  TR --> SK
  TR --> RT
  TR -- "▶ continue · today's session (tk_…)" --> P
  K -- "Start level (tr_…)" --> P
  SK -- "Start prehab (sk_…)" --> P
  RT -- "Start (rt_…)" --> P
  K -- "row" --> E
  SK -- "row" --> E
  RT -- "row" --> E
  EX -- "row" --> E
  EX -- "search: muscle" --> D
  EX -- "search: pain area" --> MAP
  E -- "Start (ex_…)" --> P
  E -- "muscles it works" --> D
  MAP -- "tap a muscle · a source of the pain" --> D
  D -- "⤢ on the body" --> MAP
  D -- "Strengthen (st_…)" --> P
  D -- "chain hopping" --> D
  D -- "Find your cause" --> C
  MAP -- "pain area: find the source" --> C
  C -- "Start your plan (ck_…)" --> P
  P -- "See your progress" --> G
  G -- "a track's level graph" --> K
```

- **Tabs answer four questions:** what do I do now (*Train*), how is it done (*Exercises*), what hurts and why
  (*Body*), is it working (*Progress*). Everything else is a page of its own on the root stack, with one level of
  Back: nothing unfolds inside a list.
- **Every jump goes through `src/lib/navigation.ts`.** From a stacked page a tab is opened with `router.dismissTo`,
  never `navigate`: in Expo Router 57 that would push a second set of tabs, and a second 3D body, on top of the first.
  The browser tests fail on it, and the device test counts the tab bars.
- **An exercise knows the plan it was opened from** (`from`, `features/exercise/context.ts`): `tr_flex_pike~2` (level 2
  of a track), `sk_…`, `rt_…`. Its page shows the dose and the note it has there, and its session's ID carries it
  (`ex_flex_seated_pike~tr_flex_pike~2`), so the player and the history do too.

| Route | Params | Notes |
|---|---|---|
| `/` | — | Train: a session to continue, today's session of each kind, routines, skills |
| `/exercises` | — | exercises by what they train and where, several choices at once; the search (exercises, muscles, pain areas, tracks, skills) |
| `/body` | `zone?` · `structure?` · `trp?` · `at?` | the 3D body; `zone` opens Mode A on that zone, `structure` opens Mode B. In-app links add a fresh `at`, so repeating a link re-selects |
| `/progress` | `at?` | graphs and history; a fresh `at` (from a finished session) opens the graphs |
| `/program/[kind]` | `flexibility` · `isometric` · `strength` | that kind's tracks and today's session |
| `/track/[id]` | `tr_…` | level test, levels, Start |
| `/skill/[id]` · `/routine/[id]` | `sk_…` · `rt_…` | the prehab or the routine, exercise by exercise |
| `/exercise/[id]` | `ex_…`, `from?` | one exercise, with the plan's dose when `from` names one |
| `/structure/[id]` | `mus_…`/`jnt_…`, `trp?` | pushable repeatedly; a muscle opens on *Pain* when the link names a trigger point, otherwise on *Strengthen*; a joint on *Mobility* |
| `/session/[id]` | routine `rt_…`, skill `sk_…`, a muscle's Strengthen `st_<id>`, a check plan `ck_<subject>`, a Train track `tr_…` (at your level, else 1), a Train kind `tk_<kind>` (every track you have a level for) or one exercise `ex_…`; `resume=1` continues a saved session without asking | Back never closes it without asking (iOS: swipe-back disabled; Android: `useBackPress`) |
| `/check/[id]` | muscle/joint (`mus_…`/`jnt_…`) or pain zone (`pz_…`), `view=result` | `view=result` reopens the saved result |
| `/watch` · `/about` | — | a running session shows the watch panel as a sheet (a window of its own, so the session's 3D view stays untouched) |

---

## 4. Data model

```mermaid
erDiagram
  BodyRegion ||--o{ Structure : groups
  BodyRegion ||--o{ PainZone : groups
  Structure ||--|| Model3D : "3D forms (anchors)"
  Structure ||--o{ TriggerPoint : "has (muscles only)"
  TriggerPoint ||--|| SurfaceAnchor : "X on the body"
  PainZone ||--o{ ZoneVolume : "3D extent"
  TriggerPoint }o--o{ PainZone : "refers to (essential | spillover)"
  Structure ||--o{ KineticLink : "cause / effect"
  KineticLink }o--o{ Exercise : "fixed by"
  KineticLink }o--o{ Assessment : "checked by"
  Exercise }o--o{ TriggerPoint : "releases"
  CalisthenicsSkill }o--o{ Structure : "stabilisers · restrictions · demands"
  CalisthenicsSkill }o--o{ Exercise : "routine blocks"
  RedFlag }o--o{ BodyRegion : "applies to"
  ProvocationTest }o--o{ PainZone : "asked for"
  ProvocationTest }o--o{ Structure : "points to / against"
  ProvocationTest }o--o{ Condition : "points to"
  ProvocationTest }o--o{ Assessment : "answers (same movement)"
  Condition }o--o{ Exercise : "calm it down"
  TrainingTrack ||--|| Assessment : "level test"
  TrainingTrack ||--|{ TrackLevel : "levels 1–3"
  TrackLevel }o--o{ Exercise : "exercises (dose override)"
  TrainingTrack }o--o{ CalisthenicsSkill : "builds toward"
```

Key decisions (unchanged from milestone 1 unless marked **new**):

- **Template-literal IDs** (`mus_…`, `trp_…`, `pz_…`) — passing a pain-zone ID where a structure ID is expected is a
  compile error.
- **`Structure = Muscle | Joint`**, **`KineticLink`** as a directed cause → effect edge with mechanism, strength,
  evidence and references; **`FunctionalPartner`** for synergists/antagonists.
- **New — spelling-tolerant search** (`repository.search`): exact, prefix, word-prefix and substring matches over names, aliases, Latin
  names and pain-zone search terms. Only when none match does a spelling-tolerant pass run (edit distance with
  transpositions, 1–3 typos by query length, also against the start of each word while typing); those hits are
  flagged `fuzzy` and the screen labels them as closest matches.
- **New — guided-check content** (`seed/checks/`): a `ProvocationTest` is a movement or resisted hold with answer
  *options*; each option carries `points` (±1–3 toward a structure or a `Condition`), may `stop` the check on a red
  flag, and may `answer` a self-test that is the same movement. A `Condition` is a non-muscle source (cuff tendon, AC
  joint, lower neck, stiff shoulder) with advice, when to see a clinician and, if needed, `assessFirst`. Every kinetic
  link lists its own most specific self-test **first** (the check uses the first; shared tests only break ties).
- **New — Train tracks** (`seed/train/`): a `TrainingTrack` (`tr_…`, kind `hybrid` · `flexibility` · `isometric` ·
  `strength`) has a level test (an `Assessment` plus a question with exactly one answer per level), three
  `TrackLevel`s (name, goal, `RoutineEntry` exercises with optional dose overrides, when to move up), the skills it
  builds toward and a retest interval. `validate:data` checks references, levels 1–3 in order, one answer per level,
  no exercise twice in a level, and warns when a level's exercise loads none of the track's structures.
- **New — training days** (`seed/train/hybridTracks.ts`): the tracks of kind `hybrid` are days that take turns instead
  of running together. Their `RoutineEntry`s carry a `block` letter: neighbours with the same one are done in turns —
  two are a superset, three or more a circuit — and a letter that starts with W only warms up. Every entry of a day has
  one, no letter comes back after another, and release work has none (sessions do it first); `validate:data` checks all
  three. A session of such a day keeps the order on its page, warm-up first, where other plans sort by category. The program is this app's own. How a day is put together — weights with bodyweight
  strength and conditioning, few exercises for 3 sets of 8–15, power first, the core in every session, 30-second
  stations — follows what hybrid-training coaches say about their own training in public; no coach's plan, name or
  footage is used.
- **New — how a dose is done:** `HoldDosage.moving` is timed work instead of a hold (30 s of burpees). On a strength
  exercise, `weight` (`each` of a pair, or `one`) makes sessions ask for the dumbbell, `bar` for a barbell with its
  plates; `validate:data` wants one wherever there is such a weight, and nowhere else.
- **New — other names:** `aliases` are names people look for an exercise by (“shoulder press”). Only the search knows
  them.
- **New — what an exercise trains:** `category` is what a session does with it (release → mobility → strength);
  `trains` is everything it is good for, the main thing first: `strength` · `mobility` · `stability` · `power` ·
  `cardio` (`release` comes from the category, §4.1). Power and cardio, and exercises marked `drill: false` (whole-body moves
  like the get-up), are never offered as a drill to rebuild one weak or sore muscle (§7.1); those marked `drill: 'gear'`
  only when their equipment was chosen there. `prerequisite` says what to be able to do before an advanced one.
- **Mode A ranking:** `score = 100·[any essential] + Σ(essential 10 | spillover 4) × (common 1 | occasional 0.6) + 1·[full coverage]`.
- **New — 3D geometry is anchors, authored for the body's right side.** A `SurfaceAnchor` is
  `{ seg, s, deg, depth? }`: segment of the mannequin, position along it (0 → 1), angle around it (0 front ·
  90 lateral/right · 180 back · 270 medial) and an optional depth (negative = buried). A muscle is a list of
  `Form3D`s:
  - `strap` — a ribbon along a path (biceps, sartorius, hamstrings…) with width/thickness profiles
  - `sheet` — a ruled sheet from an origin line to an insertion line (pec major, lats, deltoid, glutes…), with an
    optional `bridge` where it leaves the body (armpit folds)
  - `blob` — an ellipsoid (joints, suboccipitals); `column` — a row of blocks (vertebrae)
  `stackOrder` decides who lies on top within a layer (trapezius over rhomboids, gastrocnemius over soleus).
- **New — zones are volumes** (spheres/capsules on the surface). They drive the heat map and the tap → zone lookup.
  Taps on the left side are mirrored, so every zone is authored once.

### 4.1 Finding an exercise by what it combines (`data/mix.ts`)

- **A choice is a `Mix`:** any number of qualities (`trains`), parts of the body and equipment (`gear`). One exercise has
  to have **all** of it: this is a search for a movement that does both, not for a list with some of each. *Bands +
  Barbell* is a barbell lift with a band on the bar.
- **Parts are how people train, not the atlas's regions** (`partsOf`): back, core, shoulders, chest, arms, hips, legs,
  calves, forearms, neck — from the exercise's target muscles, the first one's part first. A few muscles count where
  they are trained: the lats and teres major are the back (and the shoulders, for range), the upper trapezius the
  shoulders in a press and the neck under a ball, the quadratus lumborum back and core.
- **Best first** (`find`): how far down its own list each chosen thing is, plus what else it trains. An exercise that
  is mainly for the back beats one where the back only helps. What needs more equipment than was chosen comes later, and
  of two equals the one that needs less comes first; routines and pairs avoid equipment nobody asked for.
- **`counts`** is what each button would leave; the screen dims a zero, so a selection never ends in an empty list.
- **In turns** (`turns`): pressing on a sore spot and working hard can't be one movement, so *Release* with Strength,
  Stability, Power or Cardio finds nothing by itself. Then it is pairs: for every muscle that a release is for, the
  best exercise that works the same one (among its first three), an exercise used before costing three more. The
  closest pairs come first, and both halves are for the parts chosen. Releases that move the joint under the pressure —
  `pin_and_move`, `segmental_mobilization`, or `pins: true` on a roller held still for it — also train mobility.
- **`groups`** is the list as the tab shows it: what was found; or the pairs under their muscles; or, with only parts or
  equipment chosen, everything for them by the main thing it trains. Every row passes its place on (`mixContext`:
  `mx_strength.mobility~back~bands~4`), and the exercise page makes the same list again from it (`seriesIn`): that is how its
  bar knows the next one. Going on changes the exercise in the page's state, not the route, and the demo isn't
  remounted, so the one 3D view stays and Back leads to the list from any of them.
- **`routine`** picks up to six: the best match, minus what is already in — each exercise costs two more for every one
  picked before it that also works the same other part — with exercises that only appear at a track's third level
  costing three more, and those with a `prerequisite` last of all. `makeRoutine` (store) saves it under the title of
  the choice; of pairs it takes three whole ones, from different parts;
  the same six again are the same routine, others under that title get a number. Such routines never become
  the list that *Add to routine* fills by itself (`activeRoutineId`, “My Prehab”).
- **Typed** (`mixFromText`): a search made only of these words (“stability with back”, “mob str”) is a `Mix` too. With two or
  more things named its answer comes first, otherwise after what has the word in its name.

### 4.2 With what: equipment and versions (`data/gear.ts`, `data/versions.ts`)

- **Groups, not items.** `gearOf` sorts what an exercise can't do without into eight groups people own things in: *No
  equipment · Bands · Dumbbells · Barbell · Pull-up bar · Dip bars · Bench · Ball & roller*. A light tube, a long loop and
  a short loop are all bands; a wall, a towel, a strap or a broomstick is at hand anywhere and counts as nothing, and so does
  what an exercise marks `optional`.
- **Versions** (`seed/versions.ts`): a family is one movement with its versions in the order they are shown, each with a
  label that says what it is done with (*Band helps*, *Barbell + band*). An exercise is in one family at most;
  `validate:data` compares every label with what its exercise needs. The page shows the family as *Do it with* and
  changes the exercise in its state, like the bar at the bottom: the 3D view stays, Back leads where it did, and the next
  one of a list is still next.
- **A band on a lift** (`banded`, `seed/train/gear.ts`) is its exercise with a band added to the equipment and its own text and dose: it
  can't drift from the lift it belongs to in what it works or how its weight is logged.

---

## 5. The 3D pipeline

**On device (`AnatomySurface`).** The GL context arriving after the view unmounted builds nothing; a recreated
context (Android after backgrounding) retires the old scene first; the draw loop stops while the screen is
hidden and restarts on return; dispose never throws. A failure in setup or drawing is caught: the view shows the
reason, `onUnavailable` fires, and the Body tab switches to its list with a "Try 3D again" button (which
remounts the view). Render time is sampled every ~2 s (`onPerf`, and logged in development) — the numbers to
collect on a real phone before any renderer change (scene splitting, MSAA, pixel ratio). Hermes lacks
`FinalizationRegistry` / `WeakRef`, which three.js uses: `src/lib/polyfills.ts` provides inert stand-ins and is
imported before three.

**In step with the phone (`lib/framePace.ts`, both 3D views).** expo-gl takes a frame at once and draws it later on a
thread of its own, everything that has piled up in one go; nothing tells JavaScript that it is late. On a phone whose
GPU needs longer for a frame than JavaScript for the next, the pile grows by the same factor every time: the picture
stops for seconds, and Android's main thread, which has to wait for that thread when the view goes away
(`GLContext.destroy`), stands still — 30 s after 15 s of a demo on the emulator, 2 minutes after 35 s. `FramePace` waits
for the last frame (`gl.flushEXP()`) at the start and then every 20 frames, and gives a phone that is late the time it
needs: one frame on its way at most. A phone that keeps up draws exactly as many frames as before. `check:3d` plays it on
made-up phones, fast, slow, and changing.

```
 anchors (data)  ──▶  body.ts + forms.ts + drape.ts  ──▶  meshes ──┐
 TrP anchors     ──▶  ray-cast inward onto the TrP's own muscle ───┼─▶ AnatomyBundle ──pack──▶ generated/scene.ts
 zone volumes    ──▶  resolved capsules ───────────────────────────┘                          (shipped, ~820 KB)
                                                                                                    │ unpack (~40 ms V8)
 screen intent (highlights · heat · markers · x-ray) ──▶ drawState.ts ──▶ PartState per mesh ◀──────┘
                                                                     │
                                ┌────────────────────────────────────┴──────────────────────┐
                        device: threeScene.ts (three.js RawShaderMaterial)       CI: verify/render3d (raw WebGL2)
                                └──────────────── same GLSL (shaders.ts) ───────────────────┘
```

- **Why generated, not built on device:** building the scene takes ~0.2 s in V8 but seconds in Hermes. The
  build script packs it (Int16 positions at 0.01 cm, Int8 normals, loft topology instead of indices) into a TS
  module. `runtime.ts` checks a hash of everything the scene depends on; on mismatch (you edited content but
  didn't regenerate) it rebuilds at runtime and warns in dev, and `validate:data` fails in CI.
- **Layering:** deep forms are built first and stamp their height into a per-segment height field; superficial
  forms drape over it. Buried forms (psoas, subscapularis) float inside the body and appear in x-ray.
- **Rendering:** one mesh + `RawShaderMaterial` per structure and side (~200 draw calls, ~181k triangles), in a
  realistic material: red-brown muscle with two-frequency fibre bundles across the fibres (faded with distance),
  white glossy tendon ends, wrapped ("soft tissue") diffuse with a little warm scatter, a wet specular sheen, rim
  and back light, ivory bone. **Baked shading:** at build time a BVH over every triangle casts 16 hemisphere rays
  per vertex (`shading.ts`), so crevices between muscles darken; the occlusion and the tendon amount (where a form
  thins near its ends) are packed as two bytes into uv.y and decoded in the vertex shader — no extra vertex
  attribute, same shipped format. Referred pain is **emissive and pulsing** on top of the anatomy (essential =
  solid glow, spillover = glowing stipple, Travell & Simons convention), so it never reads as muscle colour; the
  selected structure keeps its colour with an indigo rim; everything else darkens and desaturates.
- **Draw on demand:** the GL loop asks `AnatomyView` for a frame; idle scenes draw nothing, heat pulses at ~30 fps,
  hidden screens don't draw.
- **Picking** is pure TS: marker hit-test in screen space (24 px), then a ray against visible meshes
  (AABB-sorted Möller–Trumbore). Mode A resolves the hit point to the nearest zone; Mode B to the structure,
  and a Mode B tap that lands on skin between thin muscles takes the nearest muscle within a fingertip
  (two rings of 8 rays at 10 and 20 px). The same ray then lists what lies **under the tap**
  (`structuresBeneath`: structures of a deeper layer it enters within 8 cm, same side) — the Explore card offers
  them as *Under it here* chips, so a tap on the trapezius leads to the supraspinatus without guessing the x-ray
  depth. Same-layer neighbours that merely overlap at their borders are left out.
- **Camera:** orbit (yaw, pitch, distance, target) with exponential easing. Focus targets (structure + its
  referral zones, zone + its trigger points, single TrP) are framed above any bottom card (`bottomInset`).
  A structure is viewed from the side its X's face, turned halfway toward its referral zones when they are
  less than 100° round the limb (calf X's → arch of the foot); zones on the far side never hide the X's.
  Surfaces facing the floor (the sole) are viewed from below and the crown from above. Any x-ray depth turns the
  skin to glass, so muscles lying just under it show in Middle as well as Deep.
- **GPU memory:** each GL view holds a 4× MSAA framebuffer (tens of MB). The Body tab keeps one view alive
  (its list mode is an opaque layer on top, so switching back is instant); detail screens mount theirs only
  while focused, so chain hopping (detail → detail → …) never stacks GL contexts.
- **Gestures:** RN `PanResponder` (no extra native module): 1 finger orbits, 2 fingers pinch-zoom and slide along
  the body, tap picks, double-tap re-frames. In the detail card only horizontal drags spin, so the page still
  scrolls.

### 5.1 Importing a realistic atlas (Z-Anatomy)

```
 Z-Anatomy .blend ──export_blend.py (Blender)──▶ objects.json + geometry.bin ──import-atlas.ts──▶ atlas.bin
   muscles, tendons, bones, joints               cm · Y up · decimated            names → structures      │
                                                                                  skeleton → segments      │
 generated/atlas.ts (require(atlas.bin)) ◀─────────────────────────────────────── markers, zones, shading ─┘
        │ runtime.loadAnatomyAsync(): expo-asset + expo-file-system → decodeAtlas() → same AnatomyBundle
```

- **Matching by name** (`atlas/names.ts`): names are split into words, side markers (".r", "Left …") and filler
  dropped, and each structure lists word sets that must all appear ("teres + minor"; "extensor + carpi +
  radialis*"); hand and foot muscles with the same name are told apart by position. A single trapezius object is
  split into upper / middle / lower by height along the torso; a paired muscle modelled as one object is cut at the
  midline; joints map to their bones or capsule (talus → ankle, vertebrae → spine). Nerves, vessels, organs and
  skin are skipped; unmatched muscles, tendons, ligaments and all bones stay as non-interactive **context** that
  still peels away with the x-ray depth.
- **Orientation:** Z-up/Y-up, units (m/dm/mm → cm) and facing are detected (front muscles must be at +z; named
  right-side objects must sit at −x) and fixed; feet to y = 0, trunk centred.
- **Segments from the skeleton** (`atlas/frames.ts`): joint centres from the ends of the long bones (humerus,
  radius + ulna, femur, tibia + fibula), the hand to the fingertips, the foot from the back of the calcaneus to the
  toes, the trunk from C7 to the iliac crest through the middle of the body, the head from the skull and mandible.
  A segment whose bones are missing uses the built-in axis scaled to the atlas height.
- **Trigger points and pain zones carry over unchanged:** each (segment, s, deg) address is evaluated on the
  built-in body, re-expressed in that segment's front / side / along coordinates and placed in the atlas frame;
  trigger points are then cast onto **their own muscle's** mesh (along the carried normal, then toward the axis,
  then the closest point), and zone ends snap to the nearest atlas surface.
- **File:** `atlas.bin` — ASCII JSON header (meshes, markers, zones, credit, content hash) + 4-byte aligned
  sections: Int16 positions (0.01 cm), Int8 normals, Int16 fibre coordinate, Uint16 packed shading, Uint16/32
  indices (~13 B per vertex). Fibre direction comes from each muscle's principal axis. The credit line is shown
  on the About page (CC BY-SA attribution).
- **Safety nets:** `validate:data` fails when the content changed after the import; the app falls back to the
  built-in body if the file can't be read; `check:atlas` runs the whole pipeline on a synthetic atlas (the built-in
  body exported in Blender axes with Z-Anatomy-style names and a stand-in skeleton).

---

## 6. Exercise demos

```
 DemoSpec (data)          prepareClip()                        frameAt(t)                         drawFrame()
 key poses · props ──▶ flatten poses, solve key 0 ──▶ interpolate (eased) · balance ──▶ primitives → SVG paths
 focus · camera        (pin target, planted limbs,     floor/hang · pin · IK locks     painter order · floor ·
                        fixed props: walls, benches)    · self-massage reaches · props  shadows · glow · framing
```

- **A pose is anatomy, not coordinates:** hip/shoulder flexion-abduction-rotation (plus the shoulder's plane of
  elevation and scapular protraction/elevation), elbow, forearm rotation, wrist, knee, ankle, toes, spine and neck
  segments, jaw, breath, grip, finger spread and thumb. Sign conventions are documented at the top of
  `src/demo/types.ts`; base postures (`stand`, `supine`, `quadruped`, `plank`, `hang`, `sideLyingL`…) live in
  `poses.ts`, so most demos are 2–5 short keys.
- **The solver places the body:** `balance` tilts the root until two contact groups touch (plank: hands + toes;
  lying on a roller: forearms + roller; Copenhagen: forearm on the floor, knee on the bench 44 cm up), with an
  Illinois root-finder (a handful of evaluations). `support`/`supportY` puts chosen parts on the floor or a bench,
  `hang` holds the hands on a bar, `pin` keeps a point where the first key put it (the ball against the wall, the
  roller under the thigh while the body rolls over it), `lock` keeps hands/feet planted with two-bone IK, and
  `reachR/L` sends a hand to a point on the body for self-massage.
- **Contacts are solved on the drawn skin** (`contact.ts`, `human/skin.ts`), not on the simple shapes inside it. A
  hand, foot, forearm or shin within a few centimetres of a floor, box, wall or bar is laid flat on it (`free` turns
  that off, `rest` asks for it from farther away); between two keys it stays where it is planted, or lifts, travels
  and lands. What isn't in contact is kept clear of the floor (`clearFloor`, `clearElbow`).
- **Hands on the body** (`reach.ts`): the palm, fingers, thumb, back or fist (`tool`, with `grip` for the curl) lies on
  the skin at that place, the elbow on the side `elbow` names, the forearm turned as far as a forearm turns, and the
  arm round the trunk instead of through it. `shoulderWay` swings the elbow forward when the shoulder would have to go
  farther behind the chest than one can.
- **Off the floor:** `air` on a key is a jump: the body is that many centimetres above its support there, and gets there
  and back on a real arc — nothing but gravity between the key before (take-off) and after (landing). `lift` does the same for the first group of the first
  `balance` alone (the hands in an explosive push-up). Nothing rests on anything at such a key; what takes off lets go
  within its first 2.5 cm instead of halfway.
- **Changing support:** `pin` on a key says what stays in place on the way into it (a burpee: the hands while the feet
  jump back, the toes for the push-up, the feet for the jump). `off` names hands or feet that are in the air at a key
  although close to the floor: the ones that step in a crawl or a walk-out. Every move starts from where the one before left the
  body. If what is pinned rests on the floor at both ends of the move it also carries the body, so a foot that swings
  past gives way instead of lifting everything (`Moment.pin.bears`), and a hand or foot that hardly moves between two keys is held on its spot
  for that move (`Clip.stays`) — what `Clip.spots` does for demos that rest on the same things all along.
- **Steps to stop at** (`stepKeys`): the player's *Step 1…n* are the keys; in a demo with more than nine they are the
  ends of the things it says, without the positions it only comes back through (the get-up's 18 moves are 7 steps).
- **Bars and bands:** a `barbell` lies in the hands or on the back, its plates are discs; a `landmine` is one that turns
  round a spot on the floor, so its end moves on a circle. A `band` runs through any points (`via`): parts of the body,
  a place on a bar (`{ on, at }`), a fixed spot; a long loop has two strands (`wide`), a short one or a belt goes round the
  skin of one or both legs (`cuff`). What holds the other end is drawn too: a `post`, or a heavy dumbbell on the floor
  (`anchor`). The pictures in lists are framed without the bands, or the body would get small.
- **Dumbbells:** `heavy` ones have hexagonal heads (three boxes each) and can stand on the floor, named by `id` in
  `support` or `balance` (the renegade row's plank stands on two of them). `goblet` is one dumbbell in both hands,
  hanging from its top head or level from palm to palm.
- **Planted palms:** fingers point forward in planks, push-ups and handstands. In angles that is `PALM_DOWN`
  (`rot −35, pron 140`, `poses.ts`): turning the palm down is mostly the forearm's work, some of it the shoulder's.
- **The drawn figure is plain SVG** (shown where there is no 3D): spheres, tapered capsules (two circles + outer tangents) and ellipsoids project
  exactly under an orthographic camera, so each body part is one `<Path>`; near limbs are lighter than far ones,
  parts are painter-sorted (props pressed into a part go just behind or in front of it; a table top hides what is
  under it), and the target area glows in the drill's colour (red release · green mobility · cyan stability).
  Close-ups get jointed fingers and an opening mouth; the floor, a 30 cm grid and contact shadows ground the figure.
- **Volume:** one light from above-left. A capsule gets a linear gradient across its axis (a cylinder profile:
  shadowed edge, lit band, rim); spheres and ellipsoids a radial one (an ellipsoid's is stretched along its projected
  axes with a gradient transform). Each `DrawItem` carries its `grad`; `ExerciseDemo` and `svgItems()` (sheets, tests)
  turn them into `<Defs>` with ids unique per player. `drawFrame(…, { shade: false })` gives flat fills.
- **Head:** hair, ears and eyes on the skull ellipsoid and a tucked jaw, so a turn or tilt of the head reads at once.
- **Back:** the shoulder blades are drawn as plates on the ribcage, placed in the thorax's cylindrical frame
  (height along the trunk × angle around it) and moved with the arm — upward rotation ≈ 0.4 × (elevation − 25°), up to
  58° (scapulohumeral rhythm), plus the pose's protraction and elevation. `wing` (cm, drawing only) lifts the medial
  border and turns the plate amber: the failing result of the serratus and blade-control tests. A dotted line marks
  the spine.
- **Arrows:** `arrows` on a DemoSpec — at a surface point or a joint, a direction in the world, thorax, pelvis or head
  frame, `push` (arrow into the point) or `pull` (out of it), a tone, and the keys during which they show (faded in and
  out). An arrow pointing at the camera gets a ring so it never vanishes.
- **Ghost:** `ghost: k` draws key *k*'s pose as a faint outline under the moving figure — the start of a range test.
- **Camera:** `drawFrame(…, { cam })` and `frameView(clip, aspect, cam)` override the demo's own yaw/elevation; the
  view box is still sampled over the whole loop (cached per drill, aspect and angle), so turning never makes the
  framing jump.
- **Playback:** `ExerciseDemo` runs at ~30 fps (one solve + ~63 paths and ~53 gradients a frame; 0.76 ms in V8,
  measured over all 130 demos). Only one demo animates at a time, nothing animates on unfocused screens, and *Reduce
  motion* shows a still with a play button. Clips and view boxes are cached per drill.
- **Controls** (`controls`): `none` (small previews: tap to play/pause), `compact` (the session player: + drag to
  turn, Reset) and `full` (drill cards and the check: + *Front · Side · Back · Top*, **Step 1…n** — pauses and jumps to
  that key — **½×**, and full screen in an RN `Modal` sized to fill the screen; closing it hands playback back). The
  drag is a `PanResponder` on the drawing that only claims mostly-horizontal moves (> 8 px), never blocks the native
  responder (vertical drags keep scrolling the page), and swallows the tap that ends a drag. Mirrored (left-side)
  demos turn the same way the finger moves.
- **If it stutters on a low-end Android:** the 53 gradients a frame are the likely cost — set `SHADE = false` at the
  top of `ExerciseDemo.tsx` (flat fills, as before), or drop the loop to 20 fps.
- **Angle gauges:** `gauges` on a DemoSpec draw shaded bands of a limb's range behind the body, centred on the
  shoulder or hip and turned with the trunk, using the same rotation the rig applies to the limb (checked: the arm and
  the gauge agree exactly). The side raise shades the painful arc (60–120°, red) and the top of the lift (amber); the
  straight-leg raise and wall flexion shade their pass zones in green.
- **Check demos:** `demos/checks.ts` holds one demo per movement question and self-test (`demoFor(id)` looks in
  both maps); a test that is the same movement as a drill reuses the drill's demo with the test's own cues.
- **QA:** `check:demos` measures the *drawn* body — the skin, bent as the phone bends it — over the whole loop of every
  demo: how deep it is in the floor, a ball, a roller, a bench or a wall, or how far it floats above one (a jump's height taken
  off); a bar or dumbbell inside the trunk, the head or a leg, a band that goes through the body, a barbell held askew, a
  landmine whose end leaves its circle; whether what
  is planted stays put and which way its fingers point; hands inside the trunk or the head; how far behind the chest an
  arm points and a wrist bends; the speed of every part and jolts from one frame to the next (power and conditioning
  drills have limits of their own, `FAST`); a jump that stops in the air; missing focus, over-long
  cues, arrows and ghosts on keys the demo doesn't have; pictures that are missing or out of date. Limits are in
  `LIMIT` (warning, error), the few exercises that are meant to go past one are named beside it. `npm run demo:sheets`
  draws contact sheets of the key poses.
- **Authoring with a tilted body:** root `pitch` tips the pelvis and swings the legs with it, so legs that must stay
  put get the pitch added back: a seated fold keeps the legs flat with hip flexion = 90 + pitch, a standing fold
  keeps them vertical with hip flexion = pitch, and `flatDorsi(knee, hip, pitch)` (= knee − hip + pitch) keeps a
  foot flat. A back shin stays on the floor with knee = 90 + its thigh angle. Long slides are split into keys
  (split slides: 0 · 0.35 · 0.7 · 1) because angle interpolation between far-apart keys lifts the hips mid-way.

### 6.1 The 3D demo: a skinned human

- **Where it runs:** the demo player (`ExerciseDemo`) shows the *playing* demo in 3D on an expo-gl `GLView`
  (`DemoSurface.tsx`); one 3D view at a time (the last demo started holds it). Until the view is up, the player shows the
  exercise's picture (§6.2), which has the same framing. Any GL failure turns 3D off for the session, reports it
  (`reportError`) and falls back to SVG; full screen and *Reduce motion* stay SVG. The web preview and its browser test draw the same renderer on a canvas.
- **Same solver, new surface:** `scene3d()` takes the solved frame and builds the human's 44 bone matrices
  (`humanBones`), the props (walls, bars, boxes, bands), the shoulder blades (only in demos that are about them — `BLADES`
  in `seed/demos/index.ts` — drawn as if seen through the skin), gauges, arrows and the ghost, the glowing target areas (ellipsoids on the skin) and the
  floor's contact shadows (from the mannequin's primitives). `renderer.ts` is plain WebGL 1 / GLSL ES 1.00: linear-
  blend skinning in the vertex shader (4 bones a vertex, three `vec4` rows per bone: 132 of the 256 a phone's GPU must offer in OpenGL ES 3), lighting with a warm key, cool
  fill, blue rim and a little warm light past the terminator on skin; shorts, hairline, brows and lips are
  per-vertex distance channels, so each edge is a clean line through the triangles; eyes get an iris from the angle
  to the gaze. Motion between keys is a cubic curve: stops ease in and out, passing keys keep their speed.
- **The body** (`src/demo/human/data.ts`, ~0.6 MB of base64, decoded once): MakeHuman's base mesh (CC0 1.0) with its
  macro targets for a lean young man, 13 500 vertices, 27 000 triangles. `tools/human/build_human.py` fits it once to
  the rig's rest pose (`tools/human/rig-rest.ts`): scales it to 180 cm, moves the shoulders and hips onto the rig's
  joints with their skin weights, gives each rig segment a bind frame from MakeHuman's joints (origin, orientation,
  stretch along the bone to the rig's length), and sums MakeHuman's 163 bone weights into 44 segments — the rig's
  own, a half-twist forearm (pronation spread along it), an upper arm in two halves (the shoulder's half takes half the
  arm's turn, or the skin wrings shut like a sweet wrapper overhead), a shoulder cap that follows part of the arm's lift,
  fingers curling at two joints and the thumb folding with the grip, and toes. Rebuild instructions are at the top
  of the script.
- **Places on the skin** (`human/nodes.ts` ⚙, `skin.ts`): every named place (*the forearm, a third of the way down, at
  the front*) is a triangle of the mesh and a point in it, so a ball, a hand or a glow stays on that bit of skin
  however the body bends, and the solver can ask how low or how far out the skin is.
- **After changing the body or the rig:** `build_human.py`, then `tools/human/skin-nodes.ts` (the commands are at the
  top of both), then the pictures.

### 6.2 Pictures of the demos

`node tools/pictures/render.mjs [ids]` draws every demo with the app's own renderer in a headless Chrome, at the moment
that shows it best (`stillTime`: the key farthest from the first, or the spec's `still`): once in the player's framing,
once closer for the rows. It writes `assets/demos/{still,thumb}/*.webp`, `src/components/exercise/pictures.ts` (the
`require`s) and `assets/demos/keys.json`, a short key of what each picture shows — pose, camera, props, glow. When a demo
changes, `check:demos` finds that the key no longer fits and names the pictures to draw again. All 401 take about two
minutes and 3.8 MB.

## 7. Guided session player

- `buildSession(items)` (pure) turns routine items into steps: every spot or set, each side (right, then left,
  with a 5 s switch), rests between sets (`restSec`, else 20 s mobility · 45 s stability), 6 s to move the ball
  between release spots and 15 s to get ready between drills. Ranges resolve to their lower bound — the minimum
  effective dose — and the player offers **+15 s**. Repeated short holds (e.g. 6 × 3 s lift-offs) become a
  hold/relax cycle with a rep counter.
- **In turns.** Neighbours with the same `block` are done a set of each at a time (`blocksOf`), an exercise with fewer
  sets dropping out. A superset gives 15 s to change over and rests after its second exercise; a circuit rests after
  every station (`restSec`, at least 10 s), and the rest also comes before the next block. So each exercise's dose keeps
  the rest it needs when it is done alone, from its page or in a routine. Each step knows its place (`turn`) and counts
  rounds instead of sets in a circuit: *Set 2 of 3 · Superset 1 of 2*, *Round 2 of 3 · Station 4 of 5* (`labels.ts`).
  What a plan says about an exercise ("Easy: a brisk march is enough to get warm.") stands under its dose in the player
  too. Plans without blocks are built exactly as before.
- **Weights** (`weights.ts`, pure): an exercise with `weight` shows *Each dumbbell − 12 kg +* or *Bar + plates − 42.5 kg
  +*, stepping through the weights dumbbells come in, or up from the empty 20 kg bar with a small plate on each side (held down, − and + go on by themselves, as do those of the reps). The choice is kept per
  exercise (`weights` in the store), so the next set and the next session start from it, and every logged set carries
  it (`LoggedSet.kg`). Under the reps stands what was done the last time; when all of it reached the top of the target
  with one weight, the next step up is suggested (`readyFor`) — never set by itself.
- `SessionScreen` shows the demo (mirrored for left-side sets) in **one** `ExerciseDemo` for the whole session: it
  switches exercise and side in place (working position, own camera, autoplay as on mount), so the 3D view and its
  GL context live from the first step to the last instead of being rebuilt at every exercise and side switch. It
  shows a countdown or the rep target, the next drill during rests, and a bar that stays at the bottom of the screen:
  previous · **Done** · pause · skip. Timers run on wall-clock timestamps (a 200 ms tick only
  repaints), haptics mark 3-2-1 and each change, `expo-keep-awake` keeps the screen on, and leaving the app pauses
  the session. Finished sessions are logged (`sessions` in the store, with the time trained — pauses left out) and the
  routine card shows when you last did it.
- **Leaving asks first.** The back button on screen and Android's Back (its button or an edge swipe) open the same
  question: *Discard · Keep going · Save & leave*, or just *Keep going · Leave* before the first step is done. The
  timer stands still while it's open; Back again (or a tap outside) means keep going. `gestureEnabled: false` stops
  iOS's swipe only — on Android the navigator pops the screen on every Back unless a later `BackHandler` listener
  answers first, which is what `useBackPress` adds for the screen on top. The guided check uses it too: there Back
  returns to the previous question.
- **Saved as you go.** The player saves after every step and when the app goes to the background
  (`useSavedSessions`, one save per source), so a session also survives the phone closing the app. A save keeps the
  sets done, pain before, the time trained and the **set** to continue with (exercise, side, number) — not a step
  number: `fromSaved` puts it onto the steps as they are built today, so an edited routine, a new level, a check rule
  or an app update can't bring you back on the wrong exercise. Left during a rest, it continues at the set after it; a
  timed set waits for Play. *Continue* cards sit on Train; starting the same session again asks
  *Continue / Start over* (the old save stays until the new run has a step of its own). Finishing or *Discard*
  removes the save.
- **What was done always counts.** A save that won't be continued is closed with `logSavedSession`: its sets go into
  the history at the time it was left. That happens on *Log it* (the card's bin asks *Delete · Cancel · Log it*), once
  a *Start over* run has a step of its own, when its routine is deleted, and after 7 days (`useExpiredSaves` in the
  root layout, whenever the app is opened). *Finish here* ends a session early with the normal finish screen.
- `check:session` expands every drill and every skill routine and checks the counts, sides, rests and duration, and
  leaves every one of those sessions at every step to check it continues at the right set with nothing lost.
- **Session log.** Each work step is logged as it ends (`LoggedSet`: exercise, side, set n, reps done or hold
  seconds, optional RIR, skipped) — Done (here or on the watch)/auto-advance/Skip record it, Previous + redo overwrites it. A hold let go
  early has its own button, *Done at 14 s* (*Done after 4* in a hold/relax cycle), which logs the time really held;
  Skip keeps it out of the graphs, and so does *Done* on the watch within 3 s (or before the first short hold is over). The log keeps the session's name and how many sets it had. The session
  asks pain 0–10 at the start (optional, non-blocking) and pain + RPE at the end (`annotateSession`, keyed by the
  `completedAt` that `logSession` returns), and compares pain before → after.
- **Check rules** (`applyCheckRules`, pure, in `buildSession.ts`), applied to every session source from the
  saved checks re-scored with today's content — findings older than 14 days are ignored:
  1. a check that **stopped on a red flag** removes exercises whose target structures sit in that flag's
     `regionIds`;
  2. a likely source to **assess first** (`Condition.assessFirst`) swaps exercises aimed at its `structureIds`
     for its own `exerciseIds` (each once), or skips them when it has none (e.g. a suspected frozen shoulder).
  A check's own plan (`ck_…`) is never rewritten by its own result. Every change carries a reason, shown on the
  first step ("Adjusted for your checks"); a session emptied by the rules says why.
  `check:session` runs rule 1 for all 21 red flags, rule 2 for every assess-first condition plus a swap case,
  stale findings, and the v1 → v2 → v3 migration (v4: `check:progress`).

- **Train sessions** (`src/data/train.ts`, pure): `tr_<track>` runs that track's level from the store (level 1 if
  untested); `tk_<kind>` is *Today's session* for a kind: the tested tracks take turns adding their next exercise —
  stretches and strength work first, release drills last — until it would pass ~40 minutes (`KIND_SESSION_MINUTES`;
  every track gets at least one), each exercise once (first dose wins); the program's page says how many more wait
  inside the tracks. Both go through the check rules like any other source. Starting a level other than your own makes it your
  level by hand (`setTrackLevel(…, fromTest: false)` — the retest clock keeps the last test date). `check:session`
  builds all 78 levels and each kind's combined session.
- **Hybrid days** (`daysFor`): the next one is the day trained longest ago, one never trained first, in the order of the
  program — so any number of sessions a week works, and doing a day out of turn does too. A session counts once half of
  its sets were done. A day runs as its own track (`tr_hyb_…`); there is no `tk_hybrid`. The page counts the sessions
  of the last seven days, and on a day that was trained already it says to wait.

### 7.1 Strengthen

- `strengthPlan(muscle)` (`src/data/strength.ts`): the muscle's stability drills, those that list it as their
  main target first and those that need dumbbells last, at most three — without jumps, explosive pulls and conditioning
  and without the whole-body moves marked `drill: false` (windmill, pistol, get-up…), since this is also what the guided
  check rebuilds a sore muscle with; balance and range work that doesn't load the muscle comes after what does; for the 14 muscles that aren't a strength target (jaw, scalp, pec minor, TFL,
  suboccipitals, posterior serratus…) a note from `seed/strength/notes.ts` and the drills to do instead.
  `validate:data` requires a drill or a note for every muscle.
- **With what is at hand** (`gearPlan(muscle, gear)`): the best three that need nothing else, a band on a weight first when
  both are there, then another movement rather than the same one again, and something with each. `strengthGear` says which equipment has anything for the muscle and
  what would add to the choice. The choice stays for the next muscle until the app is closed, and is part of the session's
  ID: `st_<muscleId>~bands.barbell`, so its history has a name of its own.
- It is the muscle page's *Strengthen* tab: **Start** opens `/session/st_<muscleId>`, each drill its own page, then the
  graded tracks that train the muscle; the Anatomy tab's list ("More drills") leaves out what is already there. The page
  opens on it unless the link names a trigger point.

### 7.2 Progress

```
 sessions (sets · pain · effort) ─┐
 levelHistory (every level set)  ─┴─▶ progress.ts (pure) ──▶ day points · series · averages ──▶ TimeChart / rows
```

- **One period for the whole screen** (30 days · 90 days · all time, calendar days in local time). Nothing is stored
  for the graphs: they are worked out from the log on the phone.
- **One point per training day** and exercise: the best set, or the whole day. A set of repeated holds counts as its
  time under tension (6 × 3 s = 18 s). Skipped sets never count; release work isn't graphed (time on a ball isn't
  something to improve), and neither is work against the clock (`moving`: 30 s of burpees is always 30 s). An exercise
  whose dose changed between reps and seconds keeps to its latest measure — two
  measures never share an axis. Sets with a dumbbell make a third one: the heaviest weight of the day, and one tap away the
  most reps done with it. Right and left are two lines only when they differ.
- **Pain** takes the first number before and the last one after training each day; the sentence under the graph is the
  average change over the sessions that have both. A chip per source keeps different pains apart.
- **Levels** step from test to test (filled dot) or to a level picked by hand (outlined), on one time axis for every
  track. A line that began before the period starts at the level it had then. The same test answered again within ten
  minutes corrects the last entry.
- **`TimeChart`** is plain react-native-svg: one y axis from zero, hairline grid, 2 px lines, dots with a ring of the
  background. The line above the plot reads out one day — the latest, until a tap or a sideways slide picks another
  (`PanResponder` claims horizontal moves only, so the page still scrolls). For screen readers it is one adjustable
  element that says that day. Right and left use a blue and an orange checked for colour-blind separation and contrast
  on the card's background.
- **Heart** appears once a session has been measured: the average (sessions on a day weighted by how long each was
  measured) and the highest. A session's own curve is under *History*. Both axes start just below the lowest value —
  a heart rate is never near zero.
- **How much is kept** (`src/store/history.ts`): 500 sessions or 8,000 sets, whichever comes first, and 50 levels per
  track. All of it is one stored row and Android can't read a row over 2 MB back; the fullest history is about 1.3 MB
  (`check:progress` builds it).

### 7.3 Find your cause (guided check)

```
 side ─▶ safety ─▶ where ─▶ movements (≤5) ─▶ press (≤4) ─▶ [source] ─▶ drivers (one test each) ─▶ result + plan
          └─ a red flag (or nerve symptoms on a neck movement) ends here with that flag's action
```

- **One pure walk** (`walkCheck`, `src/data/check.ts`) rebuilds the question list from the answers every time, so
  later questions depend on earlier ones and **Back** just drops the last answer (later answers go with it).
- **Where** offers the zones under the muscle (trigger points within 3 cm of a zone, measured on the 3D body) and the
  zones it refers to. **Movements** are picked by that zone (+2) and the page they were opened from (+1), best rank
  first, asked in authoring order. **Press** tests the muscle the check came from first, then the best-scoring other
  muscles — choosing each muscle's points that refer to, or sit under, the painful zone (so the lower trapezius point
  that refers to the top of the shoulder blade gets pressed for pain there).
- **Scoring with reasons:** a prior from the anatomy (opened from its page 2 · refers to the zone 1.5 · lies under it
  1 · spillover 0.5), then every answer's points, and press tests +3 (*that's my pain*; a second point of the same
  muscle +1), +0.5 (tender), −1 (nothing). ≥ 3 = likely, ≥ 1 = possible. Each point keeps its reason, and only sources
  an answer spoke for are shown — where a muscle sits is not evidence.
- **Drivers:** the likely source's upstream links, one self-test each (a link's own test; its next one only if that
  was skipped; tests a movement already answered are not asked again). A clear winner (2+ points ahead) is checked
  without asking; otherwise the user picks. Verdict per driver: own test failed → *likely*; passed → *ruled out*
  (*possible* if a shared test failed); skipped → *possible/not tested*.
- **Plan** (only what tested positive, capped at ~20 min): release for the points that reproduced the pain, one
  calming drill per likely condition (both on the painful side only), one fix per positive driver (strongest first,
  then their second drills, 3 at most), and a rebuild drill when no tendon care is needed. A likely *assess-first*
  condition (stiff shoulder) gives advice and no plan.
- **Saved** as answers per subject (`checks` in the store) and re-scored on read, so content updates apply. The plan
  runs as `/session/ck_<subject>`; the Chain tab shows *Your check* and ✓ / ✕ on each driver it tested.
- **Wording:** *likely / possible / ruled out*, never a diagnosis. Single shoulder tests have positive likelihood
  ratios of about 2–4 (Michener 2009), so the check always combines several and says so.
- `check:checks` walks scripted cases (the supraspinatus case, a neck-referred case, red-flag stops, a frozen-shoulder
  pattern, a pain-zone start, skip fallbacks) and every structure and zone twice (all-neutral, all-positive): every
  run finishes, nothing is asked twice, at most 16 questions, plans ≤ 25 min.

### 7.4 Watch and heart rate

```
 player ──▶ cues.ts (pure) ──▶ notifications.ts ──▶ Android ──▶ Garmin Connect ──▶ wrist: buzz, Done / Start now
   ▲                                                                                        │
   └──────────── same code as the buttons on the phone ◀── session + step of the cue ◀──────┘
 strap / broadcasting watch ──▶ modules/heart-rate-sensor (Kotlin) ──▶ sensorLink.ts (pure) ──▶ header · log · rests
```

Nothing is installed on the watch. A Connect IQ app could do more, but needs its own code per watch and the store.

- **What is said** (`cueAt`, `leadCue`): every work step once, with **Done**. A rest over 10 s first says how long and
  what comes next, with **Start now**, and calls the next set 3 s before it ends — the way to the wrist takes a second
  or two. Shorter rests (switching sides, moving the ball) leave time for one buzz only: it names what comes next, and
  that step gets none of its own. After a tap on the phone only a set that waits for *Done* is sent, and a cue for a step
  that is behind is taken away. `Session complete` closes it; locking the phone sends `Session paused`, because no timer
  runs in the background. Going on brings the step back to the watch — in a rest, with what is left of it.
- **Notifications** need care to reach a watch: Garmin Connect passes on neither silent nor ongoing ones. The channel
  has *default* importance with no sound and a 60 ms buzz (*high* would drop a banner over the session), and each cue
  gets a new ID, as watches buzz for new notifications and not for changed ones. One is up at a time: the handler, which
  Android asks right before showing one, turns away any that was replaced or cleared on its way.
  Phones that close apps in the background (Xiaomi, Redmi and POCO on HyperOS) also stop Garmin Connect, and with it
  the cues: the setup steps say to switch on its autostart and set its battery saver to *No restrictions*. Where these are
  differs between HyperOS versions (App info, Apps → Background autostart, Apps → Permissions), so the steps go by the
  search in Settings.
- **A button** arrives as a broadcast without opening the app, and carries the session (`run`) and the step it was for:
  a press on an old cue, on another session's, or the second of two does nothing.
- **The Kotlin module** only does what needs Android: scan for the Heart Rate service (0x180D), connect, switch on the
  updates of 0x2A37, hand over the raw bytes. Everything runs on the main thread, every connection ends exactly once,
  and before it hangs up it switches the updates off — the phone may stay connected to a watch for the watch's own app.
- **`sensorLink`** decides: it connects to the chosen sensor only, by address or, when that has changed, by name. Lost →
  it looks again at once, for a minute at a time as long as a screen needs it; never seen → one search, then it waits for
  *Search again*. Three failed tries in a row are enough, and it stays under Android's limit of five scans in 30 s
  (past that, Android silently finds nothing).
- **The Fenix 8's fault:** on many of them the heart-rate broadcast goes out over ANT+ but isn't announced over Bluetooth.
  When a search finds nothing in 8 s, the panel offers the devices the phone is connected to anyway — the watch is one
  of them, for Garmin Connect — and tries for the service there. The help text has the other ways around it.
- **Readings:** one byte or two, "no skin contact" and values outside 30–240 are no reading, and one older than 5 s
  isn't shown. The session keeps an average per 30 s (coarser past 45 minutes, 90 values at most) plus the highest; it
  is saved with an unfinished session and goes on from there.
- **Rest until recovered** holds a rest between sets or exercises 4 s before its end while the heart rate is at or over
  the limit, so the usual 3-2-1 still follows. It lets go once and for all when the rate drops, the reading stops, or
  two minutes have been added.
- **Permissions** are asked for when a feature is switched on: notifications, and *Nearby devices* (declared
  `neverForLocation`; location only on Android 11 and older). The libraries load on first use.

## 8. State management & offline

| Data | Where | Why |
|---|---|---|
| Content + 3D scene | Bundled TS modules → in-memory indexes; scene unpacked once per session | Instant, offline, type-checked. |
| User data (favourites, recent, routines, finished sessions with their sets, weights, pain and RPE, check answers + up to 10 earlier checks per subject, Train level per track, now and over time) | Zustand + `persist` → AsyncStorage | Persists **IDs only** (and each session's name, since routines get renamed and deleted); a check stores its answers and is re-scored on read. **Version 5** — `src/store/migrate.ts` brings any earlier state up (never throws; malformed parts become empty defaults; v1 sessions keep their fields, `checkHistory` starts empty; v3 adds `trackLevels` — `{ level, updatedAt, testedAt? }` per track, entries with a level outside 1–3 are dropped; v4 adds `levelHistory`, started from each track's current level; v5 adds `weights`, the dumbbell last used per exercise). |
| Sessions left before the end (one per source, offered for 7 days, then logged) | A second small Zustand store, `src/store/useSavedSessions.ts` → its own AsyncStorage key | Written after every step, so it stays apart from the main store: cheap to write, and nothing here can touch routines, levels or history. |
| Watch settings (buzz on or off, the chosen sensor, the limit for rests) | `src/store/useWatchSettings.ts` → its own AsyncStorage key | They belong to this phone and its watch, not to the training. |
| UI state (mode, selection, x-ray, camera) | Component state; camera in refs (60 fps without React renders) | Screen-local. |

**Scaling path:** when content outgrows the bundle, move the dataset into **expo-sqlite** behind the same
`AnatomyRepository` interface, and ship the packed scene as a binary asset loaded with `expo-asset`.

---

## 9. UI system

- **Tokens:** `src/theme/palette.json` feeds Tailwind, SVG and the 3D accents (`shaders.ts` mirrors the same hexes).
- **A structure on its own page:** `limbs.ts` hides everything but its limb (`DrawRequest.limb`); `ligaments.ts` and
  `DrawRequest.ligaments` show the joints' ligaments around it. `scripts/build-views.ts` turns the body round each
  structure and trigger point and writes the best yaw into the atlas header (`bundle.views`), with `ID:covered` for the
  few that bone hides from every side: those are drawn through it. `tools/atlas/tissues.py` makes the tendon areas and the
  ligaments from Z-Anatomy's FBX files; run it, then `build:views`, after importing another atlas. In the card the turn
  takes the touch only once it goes sideways, and then blocks the native scroll view (`AnatomyView`).
- **3D look:** realistic muscle, tendon and bone (§5); pain is an emissive glow, never a surface colour; the
  selection keeps its colour with an indigo rim.
- **Pages:** a tab starts with its name, a page with a back bar and a title (`PageHeader.tsx`); lists are rows — picture,
  name, one line — that open a page; one filled button per screen, for the thing to do there.
- **Body tab:** mode switch, x-ray depth control (Surface · Middle · Deep, auto-set to the deepest highlighted
  structure), view presets (Front · Back · Side · re-centre), floating selection card, list toggle. A zone
  picked in the list is selected and framed in 3D too.
- **Accessibility:** the 3D view has an `image` role and label; the **list mode is the screen-reader path** for
  both modes and gives the same answers.

### The Muscle Detail & Kinetic Chain screen

```
┌ ‹   LOWER LEG   🔖  ┐   header: back · region · save
│ Gastrocnemius       │   title, latin name, summary
│ ┌Front Back Side ⤢┐ │   3D card, right side: drag spins, pinch zooms, ⤢ shows it on the Body tab
│ │  muscle glows   │ │   X = trigger point (tap) · solid red = essential · stipple = spillover
│ │  X ·· heat      │ │   deep structures switch the card to x-ray
│ └─────────────────┘ │
├ Pain|Strengthen|… ──┤   sticky tabs: Pain | Strengthen | Chain | Anatomy (joints: Mobility | Chain | Anatomy)
│ (All)(TrP1)(TrP2)   │   chips ↔ X's ↔ cards stay in sync; the camera re-frames on each point
│ ⚠ Safety check      │   red flags inherited from the regions it refers into
│ ▸ TrP1 Medial head  │   location · palpation · symptoms · release protocol · rule out first
└─────────────────────┘
Chain tab: [Find your cause] card → [Drivers] ──▶ (structure) ──▶ [Effects]; nothing is pre-selected —
tap a driver for "Possible cause n of N" · mechanism · evidence · self-test · fix; after a check, ✓ / ✕ per driver
```

---

## 10. Quality gates

| Command | What it guarantees |
|---|---|
| GitHub Actions (`.github/workflows/ci.yml` in the repo) | on every push to `app/`: builds the app from the kit with `setup.sh` (the same steps as the EAS build) and runs every check below |
| Crash reporting | `expo-observe`: release builds send uncaught JS errors and native crashes to Expo Observe on their own; `src/lib/report.ts` adds handled ones (the root error screen, a 3D view that couldn't start). Off in Expo Go and the web preview |
| Build numbers | EAS gives every build the next number (`appVersionSource: remote` + `autoIncrement` in `eas.json`). Crash reports carry it (`appBuildNumber`), and `src/lib/appInfo.ts` shows it on the About page and on the error screen: crash → build number → the build on expo.dev → its commit. The version (1.7.0) is set in the repo's `app/app.json` |
| `npm run typecheck` | strict TypeScript, `noUncheckedIndexedAccess`: the app, then the scripts and tools (Node types) |
| `npm run validate:data` | IDs, references, TrP/zone/skill/routine/Train-track rules (as before) **+** every anchor is on a real segment and in range, every structure has a model, every zone has volumes, every structure meshes, every trigger-point X lands on its own muscle, the shipped scene and any imported atlas are not stale, every muscle has a strengthening drill or note, and the check's movement questions and conditions reference real zones, structures, flags and tests (weights −3…3) |
| `npm run build:scene` | regenerates `src/anatomy3d/generated/scene.ts` (run after editing any 3D data) |
| `npm run check:3d` | pack round-trip (≤ 0.006 cm, identical triangles), picking smoke test, every zone heats the body, timings, and the pace of the 3D views on made-up phones |
| `npm run check:demos` | every drill, self-test and movement question has a demo and up-to-date pictures; the drawn body over the whole loop of each: floor, props, planted parts and their fingers, hands and trunk, joint ranges, speed and jolts; cues ≤ 52 chars, arrows and ghosts on real keys (§6) |
| `npm run check:mix` | the finder: everything found has all that was chosen (6006 selections), any two kinds give ten exercises or eight pairs in turns and any kind something for every part of the body (but the neck), a pair is a release and work for one muscle, each button's number is what a tap gives, the best match first, the next one is right from every place of every list, made routines are varied and leave advanced exercises for last, typed combinations (§4.1) |
| `npm run check:session` | every drill alone, every skill routine, every muscle's Strengthen session, every Train level (plus each kind's combined session) and every exercise alone from every plan it is in: right step count per side/set/spot, rests only between work, sane timers and length; each left at every step and continued; supersets and circuits step by step, whose turn it is among the Hybrid days, when to go heavier; edited routines, expired and malformed saves; check rules; v1 → v3 migration |
| `npm run check:progress` | history: own keys, order, limits, the fullest history under 1.35 MB; graphs: calendar days and ranges in six time zones over two years, best / total / sides, weights with their reps, skipped, release and timed-work sets left out, pain, levels; axes: at most five clean ticks from zero; every session source has a name; v3 → v5 migration |
| `npm run check:watch` | every heart-rate message (contact, one or two bytes, cut short); curves over 1–400 minutes, also in two parts; in every session the app can build, hands free: every set announced once and in order, its *Done* button up while it runs, a buzz whenever a timer ends, one buzz in short rests and two in long ones; the sensor connection through some thirty situations on a clock of its own |
| `npm run check:native` | the heart-rate module and expo-notifications are linked into the Android build, every call and event `src` uses exists in the Kotlin code, the notification icon is there |
| `npm run check:checks` | the guided check lands where scripted answers should (source, drivers, plan, stops, assess-first); every structure and zone runs to a result, no question twice, ≤ 16 questions, plans ≤ 25 min |
| `npm run check:atlas` | atlas pipeline on a synthetic atlas: every structure matched, segments from the skeleton, trigger points within 4 cm and zones within 6 cm of the built-in body, file round-trip, picking and heat; also a smaller body with "Right …" names and one with no skeleton |

---

## 11. How this build was verified

Produced in an offline sandbox and built with EAS; the Android build has been installed and run on a phone (iOS not
yet). What was checked:

1. **Types:** `tsc --strict` against shims mirroring React Native, Expo Router, expo-gl, three.js (subset of
   `@types/three` 0.187) and Zustand. Your first `npm run typecheck` uses the real type packages.
2. **Content & 3D data:** `validate:data` → 0 errors, 0 warnings; all 110 trigger-point X's land on their muscle.
3. **3D pipeline:** `check:3d` passes; the shipped scene unpacks to identical triangles. Its part about the pace was
   itself tested by breaking `framePace.ts` in 12 small ways (each one is caught).
4. **Rendering:** the real screens were rendered in headless Chrome with the 3D surface swapped for a WebGL2
   canvas running the **same shaders, draw state, picking and packed scene**; taps and drags were simulated
   (tap on the abdomen in Explore → rectus abdominis selected). three.js itself could not be executed offline —
   `threeScene.ts` is a thin layer (meshes, materials, camera) but test it first on device.
5. **Icons:** all Ionicons names checked against the real glyph set.
6. **Demos & sessions:** `check:demos` (355 exercises + 46 tests, the drawn body over every loop) and `check:session`
   (1467 sessions) pass; every demo's key poses were reviewed as contact sheets, and the moments the measurements pointed
   at, frame by frame. `check:demos` was itself tested by putting the old sideways palms back: it fails. The finder has a
   browser test of its own: the numbers on its buttons and its lists against `mix.ts`, any two kinds, one exercise after
   the other to the last (every figure moves, in the same 3D view), pairs in turns, the routines it makes (the same one
   again, a changed one, several at once), typed combinations, and the page of each of the 66 exercises made for it, whose
   figure has to move. Another goes through the equipment: what is found with a band and a barbell, every one of the 116
   versions from *Do it with*, each with its figure, a muscle's drills with what is at hand, and the bar's weight in a session.
   A phone-size browser test (harness not shipped) opens every kind of page, searches, plays an exercise (it animates; a tap pauses
   it), runs a whole guided session (countdown, pause, Done, rests, mirrored left side, completion; its demo turns with
   a drag and shows no view buttons) and starts a saved routine and one exercise on its own. On the check's side raise
   it drags the figure sideways (it turns, keeps playing, *Reset* appears), picks *Back*, freezes step 2 (paused, still)
   then step 3 (a different picture), toggles ½× and opens and closes full screen (playing, titled, no nested
   full-screen button).
7. **Guided check:** `check:checks` passes (26 assertions over about 540 walks). The browser test runs a whole check from the
   supraspinatus' Chain tab — Back keeps the earlier answer marked, the side-raise demo with its gauge, the press test on
   the 3D body, five driver tests, the result (supraspinatus likely, lower trapezius the one likely driver), the plan as
   a session, then ✓ / ✕ on the Chain tab — and starts a check from a body-map pain area.
8. **Train:** the browser test opens a track, answers its level test (level saved, store v5), switches levels,
   starts a level (it becomes your level, the test date kept), runs *Today's session*, lists the Isometric tracks
   and finds the tracks on a skill's page; v1 data migrates with empty Train levels. A test of its own goes through the
   Hybrid program: the four level tests, a whole day step by step in the order of its page (43 steps: supersets, weights,
   timed work, what the plan says about each),
   the history and the graphs it leaves, whose turn it is afterwards, the suggestion to go heavier the next time, and a circuit.
   Sessions without blocks were compared with the version before: all 369 are identical.
9. **Progress:** `check:progress` passes, and was itself tested by breaking the code in 27 small ways (each one is
   caught). The browser test lets a hold go early, finishes a session early, logs, expires and replaces saved sessions,
   then reads every graph over 200 days of made-up training: taps, slides, scrolls over a graph, opens and deletes a
   session, and checks that nothing is cut off on a 340 px wide phone.
10. **Watch and heart rate:** `check:watch` passes, and was itself tested by breaking the code in 60 small ways (each one
   is caught). The browser test runs whole sessions hands free and from the watch, against what `cues.ts` says should be
   sent, with a sensor that comes and goes. The **release build ran on Android 15 and 16 emulators** with a simulated
   sensor on the emulator's Bluetooth (Google's Bumble) and a small notification listener in Garmin Connect's place, which
   presses the buttons: permissions, finding the sensor, Bluetooth off and on, a sensor that is connected but doesn't
   announce itself, a session from the watch with its timers measured, a rest that waits, the app left, closed by the
   phone and opened again. The same run walks through every tab and page, plays an exercise in 3D, goes from a muscle to
   the Body tab and back, counts the tab bars, chooses exercises by what they combine, goes through them one after the
   other in 3D, makes, trains and deletes a routine of them, leaves a page while its demo plays (an emulator draws slowly: the app has to go on at once), and
   opens the app once more with its language set to Hebrew (it stays left to right). **Not yet tried on a real watch:** whether Garmin Connect passes the buttons on, and the
   Fenix 8's broadcast. (The device test isn't part of this kit either.)
11. **Atlas import:** `check:atlas` passes, and a synthetic atlas imported with the real CLI loaded in the app
   (the 3D body, picking, *Under it here*, the 3D referral card, credit line). The real Z-Anatomy file couldn't be
   downloaded in the sandbox: the Blender exporter is syntax-checked only, and the first real import should be
   read through its report (missing structures → `atlas/names.ts`). On device, check the atlas load time and frame
   rate at the default 450k-triangle budget; lower `--budget` for older phones.

**Before shipping content to users:** have a physiotherapist or physician review the trigger-point maps, release
protocols and red flags. Everything is positioned as education, not diagnosis.

---

## 12. Next milestones

0. **Movement questions beyond the shoulder and neck:** elbow (resisted wrist extension vs trigger points), wrist,
   low back, hip, knee and ankle — other regions already run the check with press tests and driver self-tests.
1. **Device pass:** profile unpack + first frame on a mid-range Android; tune `msaaSamples` and triangle density.
2. **Atlas on device:** run the Z-Anatomy import (§5.1), tune the name rules from its report and the triangle
   budget per device class; optionally ship both bodies behind a setting.
3. **Labels in 3D:** tap-and-hold for a floating name tag; search → fly-to.
4. **Watch:** a Connect IQ app (start and log a session from the wrist), sleep and recovery from Health Connect.
5. **Sessions:** optional voice/sound cues, and more progression from logged sessions — dumbbells already say when to go
   heavier; offer the next Train level when the logged reps and holds reach the level's top dose.
6. **Backup:** export and import of the history — it lives on one phone only.
7. **Tests:** Jest for repository, validator and `src/anatomy3d` (pure TS); Maestro for the flows on the 3D body.
