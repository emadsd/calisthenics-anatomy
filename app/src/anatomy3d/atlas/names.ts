/**
 * Atlas object names → the app's structures, bones and tissue classes.
 *
 * Built for Z-Anatomy (English Terminologia Anatomica names, Blender side suffixes such as
 * "Supraspinatus muscle.r") but deliberately forgiving: names are lower-cased and split into words,
 * side markers and filler words are dropped, and every rule lists the words that must ALL appear.
 * A word ending in "*" matches as a prefix ("scalen*" → scalene, scalenus). Unmatched muscles stay
 * in the scene as non-interactive context; the import report lists every structure that found
 * nothing, so a rule can be added here.
 */
import type { StructureId } from '../../domain/schema';

export type Tissue = 'muscle' | 'tendon' | 'bone' | 'joint' | 'skin' | 'skip';
export type NameSide = 'right' | 'left' | null;
/** Body region a rule is restricted to (when the same name exists in hand and foot). */
export type RuleRegion = 'hand' | 'foot';

export interface NameRule {
  all: string[];
  none?: string[];
  region?: RuleRegion;
}

const SIDE_RIGHT = new Set(['r', 'right', 'dexter', 'dextra', 'dx', 'rt', 'd']);
const SIDE_LEFT = new Set(['l', 'left', 'sinister', 'sinistra', 'sx', 'lt', 's']);
const FILLER = new Set(['muscle', 'muscles', 'musculus', 'musculi', 'm', 'mm', 'of', 'the', 'and', 'object', 'mesh']);

/** Lower-case words of a name, with side markers, numbers like ".001" and filler words removed. */
export function nameWords(raw: string): string[] {
  const words = raw
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return words.filter((w) => !SIDE_RIGHT.has(w) && !SIDE_LEFT.has(w) && !FILLER.has(w) && !/^\d{3}$/.test(w));
}

/** Side written in the name, if any: "…​.r", "_L", "Right …", "(left)", "dexter". */
export function nameSide(raw: string): NameSide {
  const words = raw
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  // Only short markers count at the very end ("Teres major.r"); full words count anywhere.
  const last = words[words.length - 1] ?? '';
  const lastBut = words[words.length - 2] ?? '';
  const end = /^\d{3}$/.test(last) ? lastBut : last;
  if (['r', 'rt', 'dx'].includes(end)) return 'right';
  if (['l', 'lt', 'sx'].includes(end)) return 'left';
  if (words.some((w) => w === 'right' || w === 'dexter' || w === 'dextra')) return 'right';
  if (words.some((w) => w === 'left' || w === 'sinister' || w === 'sinistra')) return 'left';
  return null;
}

const wordMatches = (pattern: string, words: readonly string[]) =>
  pattern.endsWith('*') ? words.some((w) => w.startsWith(pattern.slice(0, -1))) : words.includes(pattern);

export function ruleMatches(rule: NameRule, words: readonly string[]): boolean {
  return rule.all.every((p) => wordMatches(p, words)) && !(rule.none ?? []).some((p) => wordMatches(p, words));
}

/** Words that mean "not a muscle", whatever else the name says. */
const NOT_MUSCLE = ['nerve*', 'arter*', 'vein*', 'venous', 'lymph*', 'bursa*', 'sheath*', 'ligament*', 'retinacul*', 'membrane', 'branch*', 'plexus', 'ganglion', 'vessel*', 'node*', 'label', 'text'];

const r = (all: string[], extra: Omit<NameRule, 'all'> = {}): NameRule => ({ all, ...extra, none: [...NOT_MUSCLE, ...(extra.none ?? [])] });

