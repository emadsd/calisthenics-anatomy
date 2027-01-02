/**
 * Domain schema — Calisthenics anatomy, trigger points & kinetic chains.
 *
 * Design rules
 * 1. Every entity has a stable string ID with a type prefix ("mus_supraspinatus", "trp_…").
 *    Template-literal ID types make it a compile error to pass a PainZoneId where a
 *    StructureId is expected.
 * 2. Each relation is stored ONCE, on the side that owns it. Reverse lookups
 *    ("which trigger points refer to this zone?") are built as indexes in
 *    src/data/repository.ts — there are no mirrored arrays to keep in sync.
 * 3. Content is plain serialisable data (no functions, no Dates) so the same shape can be
 *    bundled with the app, cached in SQLite, or synced from a CMS later.
 * 4. 3D geometry is authored for the body's RIGHT side as surface anchors on a parametric
 *    mannequin (segment, position along it, angle around it). The renderer builds the meshes and
 *    mirrors them (x → −x) for the left side.
 */

// ─── IDs ────────────────────────────────────────────────────────────────────────────────

export type MuscleId = `mus_${string}`;
export type JointId = `jnt_${string}`;
export type StructureId = MuscleId | JointId;
export type TriggerPointId = `trp_${string}`;
export type PainZoneId = `pz_${string}`;
export type KineticLinkId = `kl_${string}`;
export type ExerciseId = `ex_${string}`;
export type SkillId = `sk_${string}`;
export type EquipmentId = `eq_${string}`;
export type AssessmentId = `as_${string}`;
export type RedFlagId = `rf_${string}`;
export type RegionId = `rg_${string}`;
export type ProvocationId = `pv_${string}`;
export type ConditionId = `cd_${string}`;
export type TrackId = `tr_${string}`;

export const isStructureId = (v: unknown): v is StructureId =>
  typeof v === 'string' && (v.startsWith('mus_') || v.startsWith('jnt_'));
export const isTriggerPointId = (v: unknown): v is TriggerPointId =>
  typeof v === 'string' && v.startsWith('trp_');
export const isPainZoneId = (v: unknown): v is PainZoneId =>
  typeof v === 'string' && v.startsWith('pz_');
export const isSkillId = (v: unknown): v is SkillId => typeof v === 'string' && v.startsWith('sk_');

// ─── Shared value types ─────────────────────────────────────────────────────────────────

export interface Range {
  min: number;
  max: number;
}
/** A single value or an inclusive range, e.g. 12 or { min: 8, max: 12 }. */
export type Amount = number | Range;

/** How deep the tissue sits under the skin — drives the 3D layering and the X-ray mode. */
export type Layer = 'superficial' | 'intermediate' | 'deep';

// ─── 3D geometry (authored for the body's RIGHT side; the renderer mirrors it) ─────────────

/** Lofted segments of the parametric mannequin — see src/anatomy3d/body.ts. */
export type SegmentId =
  | 'head'
  | 'neck'
  | 'torso'
  | 'pelvis'
  | 'upper_arm'
  | 'forearm'
  | 'hand'
  | 'thigh'
  | 'shank'
  | 'foot';

/**
 * A point on the body. `s` runs along the segment axis (0 = top/proximal, 1 = bottom/distal);
 * `deg` goes around it: 0 front · 90 right side (lateral on limbs) · 180 back · 270 left side
 * (medial on limbs) — the foot uses 0 = top (dorsal), 180 = sole. `depth` (cm) lifts the point off
 * (+) or sinks it under (−) the base surface.
 */
export interface SurfaceAnchor {
  seg: SegmentId;
  s: number;
  deg: number;
  depth?: number;
}

/** A constant, or samples spaced evenly along the form (start → end). */
export type Profile = number | readonly number[];

/** Ribbon that follows a path over the body (long and fusiform muscles). */
export interface StrapForm {
  kind: 'strap';
  path: SurfaceAnchor[];
  width: Profile;
  thickness: Profile;
}
/** Ruled sheet between an origin line and an insertion line/point (fan and flat muscles).
 *  From `bridge` (0–1 along origin → insertion) onward the sheet spans freely instead of
 *  hugging the body — e.g. the armpit folds of pec major and lats. */
