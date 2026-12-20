/**
 * Non-muscle sources the guided check can land on. Not every ache is a trigger point: when the
 * answers point at a tendon, a joint or the neck, the result says so and gives what to do instead.
 */
import type { Condition } from '../../../domain/schema';

export const conditions: Condition[] = [
  {
    id: 'cd_shoulder_tendon',
    name: 'Shoulder tendon irritation (rotator cuff or biceps)',
    shortName: 'Cuff tendon',
    summary:
      'The pain comes from a tendon (or the bursa just above it), not from a trigger point: sharper, tied to one part of the lift or to loading, and often worse lying on that side at night.',
    advice: [
      'Keep training, but cut overhead and straight-arm volume to a level where pain stays at 3/10 or less and has settled by the next morning.',
      'Pain-free isometric holds (4–5 × 30–45 s at moderate effort) are a gentle way to keep loading an irritable tendon.',
      'Rebuild with slow cuff and shoulder-blade strengthening over 6–12 weeks — tendons adapt slowly.',
    ],
    seeClinician:
      'No better after 2–3 weeks of lighter loading, pain every night, or clear weakness lifting the arm → see a sports physio.',
    structureIds: ['mus_supraspinatus', 'mus_infraspinatus', 'mus_biceps_brachii'],
    exerciseIds: ['ex_stab_wall_abduction_isometric', 'ex_stab_sidelying_er'],
    redFlagIds: ['rf_tendinopathy', 'rf_tendon_tear'],
    regionIds: ['rg_shoulder', 'rg_arm'],
    references: [{ citation: 'Lewis J. Rotator cuff related shoulder pain: assessment, management and uncertainties. Man Ther', year: 2016 }],
  },
  {
    id: 'cd_ac_joint',
    name: 'AC joint (the end of the collarbone)',
    shortName: 'AC joint',
    summary:
      'The small joint on top of the shoulder where the collarbone meets the shoulder blade. Its pain sits on that bony bump and shows at the very top of a lift and when reaching across the body. Deep dips, wide pressing and falls onto the shoulder irritate it.',
    advice: [
      'Pause deep dips, ring dips and wide-grip pressing while it settles (usually a few weeks); keep pulling and pain-free pressing.',
      'Avoid loading the arm across the body at end range.',
      'Cuff and shoulder-blade strengthening keep the shoulder working meanwhile.',
    ],
    seeClinician: 'After a fall onto the shoulder, with a visible step or bump at the joint, or no improvement in 4–6 weeks → get it assessed.',
    structureIds: [],
    exerciseIds: ['ex_stab_sidelying_er', 'ex_stab_prone_y_raise'],
    redFlagIds: [],
    regionIds: ['rg_shoulder'],
    references: [
      {
        citation: 'Chronopoulos E, Kim TK, Park HB, Ashenbrenner D, McFarland EG. Diagnostic value of physical tests for isolated chronic acromioclavicular lesions. Am J Sports Med',
        year: 2004,
      },
    ],
  },
  {
    id: 'cd_neck',
    name: 'Neck (lower neck joints or a nerve root)',
    shortName: 'Neck',
    summary:
      'The lower neck joints (around C5–C6) refer pain to the top of the shoulder blade and the side of the neck — right where an upper-trapezius or supraspinatus ache is felt. The clue: it changes with neck movement and posture rather than with arm loading.',
    advice: [
      'Move the neck gently in its pain-free range several times a day (chin nods, slow turns).',
      'Upper-back extension and rotation take load off the lower neck.',
      'Avoid long end-range neck positions for now — looking up through long handstand holds, sleeping face down.',
    ],
    seeClinician:
      'Tingling, numbness or weakness in the arm, pain spreading below the elbow, or no improvement in 2–3 weeks → see a doctor or physio.',
    structureIds: [],
    exerciseIds: ['ex_stab_chin_nod', 'ex_mob_quadruped_tspine_rotation'],
    redFlagIds: ['rf_neuro', 'rf_head_neck'],
    regionIds: ['rg_neck', 'rg_upper_back', 'rg_shoulder'],
    references: [
      { citation: 'Dwyer A, Aprill C, Bogduk N. Cervical zygapophyseal joint pain patterns I: a study in normal volunteers. Spine', year: 1990 },
      { citation: 'Cooper G, Bailey B, Bogduk N. Cervical zygapophysial joint pain maps. Pain Med', year: 2007 },
    ],
  },
  {
    id: 'cd_stiff_shoulder',
    name: 'Stiff, painful shoulder (frozen shoulder or a large cuff problem)',
    shortName: 'Stiff shoulder',
    summary:
      'When the arm won’t lift or turn out even with help — often with night pain — the joint capsule (frozen shoulder) or a large cuff tear is the likely problem, not a trigger point.',
    advice: [
      'Don’t force stretches or strengthening into pain.',
      'Keep the arm moving gently within comfort (pendulum swings, table slides).',
    ],
    seeClinician: 'Get it assessed by a doctor or physio before following a self-treatment plan — the right treatment depends on the diagnosis.',
    assessFirst: true,
    structureIds: [],
    exerciseIds: [],
    redFlagIds: ['rf_tendon_tear', 'rf_systemic'],
    regionIds: ['rg_shoulder'],
    references: [
      {
        citation: 'Kelley MJ, Shaffer MA, Kuhn JE, et al. Shoulder pain and mobility deficits: adhesive capsulitis. J Orthop Sports Phys Ther',
        year: 2013,
      },
    ],
  },
];
