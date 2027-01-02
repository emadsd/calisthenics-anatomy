/**
 * Exercise demo spec — a few key poses of a 3D mannequin, looped. Angles are anatomical and in
 * degrees; lengths in cm. The rig faces +z with its left side on +x and y up (like the 3D body map).
 *
 * Sign conventions (all relative to the parent segment):
 *   spine (lumbar · thorax · neck): flex + forward · side + toward the RIGHT · rot + turns RIGHT
 *   shoulder & hip: flex + forward · abd + away from the midline · rot + EXTERNAL
 *   scapula: pro + forward round the ribs (cm) · elev + up (cm)
 *   elbow / knee: + bent · forearm pron + palm turns down/back (0 = palm forward, anatomical)
 *   wrist: ext + back of the hand toward the forearm · dev + toward the thumb
 *   ankle: dorsi + toes up · inv + sole turns in · toe + toes up (extension)
 *   root: pitch + tips forward (90 = prone) · roll + tips toward the RIGHT side (90 = lying on the
 *   right side) · yaw + turns LEFT · twist + turns the front about the body's long axis toward the RIGHT
 */
import type { Vec3 } from '../anatomy3d/vec';

export type Side = 'R' | 'L';
export type Limb = 'armR' | 'armL' | 'legR' | 'legL';

/** Drawable body parts — also the names used for contacts, pins and framing. */
export type BodyPart =
  | 'pelvis' | 'glutes' | 'abdomen' | 'chest' | 'neck' | 'head' | 'jaw'
  | 'upperArmR' | 'forearmR' | 'handR' | 'upperArmL' | 'forearmL' | 'handL'
  | 'thighR' | 'kneeR' | 'shankR' | 'footR' | 'toesR'
  | 'thighL' | 'kneeL' | 'shankL' | 'footL' | 'toesL';

/** Shorthands accepted wherever a list of parts is expected. */
export type PartAlias = 'feet' | 'toes' | 'heels' | 'hands' | 'knees' | 'forearms' | 'back' | 'butt' | 'body';

/**
 * A point on the body surface. `s` runs along the part (0 = top/proximal, 1 = bottom/distal);
 * `deg` goes around it: 0 front · 90 right side (outer side on limbs) · 180 back · 270 left (inner
 * side on limbs). Hand: 0 palm · 90 thumb side · 180 back of hand. Foot: 0 top · 90 outer · 180 sole.
 * `out` lifts the point off the skin (cm).
 */
export interface SurfacePoint {
  part: BodyPart;
  s: number;
  deg: number;
  out?: number;
}

export interface ArmPose {
  /** Plane of elevation: 0 = raise out to the side (frontal plane), 30 = scapular plane,
   *  90 = straight forward, >90 = across the body. Applied before `flex`/`abd`. */
  plane?: number;
  flex?: number; abd?: number; rot?: number;
  pro?: number; elev?: number;
  /** Shoulder-blade winging: how far (cm) its inner border and lower tip lift off the ribs — for
   *  showing what a failed serratus / scapular-control test looks like. Drawn, not solved. */
  wing?: number;
  el?: number; pron?: number;
  ext?: number; dev?: number;
  /** −0.5 fingers lifted back · 0 open hand · 1 fist. */
  grip?: number;
  /** 0 fingers together … 1 spread wide. */
  spread?: number;
  /** 0 thumb resting … 1 thumb lifted out and back (abduction + extension). */
  thumb?: number;
}
export interface LegPose {
  flex?: number; abd?: number; rot?: number;
  kn?: number; dorsi?: number; inv?: number; toe?: number;
  /** 0 relaxed … 1 arch domed (short foot). */
  arch?: number;
}
export interface SpineRot {
  flex?: number;
  side?: number;
  rot?: number;
}
/** Where a hand presses on the body (self-massage): the arm reaches there by IK. */
export interface Reach extends SurfacePoint {
  /** fingers (default) · thumb · palm (flat hand) · back (of the hand) · fist */
  tool?: 'fingers' | 'thumb' | 'palm' | 'back' | 'fist';
  /** Which way the elbow points while reaching. */
  elbow?: 'down' | 'out' | 'back' | 'up' | 'front';
  /** Curl of the fingers (default: the tool's own) — e.g. a palm on the chest with the fingers hooked round its edge. */
  grip?: number;
}

