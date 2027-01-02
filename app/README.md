# Calisthenics Anatomy 1.7 — the same exercise with a band, dumbbells or a barbell

Trigger points, referred pain, kinetic chains, strengthening and skill prehab for calisthenics athletes, on an
interactive 3D body covering head to ankle. A guided check now works out **which** of the possible causes is yours —
movements with demonstrations, pressing the trigger points, a self-test for every driver — and builds a plan from
what tested positive. **Exercises** finds the ones that train several things at once: choose mobility and strength, or
stability and the back, and what to do it with — nothing, bands, dumbbells, a barbell, a band on the barbell — watch them
one after the other in 3D, and make a routine of them. **Train** has a hybrid program — four training days of dumbbells, bodyweight strength and
conditioning that take turns — and graded flexibility, isometric and strength tracks: a short self-test puts you at
level 1–3 and the level decides the exercises. Every drill and test is animated — in 3D, by a real human
body — any plan plays set by set, with cues and a Done button **on your watch** and your heart rate along the way,
**Progress** graphs what it adds up to, and the 3D body map can be swapped for the Z-Anatomy atlas.
Expo · TypeScript · Expo Router · NativeWind v4 · three.js on expo-gl · react-native-svg · Zustand (offline-first).

![Exercises with bands and a barbell at once, the back squat, the landmine press and the dumbbell press each with a band, a session with the bar's weight, and a muscle's drills for the equipment at hand, on Android 16](docs/preview.webp)

## What's new in 1.7 — with a band, dumbbells, a barbell

- **Do it with.** The page of an exercise offers the same movement with other equipment: *Bodyweight · Band · Dumbbells ·
  Dumbbells + band · Barbell · Barbell + band · Landmine · Landmine + band* for the press overhead. One tap changes it in
  place: the demonstration shows where the band is held, hooked or stood on, and its steps and dose are its own. 38
  movements in 116 versions.
- **A band that pulls against the bar:** military press, landmine press and push press, back squat, deadlift, row, bench
  press, hip thrust and curl. Bands pull against a pull-up, a dip, a push-up or a jump as well, or help with one: front
  lever, planche lean, pull-up, dip, Nordic curl, pistol.
- **78 new exercises with demos:** 19 with a barbell, 47 with bands (five of them together with dumbbells), 12 with
  dumbbells, weighted pull-ups and dips among them.
- ***With* in Exercises:** a third row next to what to train and where. *Bands + Barbell* finds the nine that use both;
  *Strength · Back · Bands* 19. Typing “strength with bands” does the same, and the search knows other names of an
  exercise (“shoulder press”, “RDL”).
- **A muscle's drills with what is at hand:** under *Strengthen*, choose the equipment you have and get its best three
  drills for that, ready to start. *Suggested* stays what it was.
- **The bar's weight** in a session: from the empty bar, 20 kg, in steps of 2.5, remembered per exercise like the dumbbells.

## What was new in 1.6 — a muscle's 3D view you can read

- **Its best side first.** Every muscle and trigger point opens from where its ✕, its belly and the pain are seen best.
  A muscle of the arm is shown with the arm alone, one of the leg without the arms and the other leg, so nothing stands
  in front of it while it turns. The ✕ shows through whatever covers it.
- **Turning that holds.** A sideways drag turns it, and then follows the finger up and down too; the page no longer takes
  the touch away in the middle. A drag that starts up or down still scrolls.
- **Tendons are white**, taken from Z-Anatomy's own models. **Ligaments** turns the other muscles to glass and shows the
  ligaments around it in blue: the flexor retinaculum, the cruciates, the ankle's and more, 63 on each side and the spine's.
- **In words:** what TrP means, where to press, and what each colour is.

## What was new in 1.5 — find an exercise by what it combines