/** Muscles (and the tendons that belong to them) → structure. */
export const STRUCTURE_RULES: Partial<Record<StructureId, NameRule[]>> = {
  // Neck & head
  mus_sternocleidomastoid: [r(['sternocleidomastoid*'])],
  mus_scalenes: [r(['scalen*'])],
  mus_splenius_capitis: [r(['splenius', 'capitis'])],
  mus_splenius_cervicis: [r(['splenius', 'cervicis']), r(['splenius', 'colli'])],
  mus_semispinalis: [r(['semispinalis'], { none: ['thoracis'] })],
  mus_suboccipitals: [r(['rectus', 'capitis', 'posterior*']), r(['obliquus', 'capitis']), r(['oblique', 'capitis']), r(['suboccipital*'])],
  mus_deep_neck_flexors: [r(['longus', 'colli']), r(['longus', 'capitis'])],
  mus_levator_scapulae: [r(['levator', 'scapulae'])],
  mus_masseter: [r(['masseter'])],
  mus_temporalis: [r(['temporalis'])],
  mus_pterygoids: [r(['pterygoid*'])],
  mus_occipitofrontalis: [r(['occipitofrontalis']), r(['frontalis']), r(['occipitalis']), r(['epicranius'])],
  // Shoulder girdle, back, arm
  mus_upper_trapezius: [r(['trapezius', 'descending']), r(['trapezius', 'superior']), r(['trapezius', 'upper'])],
  mus_middle_trapezius: [r(['trapezius', 'transverse']), r(['trapezius', 'middle'])],
  mus_lower_trapezius: [r(['trapezius', 'ascending']), r(['trapezius', 'inferior']), r(['trapezius', 'lower'])],
  mus_rhomboids: [r(['rhomboid*'])],
  mus_latissimus_dorsi: [r(['latissimus*'])],
  mus_serratus_anterior: [r(['serratus', 'anterior'])],
  mus_serratus_posterior_superior: [r(['serratus', 'posterior', 'superior'])],
  mus_serratus_posterior_inferior: [r(['serratus', 'posterior', 'inferior'])],
  mus_pectoralis_major: [r(['pectoralis', 'major'])],
  mus_pectoralis_minor: [r(['pectoralis', 'minor'])],
  mus_subclavius: [r(['subclavius'])],
  mus_deltoid: [r(['deltoid*'])],
  mus_supraspinatus: [r(['supraspinatus'])],
  mus_infraspinatus: [r(['infraspinatus'])],
  mus_teres_minor: [r(['teres', 'minor'])],
  mus_teres_major: [r(['teres', 'major'])],
  mus_subscapularis: [r(['subscapularis'])],
  mus_biceps_brachii: [r(['biceps', 'brachii'])],
  mus_brachialis: [r(['brachialis'])],
  mus_coracobrachialis: [r(['coracobrachialis'])],
  mus_triceps_brachii: [r(['triceps', 'brachii']), r(['triceps'], { none: ['surae'] })],
  mus_anconeus: [r(['anconeus'])],
  // Forearm & hand
  mus_brachioradialis: [r(['brachioradialis'])],
  mus_supinator: [r(['supinator'])],
  mus_pronator_teres: [r(['pronator', 'teres'])],
  mus_wrist_extensors: [
    r(['extensor', 'carpi', 'radialis*']),
    r(['extensor', 'carpi', 'ulnaris']),
    r(['extensor', 'digitorum'], { none: ['longus', 'brevis'] }),
    r(['extensor', 'digiti', 'minimi']),
    r(['extensor', 'indicis']),
    r(['extensor', 'pollicis', 'longus']),
  ],
  mus_apl_epb: [r(['abductor', 'pollicis', 'longus']), r(['extensor', 'pollicis', 'brevis'])],
  mus_wrist_flexors: [
    r(['flexor', 'carpi', 'radialis']),
    r(['flexor', 'carpi', 'ulnaris']),
    r(['flexor', 'digitorum', 'superficialis']),
    r(['flexor', 'digitorum', 'profundus']),
    r(['flexor', 'pollicis', 'longus']),
  ],
  mus_palmaris_longus: [r(['palmaris', 'longus'])],
  mus_thenar: [r(['abductor', 'pollicis', 'brevis']), r(['flexor', 'pollicis', 'brevis']), r(['opponens', 'pollicis']), r(['adductor', 'pollicis'])],
  mus_hypothenar: [
    r(['abductor', 'digiti', 'minimi'], { region: 'hand' }),
    r(['flexor', 'digiti', 'minimi'], { region: 'hand' }),
    r(['opponens', 'digiti', 'minimi']),
    r(['palmaris', 'brevis']),
  ],
  mus_hand_interossei: [r(['interosse*'], { region: 'hand' }), r(['lumbrical*'], { region: 'hand' })],
  // Trunk
  mus_rectus_abdominis: [r(['rectus', 'abdominis'])],
  mus_external_oblique: [r(['external', 'oblique*'], { none: ['capitis'] }), r(['obliquus', 'externus'])],
  mus_internal_oblique: [r(['internal', 'oblique*'], { none: ['capitis'] }), r(['obliquus', 'internus'])],
  mus_transversus_abdominis: [r(['transversus', 'abdominis']), r(['transverse', 'abdominal']), r(['transversus', 'abdominal'])],
  mus_diaphragm: [r(['diaphragm*'], { none: ['pelvic', 'urogenital', 'sellae', 'oris'] })],
  mus_intercostals: [r(['intercostal*'])],
  mus_quadratus_lumborum: [r(['quadratus', 'lumborum'])],
  mus_erector_spinae: [r(['iliocostalis*']), r(['longissimus']), r(['spinalis']), r(['erector', 'spinae'])],
  mus_multifidus: [r(['multifid*']), r(['rotatores*'])],
  mus_pelvic_floor: [
    r(['levator', 'ani']),
    r(['pubococcygeus']),
    r(['iliococcygeus']),
    r(['puborectalis']),
    r(['coccygeus']),
    r(['ischiococcygeus']),
  ],
  mus_iliopsoas: [r(['psoas', 'major']), r(['iliacus']), r(['iliopsoas'])],
  // Hip & thigh
  mus_gluteus_maximus: [r(['gluteus', 'maximus'])],
  mus_gluteus_medius: [r(['gluteus', 'medius'])],
  mus_gluteus_minimus: [r(['gluteus', 'minimus'])],
  mus_tfl: [r(['tensor', 'fasciae', 'latae']), r(['tensor', 'fascia*', 'lata*'])],
  mus_piriformis: [r(['piriformis'])],
  mus_deep_hip_rotators: [r(['obturator*', 'internus']), r(['obturator*', 'externus']), r(['gemell*']), r(['quadratus', 'femoris'])],
  mus_pectineus: [r(['pectineus'])],
  mus_adductor_longus: [r(['adductor', 'longus']), r(['adductor', 'brevis'])],
  mus_adductor_magnus: [r(['adductor', 'magnus']), r(['adductor', 'minimus'])],
  mus_gracilis: [r(['gracilis'])],
  mus_sartorius: [r(['sartorius'])],
  mus_rectus_femoris: [r(['rectus', 'femoris'])],
  mus_vastus_lateralis: [r(['vastus', 'lateralis'])],
  mus_vastus_medialis: [r(['vastus', 'medialis'])],
  mus_vastus_intermedius: [r(['vastus', 'intermedius'])],
  mus_biceps_femoris: [r(['biceps', 'femoris'])],
  mus_medial_hamstrings: [r(['semitendinosus']), r(['semimembranosus'])],
  // Leg & foot
  mus_popliteus: [r(['popliteus'])],
  mus_gastrocnemius: [r(['gastrocnemius']), r(['calcaneal', 'tendon']), r(['achilles*'])],
  mus_soleus: [r(['soleus'])],
  mus_plantaris: [r(['plantaris'])],
  mus_tibialis_anterior: [r(['tibialis', 'anterior'])],
  mus_tibialis_posterior: [r(['tibialis', 'posterior'])],
  mus_fibularis: [r(['fibularis', 'longus']), r(['fibularis', 'brevis']), r(['peroneus', 'longus']), r(['peroneus', 'brevis'])],
  mus_long_toe_extensors: [
    r(['extensor', 'digitorum', 'longus']),
    r(['extensor', 'hallucis', 'longus']),
    r(['fibularis', 'tertius']),
    r(['peroneus', 'tertius']),
  ],
  mus_long_toe_flexors: [r(['flexor', 'digitorum', 'longus']), r(['flexor', 'hallucis', 'longus'])],
  mus_short_toe_extensors: [r(['extensor', 'digitorum', 'brevis']), r(['extensor', 'hallucis', 'brevis'])],
  mus_abductor_hallucis: [r(['abductor', 'hallucis'])],
  mus_plantar_intrinsics: [
    r(['flexor', 'digitorum', 'brevis']),
    r(['quadratus', 'plantae']),
    r(['flexor', 'hallucis', 'brevis']),
    r(['adductor', 'hallucis']),
    r(['abductor', 'digiti', 'minimi'], { region: 'foot' }),
    r(['flexor', 'digiti', 'minimi'], { region: 'foot' }),
    r(['lumbrical*'], { region: 'foot' }),
    r(['interosse*'], { region: 'foot' }),
  ],
};