export interface Pose {
  yaw?: number; pitch?: number; roll?: number; twist?: number;
  lumbar?: SpineRot; thorax?: SpineRot; neck?: SpineRot;
  /** Head nod on the top of the neck (+ chin down). */
  nod?: number;
  /** Mouth opening, degrees. */
  jaw?: number;
  /** 0 exhaled … 1 full breath (ribs and belly expand). */
  breath?: number;
  /** A jump: the body is this far (cm) above its support at this key, the top of the arc. The keys before and after it
   *  are the take-off and the landing; the way up and down is a real one, slowing at the top. No `hold` on it. */
  air?: number;
  /** The same for the first group of the first `balance` alone: the hands off the floor in an explosive push-up. */
  lift?: number;
  armR?: ArmPose; armL?: ArmPose; legR?: LegPose; legL?: LegPose;
  reachR?: Reach; reachL?: Reach;
  /** Named animated surface points used by props and pins (e.g. where the roller is). */
  at?: Record<string, SurfacePoint>;
}

export interface Key {
  pose: Pose;
  /** Seconds to move into this pose from the previous key (the first key: from the last one). */
  dur: number;
  /** Seconds to stay in it. */
  hold?: number;
  /** One short coaching line shown while moving into / holding this pose. */
  cue?: string;
  /** What stays where it is on the way into this key, when it isn't the demo's own `pin`: in a burpee the hands while the
   *  feet jump back, then the feet. Hands or feet named here that rest on the floor carry the body on that move. Each
   *  move starts from where the one before it left the body. */
  pin?: (BodyPart | PartAlias)[] | PointRef;
  /** Hands or feet in the air at this key, however close to the floor they are: the ones that step in a crawl. */
  off?: (BodyPart | PartAlias)[];
}

/** Joint centres a prop or pin can refer to. */
export type JointName =
  | 'palmR' | 'palmL' | 'palms' | 'wristR' | 'wristL' | 'ankleR' | 'ankleL'
  | 'kneeR' | 'kneeL' | 'hipR' | 'hipL' | 'root' | 'c7' | 'headTop';

/**
 * A point in space: on the body surface, a named animated surface point, a joint, the lowest point
 * under some parts (or a prop, by its id), a spot fixed relative to where the body starts (`rel`: cm from the pelvis in
 * the body's own frame — x left, y up, z front) or, by its height over the floor, to where the body starts (`spot`), or a
 * place on a barbell listed before (`on` its id): `at` cm from its middle to the body's left — of a landmine, from the hand
 * to its free end.
 */
export type PointRef =
  | SurfacePoint
  | { anchor: string }
  | { joint: JointName }
  | { below: (BodyPart | PartAlias | string)[] }
  | { rel: Vec3 }
  | { spot: readonly [left: number, height: number, front: number] }
  | { on: string; at: number };