| | Deliverable | Where |
|---|---|---|
| Finder | **Choose several things at once and get the exercises that do all of them in one movement**: Strength, Mobility, Stability, Power, Cardio, Release, and any part of the body. **Any two kinds give at least ten**: *Mobility + Strength* 37, *Stability + Strength* 57, *Power + Mobility* 10 — and with a part of the body, *Stability + Back* 34. The number on each button is how many would be left, one that would leave none is dimmed, and the best match comes first. Typing “mobility strength” or “stability back” in the search does the same | `src/data/mix.ts`, `src/features/library/LibraryScreen.tsx` |
| Watch them all | **One demonstration after the other**: *Watch all 37* opens the first, and the bar at the bottom goes on to the next one without waiting — the 3D view stays and changes what it shows. Each one has its dose, its steps, *Start* and *Add to routine* right there. A tap on any exercise in the list begins with that one | `src/features/exercise/ExerciseScreen.tsx`, `context.ts` |
| In turns | No exercise is a massage and hard work at once, so *Release + Strength* gives **pairs for the same muscle**: first release it, then work it (the lats: foam roll, then chin-ups). 28 pairs, 7 of them for the back | `mixer.turns` in `src/data/mix.ts` |
| A routine of them | One tap makes a routine of the six best that go together — different parts of the body, the advanced ones only when nothing else is left — and opens it, ready to start. It stays on Train | `mixer.routine`, `makeRoutine` in `src/store/useUserStore.ts` |
| Exercises | **66 new ones with demos**, made for this: *strength + mobility* — Hindu push-up, Jefferson curl, windmill, overhead squat, bottom-squat press, pullover, deep split squat, curtsy lunge, weighted pancake, deep push-up, pistol squat, windshield wipers, skin the cat, prone swimmers · *stability + mobility* — hip airplane, single-leg star reach, crab reach, side plank reach-through, lunge & reach, beast to plank, dumbbell arm bar, inchworm, circle kick · *stability + strength* — bird-dog row, single-leg deadlift to row, overhead march, handstand shoulder taps, tuck front-lever row, L-sit pull-up, bear crawl, **the Turkish get-up** · *power + mobility* — deep frog jump, jumping Cossack switch, wide-stance squat jump, plank-to-pike jump, straight-leg kick, arch-to-hollow swing · *power + strength* — dumbbell swing, snatch, high pull, push press and squat jump, jumping pull-up · *power + stability* — hop & stick, lunge to hop, single-leg deadlift to hop, half-turn jump, handstand kick-up, one-arm swing, skater jump · *with cardio* — ski swing, cross toe-touch, sprinter switch, Spider-Man climber, pike toe touch, deep-squat burpee, squat jack, frogger, tuck jump, plank jack · and *strength* with it — squat, curl & press, lunge & press, lunge to knee drive, push-up & climbers, walk-out push-up, fast farmer march | `src/data/seed/train/combined.ts`, `quick.ts`, `src/data/seed/demos/combined.ts`, `quick.ts` |
| What an exercise trains | **Every exercise says all it trains**, in lists and on its page (*Strength + Mobility*), instead of one of three kinds. Advanced ones say what to be able to do first | `trains`, `prerequisite` in `src/domain/schema.ts` |
| Routines | There can be several now: *Add to routine* asks which, with a tick on those that have the exercise | `src/components/exercise/AddToRoutine.tsx` |
| Demos | A crawl and a walk-out step hand by hand, a knee held just off the floor is no longer laid on it, and a demo of many moves (a get-up, a burpee) offers its main positions as steps instead of a button for each of up to 22 moves. The check now also looks for hands that go through a wall | `off` in `src/demo/types.ts`, `stepKeys` in `src/demo/solve.ts`, `scripts/check-demos.ts` |
| Slow phones | **Leaving a page while its demo plays is instant on a slow phone too**: 3D frames it couldn't draw in time piled up, and the app stood still until all were done. Now it gets as many as it can draw; a fast phone draws as before | `src/lib/framePace.ts` |

## Version 1.4 — the Hybrid program

| | Deliverable | Where |
|---|---|---|
| Hybrid | **Four training days that take turns**: *Push & Press*, *Pull & Muscle-Up*, *Legs & Jumps*, *Full Body & Engine* — each with a level test and three levels, 20–35 minutes. The day trained longest ago is always next, so three sessions a week work as well as five. Every day goes from a warm-up over the fast work, while the muscles are fresh, to supersets of a dumbbell and a bodyweight exercise, and ends with the core or a circuit against the clock | `src/data/seed/train/hybridTracks.ts`, `src/data/train.ts` (`daysFor`) |
| Exercises | **25 new ones with demos**: explosive and clapping push-ups, high pull-ups, the knee-drive swing, **the bar muscle-up**, straight-bar dips, jump squats and lunges · with dumbbells: floor press, standing press, row, curl, goblet squat, Romanian deadlift, reverse lunge, thruster, clean & press, renegade row, twist, suitcase march · burpees (and a version without a jump), mountain climbers, high knees, shoulder taps. And a **2-minute burpee test** | `src/data/seed/train/hybrid.ts`, `src/data/seed/demos/hybrid.ts` |
| Supersets and circuits | The player does exercises **in turns**, a set of each, and says which one is next: *Set 2 of 3 · Superset 1 of 2*, *Round 2 of 3 · Station 4 of 5*. Work against the clock says *Keep going*, on the watch as well | `src/features/session/buildSession.ts`, `labels.ts` |
| Weights | Choose your dumbbell once (hold **+** to get there fast): **the session remembers it**, says what you did the last time, and **when it's time for a heavier one** (every set at the top of the target). Progress graphs weight and reps | `src/features/session/weights.ts`, `src/features/progress/` |
| Demo engine | Bodies can **jump** (a real arc: fast off the floor, slow at the top), take their hands off the floor, and change what they stand on in the middle of a move; hexagonal dumbbells that can carry a plank | `src/demo/types.ts` (`air`, `lift`, `Key.pin`), `src/demo/solve.ts` |
| Safety | Jumps, explosive pulls and conditioning are never offered as a drill for a weak or sore muscle, and the rules from your checks apply to every session here too | `src/data/strength.ts`, `applyCheckRules` |
| Saved data | Store **version 5** keeps the dumbbell of each exercise (older data migrates, nothing lost) | `src/store/useUserStore.ts`, `src/store/migrate.ts` |