/** Joints are shown with their bones / capsule; rules are tried on bone and joint objects. */
export const JOINT_RULES: Partial<Record<StructureId, NameRule[]>> = {
  jnt_thoracic_spine: [{ all: ['thoracic', 'vertebra*'] }, ...['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10', 't11', 't12'].map((t) => ({ all: [t] }))],
  jnt_lumbar_spine: [{ all: ['lumbar', 'vertebra*'] }, ...['l1', 'l2', 'l3', 'l4', 'l5'].map((t) => ({ all: [t] }))],
  jnt_hip: [{ all: ['hip', 'joint'] }, { all: ['articular', 'capsule', 'hip'] }, { all: ['acetabul*'], none: ['labrum'] }, { all: ['iliofemoral'] }, { all: ['ischiofemoral'] }, { all: ['pubofemoral'] }],
  jnt_ankle: [{ all: ['talocrural*'] }, { all: ['ankle', 'joint'] }, { all: ['talus'] }],
  jnt_wrist: [{ all: ['radiocarpal*'] }, { all: ['wrist', 'joint'] }, { all: ['scaphoid'] }, { all: ['lunate'] }, { all: ['triquetr*'] }],
};

/** Bones used to place the body segments (landmarks), by role. */
export const BONE_RULES = {
  skull: [{ all: ['skull'] }, { all: ['cranium'] }, { all: ['frontal', 'bone'] }, { all: ['parietal', 'bone'] }, { all: ['occipital', 'bone'] }],
  mandible: [{ all: ['mandible'] }, { all: ['mandibula'] }],
  c7: [{ all: ['c7'] }, { all: ['seventh', 'cervical'] }, { all: ['vertebra', 'prominens'] }, { all: ['cervical', 'vertebra', '7'] }],
  hipBone: [{ all: ['hip', 'bone'] }, { all: ['coxal*'] }, { all: ['os', 'coxae'] }, { all: ['ilium'] }, { all: ['pelvic', 'bone'] }, { all: ['innominate*'] }],
  sacrum: [{ all: ['sacrum'] }],
  humerus: [{ all: ['humerus'] }],
  radius: [{ all: ['radius'] }],
  ulna: [{ all: ['ulna'] }],
  handBones: [{ all: ['metacarp*'] }, { all: ['phalan*'], region: 'hand' as const }, { all: ['carp*'] }],
  femur: [{ all: ['femur'] }],
  tibia: [{ all: ['tibia'] }],
  fibula: [{ all: ['fibula'] }],
  calcaneus: [{ all: ['calcaneus'] }],
  footBones: [{ all: ['metatars*'] }, { all: ['phalan*'], region: 'foot' as const }, { all: ['calcaneus'] }, { all: ['talus'] }, { all: ['navicular'] }, { all: ['cuboid'] }, { all: ['cuneiform'] }],
} satisfies Record<string, NameRule[]>;