export type PropSpec =
  /** Lacrosse ball (or a peanut: two balls `pair` cm apart across the body). */
  | { kind: 'ball'; id?: string; at: PointRef; r?: number; pair?: number }
  /** Foam roller lying across the body at the contact point (`centred`: its middle on the body's midline). */
  | { kind: 'roller'; id?: string; at: PointRef; r?: number; len?: number; along?: 'across' | 'along'; centred?: boolean }
  /** Rolled towel / cushion. */
  | { kind: 'towel'; id?: string; at: PointRef; r?: number; len?: number; along?: 'across' | 'along' }
  /** Wall tangent to a prop (e.g. the ball behind the back), through a point, or just clear of some body parts
   *  (`against`, with `face`), square to the body (or on its side `face`), `gap` cm further out; fixed. */
  | { kind: 'wall'; touch: PointRef | { prop: string } | { against: (BodyPart | PartAlias)[] }; face?: 'front' | 'back' | 'left' | 'right'; gap?: number }
  /** Pull-up bar through the hands; fixed. */
  | { kind: 'bar'; at: PointRef; len?: number }
  /** Box (bench, block, table top) whose top face is at `top`; down to the floor unless `height`
   *  is set (then a slab on legs); `size` = [across the body, front-to-back]; `shift` moves it to the body's
   *  left and front (cm); fixed. */
  | { kind: 'box'; top: PointRef; size: [width: number, depth: number]; height?: number; turn?: number; shift?: [left: number, front: number] }
  /** Elastic band between two points, over the ones between (`via`): round the back, under the feet. `wide` makes it a
   *  long loop: two strands, this far apart at either end (cm to the body's left, up, and front) and joined there, round
   *  whatever it is hooked on. */
  | { kind: 'band'; from: PointRef; to: PointRef; via?: PointRef[]; wide?: readonly [from: Vec3, to: Vec3] }
  /** Band looped round the fingers of a hand. */
  | { kind: 'loop'; hand: Side }
  /** Short loop band round both legs, `s` along each part; or, round one part, a belt. */
  | { kind: 'cuff'; round: [BodyPart] | [BodyPart, BodyPart]; s: number; width?: number }
  /** What a band can be hooked on, `at` a `spot`: a post this high, or a heavy dumbbell lying on the floor; fixed. */
  | { kind: 'post'; at: readonly [left: number, height: number, front: number] }
  | { kind: 'anchor'; at: readonly [left: number, front: number] }
  /** Dumbbell held in a hand: a light one, or a `heavy` one with hexagonal heads that can stand on the floor (name its
   *  `id` in `support` or `balance`). `lever` = a light one held at one end, pointing out of the thumb side. */
  | { kind: 'dumbbell'; id?: string; hand: Side; lever?: boolean; heavy?: boolean }
  /** One heavy dumbbell in both hands: `upright`, the palms under its top head (goblet); `swing`, one head between the
   *  palms and the rest hanging on in line with the arms; or level from palm to palm. */
  | { kind: 'goblet'; id?: string; upright?: boolean; swing?: boolean }
  /** A heavy dumbbell on a strap, straight down from a belt. */
  | { kind: 'hung'; at: PointRef; down: number }
  /** Barbell from palm to palm and on to both sides, with a plate at each end (`plate` = its radius, 0 = a bare bar). */
  | { kind: 'barbell'; id?: string; len?: number; plate?: number }
  /** Barbell with one end in a holder on the floor (`base`: to the body's left and front of where it starts) and the other
   *  in the hands, its plate just below them. `len` = from the holder to the hands; they have to travel on that circle. */
  | { kind: 'landmine'; id?: string; base: readonly [left: number, front: number]; hold: 'palmR' | 'palmL' | 'palms'; len: number; plate?: number };

export type Tone = 'pain' | 'mob' | 'stab';

/** Glowing target area on the body. */
export interface Focus {
  at: SurfacePoint | { anchor: string };
  /** Size along / across the part, cm. */
  len?: number;
  wid?: number;
  tone?: Tone;
}

/** Colour of a gauge band: the demo tones plus amber for "watch this part". */
export type GaugeTone = Tone | 'warn';

/**
 * Angle guide drawn behind a moving limb — shaded bands of its range, e.g. the 60–120° painful arc
 * of a side raise. Angles run from the limb hanging straight down (0) to straight up (180), in the
 * plane set by `plane` (like ArmPose.plane: 0 = out to the side, 30 = scapular plane, 90 = forward).
 */