## Version 1.3 — tidied up, and the demos corrected

| | Deliverable | Where |
|---|---|---|
| Four tabs | **Train** (what to do now: a session to continue, today's session of each program, your routines, the skills) · **Exercises** (all of them with pictures, by kind and body part, and the one search) · **Body** (the 3D body) · **Progress**. It was five, with skills, tracks and routines spread over three of them | `src/app/`, `src/features/train/`, `src/features/library/` |
| A page for each thing | Programs, tracks, skills, routines and **every exercise** have a page of their own instead of long lists of cards that unfold: demo, dose, *Start*, how to do it, the muscles it works. Opened from a plan, an exercise shows the dose it has there, and can be done on its own | `src/features/exercise/`, `src/features/skills/`, `src/features/routines/` |
| Muscle page | Four parts — **Pain · Strengthen · Chain · Anatomy** — right under the 3D card | `src/features/structure-detail/` |
| Pictures | **Every exercise and test has a picture** of the same human body that demonstrates it: in lists, and in the player until the 3D view is up (the grey drawn figure only shows on a phone without 3D) | `assets/demos/`, `tools/pictures/` |
| Demos corrected | **All 231 re-checked on the drawn body and rebuilt where they were wrong**: in planks, push-ups and handstands the fingers point forward (they pointed sideways), hands hold the bar the right way, massaging hands lie on the skin instead of going through the shoulder, nobody sinks into the floor, the bench or the roller, and nothing jumps between positions. Shoulders keep their shape with the arm overhead | `src/demo/`, `src/data/seed/demos/` |
| Session player | *Done*, pause and skip stay at the bottom of the screen, always in reach | `src/features/session/SessionScreen.tsx` |
| Getting around | Going from a muscle to the 3D body and back no longer opens a second copy of the whole app underneath | `src/lib/navigation.ts` |
| On the phone | Pages no longer run under the clock when they scroll, and Android's own question boxes are dark like the app | `src/app/_layout.tsx`, `expo-system-ui` |

## Version 1.2 — your watch in the session

| | Deliverable | Where |
|---|---|---|
| Buzz on the watch | **Train with the phone on the floor**: the watch buzzes when a hold or a rest is over and says what comes next, with a *Done* button where a set waits for it and *Start now* in the longer rests. They are phone notifications that the watch's own app passes on (Garmin Connect for a Garmin), so nothing is installed on the watch — and other watches that show notifications work too. Nothing buzzes for what you just tapped on the phone | `src/features/watch/cues.ts`, `notifications.ts` |
| Heart rate | From a **watch that broadcasts it, or any Bluetooth chest strap**: live in the session's header, the average and highest on the finish screen, each session's curve in *History*, and a *Heart* tab in Progress. The app connects only to the sensor you chose, finds it again when it drops out, and never waits for one | `modules/heart-rate-sensor/`, `src/features/watch/sensorLink.ts`, `heart.ts` |
| Rest until recovered | Optional: a rest goes on until your heart rate is under 100–140 — two minutes longer at most, and always skippable | `src/features/session/SessionScreen.tsx` |
| Set-up | The watch icon on Train, or in a session's header: a test buzz that confirms the button works, the sensor search, and how to switch both on (Garmin, with the way around the Fenix 8's Bluetooth fault) | `src/features/watch/WatchPanel.tsx` |

## Version 1.1 — progress over time, and a number on every build

| | Deliverable | Where |
|---|---|---|
| Progress | **Graphs over 30 days, 90 days or all time**, on a tab of its own: *Exercises* (holds and reps, one point per training day — best set or whole day, right and left as two lines when they differ), *Pain* (before and after training, for everything or one programme, and what training does to it on average) and *Levels* (every test on every Train track, and each level picked by hand). Tap or slide on a graph to read a day | `src/features/progress/`, `src/components/charts/` |
| History | Every session by month, set by set, with pain, effort and reps in reserve; one can be deleted, and leaves the graphs with it. Room for 500 sessions (it was 60) | `src/features/progress/components/HistoryTab.tsx`, `src/store/history.ts` |
| What counts | **Real numbers, and no lost work**: *Done at 14 s* logs a hold let go early (it used to count as skipped); *Finish here* ends a session early and logs what was done; a saved session that isn't continued goes into the history — by hand (*Log it*), after 7 days, on *Start over*, or when its routine is deleted | `src/features/session/SessionScreen.tsx`, `src/store/useSavedSessions.ts` |
| Build numbers | **Every build has its own number** (EAS counts it up). It is on the About page, on the error screen and in every crash report, so a crash leads to one build | `eas.json`, `src/lib/appInfo.ts` |
| Saved data | Store **version 4** keeps every level over time; the graphs start from the sessions and levels already on the phone | `src/store/useUserStore.ts`, `src/store/migrate.ts` |

## Milestone 7 — the human demo body and many more exercises