export interface SheetForm {
  kind: 'sheet';
  origin: SurfaceAnchor[];
  insertion: SurfaceAnchor[];
  thickness: Profile;
  bridge?: number;
}
/** Ellipsoid — joints and small deep muscles. Radii: [along axis, around, outward]. */
export interface BlobForm {
  kind: 'blob';
  at: SurfaceAnchor;
  radii: readonly [number, number, number];
}
/** Row of blocks between two anchors — vertebrae. */
export interface ColumnForm {
  kind: 'column';
  from: SurfaceAnchor;
  to: SurfaceAnchor;
  count: number;
  size: readonly [number, number, number];
}
export type Form3D = StrapForm | SheetForm | BlobForm | ColumnForm;

export interface Model3D {
  forms: Form3D[];
  /** Midline structure (spine): drawn once, never mirrored. */
  midline?: boolean;
  /** Within a layer, higher values are built later and drape over lower ones (default 0). */
  stackOrder?: number;
}

/** Sphere (`from` only) or capsule (`from` → `to`) on the body surface; radius in cm. */
export interface ZoneVolume {
  from: SurfaceAnchor;
  to?: SurfaceAnchor;
  radius: number;
}

/**
 * research   – supported by peer-reviewed studies
 * clinical   – established clinical model / expert consensus (e.g. Travell & Simons maps)
 * heuristic  – coaching heuristic: plausible and widely used, weakly studied
 */
export type EvidenceLevel = 'research' | 'clinical' | 'heuristic';

export interface Reference {
  citation: string;
  year: number;
}

// ─── Regions ────────────────────────────────────────────────────────────────────────────

export interface BodyRegion {
  id: RegionId;
  name: string;
}

// ─── Structures (muscles & joints share one table so links can target either) ────────────

interface StructureBase {
  id: StructureId;
  name: string;
  /** Compact label for graph nodes and chips (defaults to name). */
  shortName?: string;
  aliases: string[];
  regionId: RegionId;
  /** One plain-language sentence. */
  summary: string;
  /** Calisthenics-specific role, one bullet each. */
  calisthenicsRole: string[];
  /** 3D form(s), right side. */
  model: Model3D;
  /** 'summary' = linked structure whose protocols are not authored yet. */
  coverage: 'full' | 'summary';
}

export interface MuscleAction {
  joint: string;
  motion: string;
}

export type PartnerTendency = 'overactive' | 'underactive' | 'tight';

/** Functional anatomy: who helps / opposes this muscle, and how that partner typically behaves
 *  when THIS muscle is the one in trouble. */
export interface FunctionalPartner {
  structureId: StructureId;
  role: 'synergist' | 'antagonist';
  action: string;
  tendency: PartnerTendency;
  note: string;
}

export interface Muscle extends StructureBase {
  kind: 'muscle';
  id: MuscleId;
  latinName: string;
  layer: Layer;
  origin: string;
  insertion: string;
  innervation: { nerve: string; roots: string };
  actions: MuscleAction[];
  partners: FunctionalPartner[];
}

export interface MobilityBenchmark {
  motion: string;
  benchmark: string;
  assessmentId?: AssessmentId;
}

export interface Joint extends StructureBase {
  kind: 'joint';
  id: JointId;
  segments: string;
  benchmarks: MobilityBenchmark[];
  /** What typically stiffens / restricts it. */
  mobilityDrivers: string[];
}

export type Structure = Muscle | Joint;

// ─── Trigger points & pain zones ─────────────────────────────────────────────────────────

/** Travell & Simons convention: essential = solid zone (almost always present),
 *  spillover = stippled zone (present in some people). */
export type ReferralIntensity = 'essential' | 'spillover';

export interface Referral {
  painZoneId: PainZoneId;
  intensity: ReferralIntensity;
}

export interface TriggerPoint {
  id: TriggerPointId;
  structureId: MuscleId;
  /** Short code shown on chips, e.g. "TrP1". */
  code: string;
  name: string;
  depth: Layer;
  prevalence: 'common' | 'occasional';
  location: string;
  palpation: string;
  /** Where the "X" sits on the 3D body (right side). */
  anchor: SurfaceAnchor;
  referrals: Referral[];
  symptoms: string[];
  /** Calisthenics movements / habits that typically aggravate it. */
  aggravatedBy: string[];
  perpetuatingFactors: string[];
  /** "Not a trigger point if…" — differential cues that should redirect to a clinician. */
  ruleOut: string[];
  /** Shown when no release exercise targets this point (e.g. tendon attachment, neck). */
  releaseNote?: string;
}