export type BoneRole = keyof typeof BONE_RULES;

const BONE_WORDS = [
  'bone', 'vertebra*', 'skull', 'cranium', 'mandible', 'maxilla', 'humerus', 'radius', 'ulna', 'femur', 'tibia', 'fibula', 'patella',
  'clavicle', 'scapula', 'sternum', 'rib', 'ribs', 'costal', 'sacrum', 'coccyx', 'ilium', 'ischium', 'pubis', 'coxal*', 'calcaneus',
  'talus', 'navicular', 'cuboid', 'cuneiform', 'metatars*', 'metacarp*', 'phalan*', 'carp*', 'scaphoid', 'lunate', 'triquetr*', 'pisiform',
  'trapezoid', 'capitate', 'hamate', 'hyoid', 'atlas', 'axis', 'sesamoid', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7',
];
const JOINT_WORDS = ['ligament*', 'capsule', 'cartilage*', 'disc', 'disk', 'meniscus', 'labrum', 'joint', 'symphysis', 'syndesmosis'];
const TENDON_WORDS = ['tendon*', 'aponeuros*', 'fascia*', 'tract', 'raphe'];
const SKIP_WORDS = [
  'nerve*', 'arter*', 'vein*', 'venous', 'lymph*', 'vessel*', 'node*', 'plexus', 'ganglion', 'brain', 'cerebr*', 'spinal', 'cord', 'heart',
  'lung*', 'liver', 'kidney*', 'stomach', 'intestin*', 'colon', 'bladder', 'spleen', 'pancreas', 'gland', 'eye*', 'ear', 'tongue', 'tooth',
  'teeth', 'esophagus', 'trachea', 'bronch*', 'label', 'text', 'line', 'arrow', 'point',
];