| | Deliverable | Where |
|---|---|---|
| Demo body | **A real human body in every demo**: MakeHuman's open base mesh (CC0), shaped as a lean athlete, fitted once to the demo skeleton and skinned on the GPU (13 500 vertices, 30 body segments, shorts, hair, eyes). It moves on the same rig, so all 186 drill demos and 45 test demos use it; the working muscle glows on the skin, contact shadows on the floor, smooth motion between keys. One 3D view at a time; anything else — or any GL failure, reported to crash reporting — falls back to the drawn figure | `src/demo/human/`, `src/demo/gl/`, `src/components/exercise/DemoSurface.tsx`, `tools/human/` |
| Tracks | **22 graded tracks** (was 11): new *Wrists*, *Upper Back*, *Hip Rotation*, *Shoulder Internal Rotation*, *Shoulder External Rotation*, *Shoulder Extension*, *Support Holds*, *Handstand*, *Dips*, *Hanging Core*, *Glutes & Hamstrings*; every level now has **3–5 exercises** (was 1–3) | `src/data/seed/train/tracks.ts` |
| Drills | **66 new drills with demos** — push (knee, diamond, pike, archer, pseudo-planche push-ups), pull (chin-up, tuck front lever), dips and support (bench, negative and bar dips, support hold, support shrugs), hanging core (lying, knee and leg raises, toes-to-bar), handstand (box pike, wall L, chest-to-wall, toe pulls), core (arch hold, L-sit, hollow rock), legs (reverse lunge, step-up, Cossack, Bulgarian split and shrimp squats, horse stance), glutes and hamstrings (bridge, hinge, single-leg RDL, hip thrust, sliding curl), wrists, upper back, hip rotation and more stretches; for the shoulders: slow shoulder circles (CARs), cross-body and sleeper stretches, the towel behind-back stretch, 90/90 turn-in and turn-out, behind-back and prone lift-offs, the doorway turn-out, wall angels, band pass-throughs, Cuban rotations, the behind-back chest opener, the bench shoulder-extension stretch, reverse tabletop, the feet-down German hang and the deep dip hold | `src/data/seed/train/upper.ts`, `lower.ts`, `mobility.ts`, `shoulder.ts`, `src/data/seed/demos/trainMore.ts`, `trainShoulder.ts` |
| Level tests | **6 new self-tests** with demos: support hold, wall handstand, max dips, hanging leg raise, lying 90/90 turn-out, behind-back arm lift (with an angle guide); the internal-rotation track uses the hand-behind-back reach | `src/data/seed/train/assessments.ts` |
| Today's session | Now a balanced pick of about **40 minutes**: each tested track adds its next exercise in turn (stretches and strength first); the rest stay in each track's own session | `src/data/train.ts` |
| Leaving a session | **Never by accident, never lost**: the back button and Android's Back (or an edge swipe) ask first — *Keep going · Save & leave · Discard*. A session is saved after every step, also if the phone closes the app; *Continue* on Train picks it up at the same set. In the guided check, Back returns to the previous question | `src/features/session/SessionScreen.tsx`, `savedSession.ts`, `SavedSessions.tsx`, `src/store/useSavedSessions.ts`, `src/lib/useBackPress.ts` |

## Milestone 6 — the Train tab

| | Deliverable | Where |
|---|---|---|
| Tracks | **11 graded tracks** in three kinds — *Flexibility*: Pike & Hamstrings, Straddle & Pancake, Front Split & Hip Flexors, Overhead Shoulders, Ankles & Deep Squat · *Isometric*: Core Holds, Hangs & Grip, Leg Holds · *Strength*: Push, Pull, Legs. Each has three levels with a goal, the exercises at that level's dose and when to move up | `src/data/seed/train/tracks.ts` |
| Level test | **A one-minute self-test per track** with an animated demo (toe touch, straddle sit, Thomas test, wall flexion, knee-to-wall, hollow hold, dead hang, wall sit, max push-ups, max pull-ups, single-leg sit-to-stand); the answer sets your level. *Retest every 3–4 weeks* is tracked, and training another level makes it yours | `src/features/train/TrackScreen.tsx` |
| Sessions | **Start a level** runs it set by set; **Today's session** runs every track of a kind you have a level for (each exercise once). Skill cards (*Train for it*) and muscle pages (*Graded tracks*) link to the matching tracks | `src/data/train.ts`, `src/features/session/SessionScreen.tsx` |
| Drills | **23 new drills with demos** — 9 stretches (strap hamstring, seated and elevated pike, frog, straddle good morning, half-kneeling hip flexor, supported split slides, puppy, bench lat), 7 holds (forearm plank, tuck L-sit, dead/active/flexed-arm hang, wall sit, split-squat hold) and 7 strength progressions (incline/decline push-up, incline row, negative and strict pull-up, box squat, single-leg box squat) | `src/data/seed/train/exercises.ts`, `src/data/seed/demos/train.ts` |
| Demos | **Fixed**: feet tilted whenever the body leaned (wall tibialis raises showed the toes up at rest; knee-to-wall lifted the heel and the back knee), and the pancake fold floated off the floor | `src/demo/poses.ts`, `src/data/seed/demos/lower.ts` |
| Saved data | Store **version 3** keeps your level per track (old data migrates, nothing lost) | `src/store/useUserStore.ts`, `src/store/migrate.ts` |