export interface Gauge {
  joint: 'shoulderR' | 'shoulderL' | 'hipR' | 'hipL';
  plane?: number;
  /** Radius, cm (default 40 at the shoulder, 55 at the hip). */
  r?: number;
  bands: { from: number; to: number; tone?: GaugeTone }[];
  /** Tick marks, degrees — e.g. [90] for shoulder height. */
  ticks?: number[];
}

export interface DemoView {
  /** Camera position around the body: 0 in front · −90 at its right side (default) · 90 left · 180 behind. */
  yaw?: number;
  /** Degrees above the horizon. */
  elev?: number;
  /** Parts to frame (default: the whole body and props). */
  crop?: (BodyPart | PartAlias)[];
  /** Extra margin around the framed parts, as a fraction (default 0.1). */
  pad?: number;
}

/** Tilt about `axis` until groups a and b touch down together (a sits `offset` cm higher).
 *  pitch = forward/back · roll = sideways · twist = about the body's long axis. */
export interface Balance {
  a: (BodyPart | PartAlias | string)[];
  b: (BodyPart | PartAlias | string)[];
  axis?: 'pitch' | 'roll' | 'twist';
  range?: number;
  offset?: number;
  /** Solve on the first key only and keep that tilt (when locked limbs carry the contact). */
  once?: boolean;
}

/**
 * A direction arrow drawn on the demo: the push of a resisted test, a partner's pressure, or where a
 * part moves. `push` arrows end at the point (pressing into it); `pull` arrows start there.
 */
export interface DemoArrow {
  at: SurfacePoint | { joint: JointName };
  /** Direction in `frame`: 'world' (y up), or a body frame (x = the body's left, y = up its axis,
   *  z = its front) — 'thorax' and 'pelvis' turn with the trunk. */
  dir: Vec3;
  frame?: 'world' | 'thorax' | 'pelvis' | 'head';
  /** Length, cm (default 16). */
  len?: number;
  style?: 'push' | 'pull';
  tone?: GaugeTone;
  /** Shown only while these keys play (default: always). */
  keys?: number[];
}

export interface DemoSpec {
  view?: DemoView;
  /** 'floor' (default): the lowest support touches the floor. 'none': hangs or floats (see `hang`). */
  ground?: 'floor' | 'none';
  /** Parts (or prop ids) that rest on the support (default: everything). */
  support?: (BodyPart | PartAlias | string)[];
  /** More parts that rest on something: hands, feet, forearms or knees brought down to it by their limb. */
  rest?: (BodyPart | PartAlias)[];
  /** Height of the support surface (cm) — e.g. 46 for sitting on a bench. Default 0 (floor). */
  supportY?: number;
  /** Hold these joints at a height (cm) — e.g. the hands on a bar. */
  hang?: { joint: JointName; y: number };
  /** Tilt the body (about `axis`) until both groups touch down — planks, bridges, lying on a roller.
   *  `offset` (cm): group a sits that much higher than group b (e.g. −45 = b rests on a bench). */
  balance?: Balance | Balance[];
  /** Keep these parts (or this point) where they are in the first key. */
  pin?: (BodyPart | PartAlias)[] | PointRef;
  /** Keep the hand / foot of these limbs planted where it is in the first key (IK). */
  lock?: Limb[];
  /** Leave these limbs exactly as posed, however close to the floor or a wall they come (otherwise a hand,
   *  foot or forearm within a few cm of one is laid on it). */
  free?: Limb[];
  props?: PropSpec[];
  focus: Focus[];
  /** Angle guides drawn behind the body (see Gauge). */
  gauges?: Gauge[];
  /** Push / resistance / movement arrows (see DemoArrow). */
  arrows?: DemoArrow[];
  /** The key that shows the exercise best in one picture. Default: the one farthest from the first. */
  still?: number;
  /** Draw this key's pose as a faint outline behind the moving figure — shows the range travelled. */
  ghost?: number;
  /** How the shoulder blades move is the point of it: the human shows them, as if seen through the skin. */
  blades?: true;
  keys: Key[];
}