export interface PainZone {
  id: PainZoneId;
  name: string;
  clinicalName: string;
  regionId: RegionId;
  /** 3D volumes covering the area on the body surface (right side). */
  volumes: ZoneVolume[];
  /** Words people actually type ("side stitch", "pinky") — feeds search. */
  searchTerms: string[];
}

// ─── Kinetic chain ("what affects what") ────────────────────────────────────────────────

export type DeficitState =
  | 'hypomobile' // joint lacks range
  | 'shortened' // muscle lacks length / is stiff
  | 'weak'
  | 'inhibited' // capable, but switched off / poorly timed
  | 'overactive'
  | 'overloaded'
  | 'compensating';

export type LinkMechanism =
  | 'rom_restriction'
  | 'altered_kinematics'
  | 'load_transfer'
  | 'compensation';

export interface KineticNodeRef {
  structureId: StructureId;
  state: DeficitState;
}

/** A directed causal edge: cause (in a deficit state) → effect (in a resulting state).
 *  For structure X: links whose effect is X are its UPSTREAM drivers,
 *  links whose cause is X are its DOWNSTREAM consequences. */
export interface KineticLink {
  id: KineticLinkId;
  cause: KineticNodeRef;
  effect: KineticNodeRef;
  mechanism: LinkMechanism;
  /** ≤ 90 chars, used in compact UI. */
  summary: string;
  explanation: string;
  /** Prior for how often this chain is the real driver: 1 occasional … 3 very common. */
  strength: 1 | 2 | 3;
  evidence: EvidenceLevel;
  references: Reference[];
  skillIds: SkillId[];
  assessmentIds: AssessmentId[];
  fixExerciseIds: ExerciseId[];
}

// ─── Exercises ───────────────────────────────────────────────────────────────────────────

export type ExerciseCategory = 'release' | 'active_mobility' | 'stability';

export type ReleaseTechnique =
  | 'sustained_compression'
  | 'pin_and_move'
  | 'rolling'
  | 'segmental_mobilization';

export interface ReleaseDosage {
  kind: 'release';
  spots: Amount;
  secondsPerSpot?: Amount;
  repsPerSpot?: Amount;
  perSide: boolean;
}
export interface RepsDosage {
  kind: 'reps';
  sets: Amount;
  reps: Amount;
  perSide: boolean;
  /** Human-readable tempo, e.g. "2 s up · 1 s pause · 3 s down". */
  tempo?: string;
  restSec?: number;
  note?: string;
}
export interface HoldDosage {
  kind: 'hold';
  sets: Amount;
  holdSec: Amount;
  /** Reps of the hold per set (for repeated short holds, e.g. lift-offs). */
  reps?: Amount;
  /** Keep moving for that long instead of holding still: burpees, climbers, high knees. */
  moving?: boolean;
  perSide: boolean;
  restSec?: number;
  note?: string;
}
export type Dosage = ReleaseDosage | RepsDosage | HoldDosage;

export interface ExerciseStep {
  text: string;
  /** Optional coaching cue displayed under the step. */
  cue?: string;
}

export interface EquipmentUse {
  equipmentId: EquipmentId;
  optional?: boolean;
}

interface ExerciseBase {
  id: ExerciseId;
  name: string;
  /** Other names people look for it by; only the search knows them. */
  aliases?: string[];
  summary: string;
  targets: { structureIds: StructureId[]; triggerPointIds?: TriggerPointId[] };
  equipment: EquipmentUse[];
  /** What to be able to do before trying it. Only on advanced exercises: lists say so, and a routine put together by
   *  the app leaves them out while there are others (src/data/mix.ts). */
  prerequisite?: string;
  setup: string;
  steps: ExerciseStep[];
  breathing?: string;
  coachingCues: string[];
  cautions: string[];
}

export interface ReleaseExercise extends ExerciseBase {
  category: 'release';
  technique: ReleaseTechnique;
  /** Target discomfort on a 0–10 scale. */
  pressure: Range;
  dosage: ReleaseDosage;
  /** Rolling that also holds a sore spot while the joint moves under it, as in pin & move. */
  pins?: true;
}
/**
 * What an exercise trains. Many train more than one thing at once — that is what the Exercises tab looks for when
 * several are chosen (src/data/mix.ts).
 *   strength   works against a load, the body's own weight included, that ends a set within a minute or so
 *   mobility   takes a joint to the end of its range, or makes you strong there
 *   stability  keeps the body or a joint steady: on one leg or the hands, against a turn or a sag, a shoulder blade in place
 *   power      as fast as possible
 *   cardio     gets you out of breath
 *   release    pressure on a sore spot. Held while the joint moves under it, it is mobility as well
 */