## Milestone 5 — “Find your cause”, a guided check

| | Deliverable | Where |
|---|---|---|
| Check | **“Find your cause”** — a guided check from any muscle or joint page (*Is this your pain?*), the Chain tab, or a pain area on the body map (*Which one is it? Find the source*). Which side → a safety screen (the region's red flags stop it) → where it hurts → up to 5 movements that bring it on → pressing up to 4 likely trigger points on the 3D body → one self-test per driver of the likely source. About 3–5 minutes, never more than 16 questions; Back changes any answer | `src/data/check.ts`, `src/features/check/` |
| Result | **Ranked and explained**: *Most likely / possible / ruled out*, every point traced to an answer (“Side raise — ‘around shoulder height’: a painful arc…”). Drivers marked *Likely yours · Ruled out · Not tested*. It can also land on what isn't a trigger point — a cuff tendon, the AC joint, the lower neck, a stiff (frozen) shoulder — with what to do and when to see a clinician | `src/features/check/components/ResultView.tsx`, `src/data/seed/checks/conditions.ts` |
| Plan | **Built only from what tested positive**: release for the points that reproduced the pain (that side only), calming work for a tendon, one fix per positive driver, then rebuilding. **Start** runs it set by set (under 20 min); one tap adds it to your routine. Saved, and shown on the Chain tab with ✓/✕ on each driver | `src/data/check.ts`, `src/features/session/SessionScreen.tsx` |
| Tests | **10 movement questions** (side raise with the 60–120° painful arc drawn on, full-can hold, resisted turn-out, palm-up push, cross-body, hand up the back, turn-out range, three neck movements) and **11 new self-tests** so every common driver has a test of its own — e.g. serratus (resisted forward raise) vs lower trapezius (prone diagonal arm lift), which used to share one | `src/data/seed/checks/` |
| Demos | **33 new animated demos** for every movement question and self-test, and an **angle gauge** in the demo engine that shades the range to watch (painful arc, pass zones) | `src/data/seed/demos/checks.ts`, `src/demo/draw.ts` |
| Chain | No arrow is pre-selected any more (a highlighted one read like a diagnosis); a tapped one says *Possible cause 2 of 5 · not a diagnosis* | `src/features/structure-detail/components/` |

### Sharper demos — see exactly what is done

| | Deliverable | Where |
|---|---|---|
| Figure | **Shaded in 3D** (light from above-left, round limbs and joints), a **face and hair** so you can tell which way the head turns, the **shoulder blades and spine drawn on the back** — the blades rotate up and wrap forward with the arm, and **winging shows in amber** — and a floor grid for depth | `src/demo/draw.ts`, `src/demo/rig.ts` |
| Tests | **Arrows** for resisted tests (where the partner pushes, which way you push or pull), the **failing result shown** in the serratus and blade-control tests (the blade's edge lifting off), and a faint outline of the start on range tests (turn-out, hand up the back, the three neck movements) | `src/data/seed/demos/checks.ts` |
| Player | **Drag sideways to turn the figure**; *Front · Side · Back · Top*; **Step 1…n** freezes any position; **½×** slow motion; **full screen**. Sessions keep it simple: play/pause and drag | `src/components/exercise/ExerciseDemo.tsx` |

Milestone 4 added the realistic look, the Strengthen card, 15 strengthening drills and the Z-Anatomy import; milestone
3 the animated demos and the set-by-set player.

Totals: **89 structures** (84 muscles + spine, hip, ankle, wrist), 110 trigger points, 58 pain zones, 42 kinetic
links (40 with a self-test), 355 exercises with demos, 36 self-tests and 10 movement questions with demos, 4 non-muscle
sources, 21 red flags, 5 skills, 26 Train tracks (78 levels), 4 of them the days of the Hybrid program.

Architecture, the 3D pipeline, the demo engine, the guided check and the atlas import:
[`ARCHITECTURE.md`](ARCHITECTURE.md). Importing Z-Anatomy step by step: [`tools/atlas/README.md`](tools/atlas/README.md).

## Quick start

Requires Node.js 22 LTS or 24 LTS, and Git (EAS Build uses it). On Windows, run the script from Git Bash or WSL.

```bash
# from the folder that contains this kit
bash calisthenics-anatomy/setup.sh            # creates ./calisthenics-anatomy-app and installs everything
cd calisthenics-anatomy-app
npx expo start -c                              # press i / a, or scan with Expo Go (SDK 57)
```

`setup.sh` creates a `blank-typescript` Expo app **pinned to Expo SDK 57** (React Native 0.86 — what this kit was
written and checked against; NativeWind 4.2.7, three 0.187), copies the kit in, installs dependencies with
`npx expo install` (so native versions match the SDK), writes the app's name, scheme, dark UI, Expo Router plugin and
package / bundle id into `app.json`, sets the expo-router entry and scripts, then runs every check. SDK 58 (October
2026) changes Expo Router's navigation core: upgrade later with `npx expo install expo@^58 --fix` and its release
notes, not by un-pinning the template.

## The 3D body

The kit ships the **Z-Anatomy** body (`assets/anatomy/atlas.bin`, 200 meshes, ~263k triangles, CC BY-SA 4.0 —
see `assets/anatomy/LICENSE.txt`); `setup.sh` copies it into the app and the About page (from Body and Progress) shows its credit line. Without
that file the app falls back to its built-in parametric body.

## Install it on your phone (EAS Build)

Expo builds the app in its cloud; `eas.json` is included. From `calisthenics-anatomy-app`:

```bash
npx eas-cli@latest login                                   # a free Expo account (expo.dev/signup)
npx eas-cli@latest build -p android --profile preview      # an .apk you install directly
```

The first build asks to create the EAS project and a new Android keystore — answer yes to both (the project id is
written into `app.json`, the keystore is kept in your Expo account). The Free plan has up to 15 Android and 15 iOS
builds a month in a low-priority queue. When it finishes, open the link (or scan the QR code) on the phone, allow
the browser to install apps, and install. No Expo Go needed — the app is standalone and works offline.

- **Updating:** install the new .apk over the old one; everything saved stays. Every build gets the next build number
  (`autoIncrement` in `eas.json`; EAS keeps the count), and Android refuses an .apk with a lower number than the
  installed one. Uninstalling first would get around that, but deletes everything the app saved.
- **Google Play:** `npx eas-cli@latest build -p android --profile production` (an .aab), then
  `npx eas-cli@latest submit -p android`.
- **iPhone:** needs a paid Apple Developer account. `npx eas-cli@latest device:create` registers your iPhone, then
  `build -p ios --profile preview` installs from a link; `--profile production` + `submit -p ios` goes to TestFlight.
- **Expo Go instead of a build:** Expo Go from the store runs one SDK version at a time. If it won't open this
  SDK 57 project, get Expo Go for SDK 57 from [expo.dev/go](https://expo.dev/go).
- **Your own id:** the package / bundle id is `com.calisthenicsanatomy.app`. To use yours, run
  `APP_ID=com.yourname.calisthenics bash calisthenics-anatomy/setup.sh` (or later
  `APP_ID=… node scripts/configure-app.mjs`) before the first store upload — it can't change after that.

Manual install:

```bash
npx expo install expo-router expo-linking expo-constants expo-status-bar expo-haptics \
  react-native-screens react-native-safe-area-context react-native-svg \
  react-native-reanimated react-native-worklets expo-gl expo-keep-awake expo-asset expo-file-system \
  @react-native-async-storage/async-storage @expo/vector-icons expo-observe expo-application expo-notifications
npx expo install babel-preset-expo -- --save-dev
npm install nativewind@^4.2.7 zustand three@^0.187.0
npm install --save-dev tailwindcss@^3.4.17 prettier-plugin-tailwindcss@^0.5.11 tsx @types/three@^0.187.0 @types/node
npm pkg set main=expo-router/entry
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run typecheck` | `tsc --noEmit` (strict, `noUncheckedIndexedAccess`) |
| `npm run validate:data` | content integrity + 3D checks (anchors, every X on its muscle) + stale-scene / stale-atlas check + every muscle has a strengthening drill or note + Mode A rankings |
| `npm run build:scene` | regenerate the shipped 3D scene after editing models, anchors or zone volumes |
| `npm run check:3d` | pack round-trip, picking smoke test, zone heat coverage, timings, the pace of the 3D views on slow and fast phones |
| `npm run check:demos` | every drill, self-test and movement question has a demo and up-to-date pictures; on the drawn body, over the whole loop: nothing through the floor or the props, planted hands and feet stay put with the fingers the right way, hands stay out of the trunk, joints stay within their range, nothing jumps, cues fit |
| `npm run check:mix` | the finder: everything found has all that was chosen, any two kinds give at least ten exercises (or eight pairs in turns), the number on each button is what a tap gives, from any place in a list the next one is right, made routines are varied and not too hard, typed combinations |
| `npm run check:session` | every drill, skill routine, Strengthen card and Train level expands into a sane set-by-set session and continues from any step; check rules; saved-data migration |
| `npm run check:progress` | history and graphs: days and ranges across time zones, what counts as a result, pain, levels, limits (a full history fits the phone's storage), axes, saved-data migration |
| `npm run check:watch` | the watch: every message a heart-rate sensor can send, a session's curve, what the watch is told in every session the app can build, and the sensor connection against a make-believe Bluetooth |
| `npm run check:native` | the native code the app relies on (heart-rate module, notifications) is really linked in, and speaks the same language as the TypeScript side |
| `npm run check:checks` | the guided check: scripted answer sets land where they should (source, drivers, plan, red-flag stops, assess-first), and every muscle, joint and pain zone runs to a result with no repeated question and a plan under 25 min |
| `npm run demo:sheets` | contact sheets of the demos (key poses + cues) as SVG, PNG too if `rsvg-convert` is installed; `-- pv_,as_` for the check's |
| `npm run import:atlas -- <dir>` | import a Blender export of Z-Anatomy (see `tools/atlas/README.md`); `-- --remove` goes back to the built-in body |
| `npm run check:atlas` | the whole atlas pipeline on a synthetic atlas: names, orientation, skeleton → segments, trigger points, zones, file round-trip |

## Try these flows

- **Train → Flexibility → Pike & Hamstrings:** the level test plays its demo; answer *My ankles or toes* → *Your
  level: 2 · Fold*, with the seated pike and the active pike lifts at level 2. **Start level 2** runs them (~5 min).
  Back on Train, the play button beside *Flexibility* now runs every track you've tested. Tap *Level 3* and Start to train
  there instead — it becomes your level; *Retest* takes the test again.

- **Supraspinatus → Pain → *Find your cause*:** Right → *None of these* → *Top of shoulder blade*. The
  side raise shows the painful arc in red (60–120°) and the top of the lift in amber; pick *Around shoulder height*.
  Then the full-can hold, cross-body hug and two neck movements, then press the X's on the 3D body — the supraspinatus
  first, then the upper trapezius and the **lower trapezius, whose trigger point sends pain up to the top of the
  shoulder blade**. Finish the five driver tests (fail only the prone diagonal arm lift): *Most likely:
  Supraspinatus*, the lower trapezius *Likely yours*, the other four *Ruled out*, and an 11-minute plan.
- **Same check, but *Look up over your shoulder* brings it on and no X does:** the result points at the lower neck,
  with neck care instead of release.
- **Tilt your ear away → *Tingling down the arm*:** the check stops and shows the nerve red flag.
- **Back on the Chain tab:** *Your check* sums it up and the graph marks each driver ✓ / ✕.
- **Body → tap the top of the shoulder blade → *Which one is it? Find the source*:** the same check from the
  pain area (no “where” step).
- **Exercises → search “supra” → Supraspinatus:** under the 3D card, *Strengthen* lists its drills; **Start** runs them
  set by set (about 11 minutes). On *Masseter* it explains why the jaw isn't trained for strength.
- **Exercises → Mobility → Strength:** 37 exercises do both at once, Cossack Squat first. **Watch all 37** plays them one
  after the other: *Next: Dead Hang*. Back, add *Back* and 19 are left; **Routine of 6** opens *Strength + Mobility · Back*
  with Start. *Clear*, then *Stability* and *Back*: Bird Dog, Bird-Dog Row, Side Plank…
- **Exercises → Release → Strength:** 28 pairs, each under its muscle: *Glute & Piriformis Ball Release*, then *Glute Bridge*.
- **Exercises → Release → Shoulders → Subscapularis Armpit Release:** its page — the demo, the dose, Start, how to do it
  and the muscles it works. Search a muscle (“hamstrings”) and the exercises that work it come up too.
- **Body → Explore:** the realistic body — fibred muscle, white tendons at the wrists and ankles, darker creases
  between muscles. Select a muscle and its referral area glows and pulses on top.
- **Train → Handstand → Start prehab:** the player runs the whole prehab block — 9 drills, ~25 min. Release
  spots count down, rep sets wait for *Done*, rests show what is next, and left-side sets show the demo mirrored.
- **Any exercise → its page:** the demo plays (tap it to pause). Drag it sideways to turn the figure, pick
  *Back* to watch the shoulder blades, tap *Step 2* to freeze the working position, *½×* for slow motion, or the
  expand button for full screen. In *Reduce motion* it shows a still of the working position until you press play.
- **The check's *Resisted Forward Raise (Serratus Check)*:** the amber arrow shows where the partner presses; step 3
  shows what failing looks like — the blade's inner edge lifting off the ribs, in amber.
- **Train → My routines → ▶:** the same player for your own routine, ordered release → mobility → strength. The row
  then shows when you last finished it.
- **Any session → *Finish here* → *See your progress*:** what you did is on the graphs: today's holds and reps, pain
  before and after. *Whole day* adds the sets up; *History* opens the session set by set.
- **Progress → Levels:** each tested track's level over time. Tap a track to retest it and come back: the new
  test is on the graph.
- **Train → watch icon → *Buzz on your watch* → *Send a test*:** the watch buzzes; press *Done* on it and the app says
  that it got through. Then start any session and put the phone down.
- **Same panel → *Find my watch or strap*** (with the broadcast running on the watch): pick yours, and its heart rate is
  there — here, and in every session from then on. *Rest until you've recovered* → *120* makes rests wait for it.
- **In a session → swipe from the edge → Save & leave:** a *Continue* card appears on Train and opens the same set. Close the app in the middle of a session instead, and the card is there too.
- **Body → Explore → Back → tap the top of the shoulder blade:** the trapezius (or the back of the deltoid)
  covers the supraspinatus there, so the card adds *Under it here: Supraspinatus*; tap it and the depth switches to
  Deep to show it. The same works anywhere — on the calf it offers the soleus, plantaris and tibialis posterior.
- **Exercises → search “suprasonatus”:** no exact match, so the closest spellings are shown — Supraspinatus first.
- **Body → tap the outer elbow:** the zone glows red and the muscles that refer there light up with their X's —
  wrist extensors, brachioradialis, supinator, triceps, supraspinatus and now the anconeus.
- **Exercises → search “de quervain” or “thumb side of wrist”:** the new zone lights up the thumb extensors (APL & EPB).
- **Exercises → search “behind the eye”:** splenius cervicis joins the forehead-and-eye sources.
- **Gastrocnemius → Pain → TrP1 (medial head):** the heat moves from the calf to the arch of the foot.
- **Hip joint → Chain:** short adductors cap the straddle upstream; downstream, stiff hips push the low back into
  rounding (Van Dillen 2008).

## Editing

**3D body.** Change a muscle's forms in `src/data/seed/anatomy3d/muscles.ts` (or a trigger-point anchor in
`markers.ts`, a zone in `zones.ts`), run `npm run build:scene`, and keep `npm run validate:data` clean.

**Demos.** Each drill's demo is a few key poses in `src/data/seed/demos/*.ts` — anatomical angles (hip flexion,
shoulder abduction, knee bend…), props, the glowing target area and a cue per key. Base postures and helpers are in
`src/demo/poses.ts`; the conventions are at the top of `src/demo/types.ts`. Run `npm run check:demos`; it also says which
pictures are out of date — `node tools/pictures/render.mjs <id>` draws them again (needs esbuild and playwright). For a
quick look, `npm run demo:sheets -- <id-fragment>` writes contact sheets of the key poses to `demo-sheets/`.

## Verification status

Type-checks strictly; `validate:data`, `check:3d`, `check:demos`, `check:mix`, `check:session`, `check:progress`,
`check:watch`, `check:native`, `check:checks` and `check:atlas` pass with 0 errors. Screens were rendered from the real components in headless Chrome (the 3D views through a WebGL2
stand-in that runs the app's own shaders, picking and packed scene), and a phone-size browser test played demos, ran a
full guided session, a Strengthen session and a complete “Find your cause” check — Back, every stage, the result, its
plan as a session, the marks on the Chain tab, and the check from a pain area on the 3D body — the tabs and every page
(programs, skills, routines, exercises, the finder — its numbers, its lists, one exercise after the other, the routines it makes — and the search), the Train tracks (level test,
your level saved, switching levels, a level session and today's session), used the demo player:
drag to turn, the view buttons, freezing on a step, half speed and full screen, left and continued sessions, and read
every graph on months of made-up training (that test harness is not part of this kit). For the watch, the release build
also ran on Android 15 and 16 emulators, with a simulated heart-rate sensor on their Bluetooth and a stand-in for Garmin
Connect that hears the notifications and presses their buttons, and once more set to Hebrew (the app, in English, stays
left to right); **on a real watch it's still to be tried**: whether
Garmin Connect passes the buttons on, and the Fenix 8's broadcast. The atlas pipeline was run end to end on
a synthetic atlas, including loading it in the app; **the real Z-Anatomy file could not be downloaded in the build
environment**, so the Blender exporter has only been syntax-checked — read the import report on your first run.
The Android build (EAS) has been installed and run on a phone; iOS hasn't been tried. Watch the demo frame rate on
older phones (shading adds ~50 gradients a frame; see ARCHITECTURE.md §6 if it stutters) and, after an import, loading
the atlas file (ARCHITECTURE.md §11).

## About the models

The built-in body map is a **stylised, procedurally generated anatomical mannequin** (muscles from real
origin/insertion landmarks, layered deep → superficial — simplified shapes, not a scan; ~820 KB, no assets), drawn in
a realistic material. For scan-quality anatomy, import **Z-Anatomy** (BodyParts3D-based, CC BY-SA 4.0) with
`tools/atlas/` — about 15 minutes, once; the licence requires attribution and share-alike for the model file (see
`tools/atlas/README.md`). The demos use a separate figure: a jointed skeleton built for clear movement, drawn in 3D as
a human body from **MakeHuman**'s base mesh (CC0 1.0 — no attribution required; rebuilt with `tools/human/`), which the
pictures in lists show too, and as a simple drawn mannequin when 3D is unavailable.

## Medical note

Educational, not diagnostic. Every muscle page leads with a red-flag safety check and every trigger point lists
what to rule out first. The guided check starts with the region's red flags, stops on nerve or other warning signs,
says when a result isn't a trigger point, and words every result as *likely / possible* — single shoulder tests are
weak on their own (positive likelihood ratios of roughly 2–4), so it always combines several. Have a physiotherapist
or physician review the content, including the check's tests and weights, before release.