const COLLECTION_TISSUE: [RegExp, Tissue][] = [
  [/nerv|vascul|arter|vein|venous|lymph|viscer|organ|digest|respir|urin|genital|reproduct|brain|cardio|circul|sense|endocrin|label|text|insertion|origin/, 'skip'],
  [/skin|integument|tegument/, 'skin'],
  [/joint|ligament|articul|cartilag/, 'joint'],
  [/skelet|bone|osseous|ossa/, 'bone'],
  [/muscl|myolog|muscul/, 'muscle'],
];

/** What kind of tissue an object is, from its collections (most reliable) and its name. */
export function tissueOf(name: string, collections: readonly string[]): Tissue {
  const words = nameWords(name);
  const any = (list: string[]) => list.some((p) => wordMatches(p, words));
  for (const c of collections) {
    const low = c.toLowerCase();
    for (const [re, tissue] of COLLECTION_TISSUE) {
      if (!re.test(low)) continue;
      if (tissue === 'muscle' && any(TENDON_WORDS)) return 'tendon';
      return tissue;
    }
  }
  if (any(SKIP_WORDS)) return 'skip';
  if (any(JOINT_WORDS)) return 'joint';
  if (any(BONE_WORDS)) return 'bone';
  if (any(TENDON_WORDS)) return 'tendon';
  if (words.includes('skin')) return 'skin';
  return 'muscle';
}

/** The structure a muscle / tendon object belongs to, if any (first matching rule wins). */
export function structureFor(words: readonly string[], region: RuleRegion | null): StructureId | null {
  for (const [id, rules] of Object.entries(STRUCTURE_RULES) as [StructureId, NameRule[]][]) {
    for (const rule of rules) {
      if (rule.region && rule.region !== region) continue;
      if (ruleMatches(rule, words)) return id;
    }
  }
  return null;
}

export function jointFor(words: readonly string[]): StructureId | null {
  for (const [id, rules] of Object.entries(JOINT_RULES) as [StructureId, NameRule[]][]) {
    if (rules.some((rule) => ruleMatches(rule, words))) return id;
  }
  return null;
}

export function boneRolesOf(words: readonly string[], region: RuleRegion | null): BoneRole[] {
  const roles: BoneRole[] = [];
  for (const [role, rules] of Object.entries(BONE_RULES) as [BoneRole, NameRule[]][]) {
    if (rules.some((rule) => (!rule.region || rule.region === region) && ruleMatches(rule, words))) roles.push(role);
  }
  return roles;
}

/** A single trapezius object (no parts in the atlas) is split into upper / middle / lower by height. */
export const TRAPEZIUS_WHOLE: NameRule = r(['trapezius']);