export type Quality = 'strength' | 'mobility' | 'stability' | 'power' | 'cardio' | 'release';
/** What mobility and strength work can train, the main thing first. */
export type Trains = readonly Exclude<Quality, 'release'>[];

export interface ActiveMobilityExercise extends ExerciseBase {
  category: 'active_mobility';
  trains: Trains;
  endRangeFocus: string;
  dosage: RepsDosage | HoldDosage;
}
export interface StabilityExercise extends ExerciseBase {
  category: 'stability';
  /** With power or cardio it is never offered as a drill to rebuild a weak or sore muscle (strengthPlanFor). */
  trains: Trains;
  /** False: not offered as such a drill either — many joints, or a skill, at once. It is still listed under its muscles.
   *  'gear': offered to those who choose its equipment on the muscle's page, not unasked. */
  drill?: false | 'gear';
  activationFocus: string;
  dosage: RepsDosage | HoldDosage;
  /** Done with dumbbells or a barbell: a session asks how heavy — each one of the pair, the only one, or the bar with its
   *  plates. */
  weight?: 'each' | 'one' | 'bar';
}
export type Exercise = ReleaseExercise | ActiveMobilityExercise | StabilityExercise;

export interface Equipment {
  id: EquipmentId;
  name: string;
  substitutes: string[];
}

// ─── Assessments & safety ────────────────────────────────────────────────────────────────

export interface Assessment {
  id: AssessmentId;
  name: string;
  purpose: string;
  equipment: EquipmentUse[];
  steps: string[];
  pass: string;
  ifFail: string;
  structureIds: StructureId[];
}

/** emergency = call emergency services now · urgent = medical care within ~24 h ·
 *  soon = book a clinician, stop aggravating training. */
export type Urgency = 'emergency' | 'urgent' | 'soon';

export interface RedFlag {
  id: RedFlagId;
  title: string;
  urgency: Urgency;
  signs: string[];
  possibleCauses: string;
  action: string;
  /** Why this is not a trigger point — the differentiator. */
  whyNotTrP: string;
  regionIds: RegionId[];
}

// ─── Guided check ("Find your cause") ───────────────────────────────────────────────────

/**
 * Where an answer points: a muscle/joint in the dataset or a non-muscle source (tendon, joint,
 * neck). `weight` +1 hint · +2 moderate · +3 strong; negative = counts against it.
 */
export interface CheckPointer {
  structureId?: StructureId;
  conditionId?: ConditionId;
  weight: number;
}

export interface ProvocationOption {
  /** Stable within its test, e.g. 'mid', 'top', 'no'. */
  id: string;
  label: string;
  /** What this answer means, in plain words — shown as the reason on the result. */
  meaning?: string;
  points: CheckPointer[];
  /** Answering this ends the check: show that red flag's action instead of a plan. */
  stop?: RedFlagId;
  /** The same movement already answers a self-test, so the check won't ask it again. */
  answers?: { assessmentId: AssessmentId; result: 'pass' | 'fail' };
}

/**
 * "Which movement brings it on?" — a quick movement or resisted hold that reproduces (or doesn't)
 * the user's familiar pain. Answers move the odds between possible sources.
 */
export interface ProvocationTest {
  id: ProvocationId;
  name: string;
  /** The question asked after doing it. */
  question: string;
  steps: string[];
  caution?: string;
  /** Complaints it helps with… */
  zoneIds: PainZoneId[];
  /** …and structures it helps confirm or rule out (asked from their pages). */
  structureIds: StructureId[];
  /** 1 = ask first … 3 = ask last (when the check has room). */
  rank: 1 | 2 | 3;
  options: ProvocationOption[];
  evidence: EvidenceLevel;
  references: Reference[];
}

/** A non-muscle source a check can point to (tendon, joint, neck) — what to do instead of release. */
export interface Condition {
  id: ConditionId;
  name: string;
  shortName: string;
  summary: string;
  advice: string[];
  /** When to stop self-managing and see a clinician. */
  seeClinician: string;
  /** Get assessed before following a self-treatment plan. */
  assessFirst?: boolean;
  /** Muscles involved — their drivers are still worth checking (e.g. cuff tendon → supraspinatus). */
  structureIds: StructureId[];
  exerciseIds: ExerciseId[];
  redFlagIds: RedFlagId[];
  regionIds: RegionId[];
  references: Reference[];
}

// ─── Calisthenics skills ────────────────────────────────────────────────────────────────

export interface SkillDemand {
  structureId: StructureId;
  requirement: string;
  assessmentId?: AssessmentId;
}
export interface SkillStabilizer {
  structureId: StructureId;
  role: string;
  priority: 1 | 2 | 3;
}
export interface SkillRestriction {
  structureId: StructureId;
  triggerPointIds: TriggerPointId[];
  effect: string;
}
export interface SkillComplaint {
  painZoneId: PainZoneId;
  likelyTriggerPointIds: TriggerPointId[];
  note: string;
}
export interface RoutineEntry {
  exerciseId: ExerciseId;
  /** Overrides the exercise's default dosage in this context (e.g. shorter pre-workout). */
  dosage?: Dosage;
  note?: string;
  /** Neighbours with the same letter are done in turns, a set of each. Two are a superset: a few seconds to change over,
   *  then the second one's rest. Three or more are a circuit: after every station its own rest. The rest also comes
   *  before the next block. */
  block?: string;
}
export interface SkillRoutine {
  release: RoutineEntry[];
  activeMobility: RoutineEntry[];
  stability: RoutineEntry[];
}

export interface CalisthenicsSkill {
  id: SkillId;
  name: string;
  family: 'balance' | 'push' | 'pull' | 'core' | 'flexibility';
  level: 'beginner' | 'intermediate' | 'advanced' | 'elite';
  summary: string;
  mobilityDemands: SkillDemand[];
  keyStabilizers: SkillStabilizer[];
  commonRestrictions: SkillRestriction[];
  commonComplaints: SkillComplaint[];
  readiness: { label: string; target: string }[];
  routine: SkillRoutine;
  redFlagIds: RedFlagId[];
}

// ─── Dataset ─────────────────────────────────────────────────────────────────────────────

// ─── Training tracks (Train tab) ────────────────────────────────────────────────────────

/** hybrid: its tracks are training days that take turns; the others run together in one session. */
export type TrackKind = 'hybrid' | 'flexibility' | 'isometric' | 'strength';
export type TrackLevelNo = 1 | 2 | 3;

/** One answer of a track's level test: what you saw → which level you train at. */
export interface TrackTestOption {
  level: TrackLevelNo;
  label: string;
}

export interface TrackLevel {
  level: TrackLevelNo;
  /** e.g. "Foundation". */
  name: string;
  /** What this level builds toward, in one line. */
  goal: string;
  /** In session order. Dosage overrides keep the level's dose (e.g. shorter holds at level 1). */
  exercises: RoutineEntry[];
  /** When to move up a level. */
  nextStep: string;
}

/** A graded training path for one quality (e.g. hamstring flexibility · pike): a self-test that
 *  places you at level 1–3, and the exercises for each level. */
export interface TrainingTrack {
  id: TrackId;
  kind: TrackKind;
  name: string;
  summary: string;
  structureIds: StructureId[];
  /** The level test; its demo is the assessment's. */
  test: { assessmentId: AssessmentId; question: string; options: TrackTestOption[]; /** How long it takes, when it isn't about one. */ minutes?: number };
  levels: TrackLevel[];
  /** Calisthenics skills this track feeds. */
  skillIds: SkillId[];
  /** Retest after this many weeks. */
  retestWeeks: number;
}

export interface Dataset {
  /** Content version (semver). Bump on any content change; persisted user data keeps IDs. */
  version: string;
  regions: BodyRegion[];
  structures: Structure[];
  triggerPoints: TriggerPoint[];
  painZones: PainZone[];
  kineticLinks: KineticLink[];
  exercises: Exercise[];
  skills: CalisthenicsSkill[];
  equipment: Equipment[];
  assessments: Assessment[];
  redFlags: RedFlag[];
  provocations: ProvocationTest[];
  conditions: Condition[];
  tracks: TrainingTrack[];
}
