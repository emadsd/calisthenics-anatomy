import type { KineticLink, Reference } from '../../../domain/schema';

const REF = {
  kebaetse: {
    citation:
      'Kebaetse M, McClure P, Pratt NA. Thoracic position effect on shoulder range of motion, strength, and three-dimensional scapular kinematics. Arch Phys Med Rehabil.',
    year: 1999,
  },
  ludewig: {
    citation:
      'Ludewig PM, Cook TM. Alterations in shoulder kinematics and associated muscle activity in people with symptoms of shoulder impingement. Phys Ther.',
    year: 2000,
  },
  borstad: {
    citation:
      'Borstad JD, Ludewig PM. The effect of long versus short pectoralis minor resting length on scapular kinematics in healthy individuals. J Orthop Sports Phys Ther.',
    year: 2005,
  },
  cools: {
    citation:
      'Cools AM, et al. Scapular muscle recruitment patterns: trapezius muscle latency with and without impingement symptoms. Am J Sports Med.',
    year: 2003,
  },
  harryman: {
    citation:
      'Harryman DT, et al. Translation of the humeral head on the glenoid with passive glenohumeral motion. J Bone Joint Surg Am.',
    year: 1990,
  },
  tyler: {
    citation:
      'Tyler TF, Nicholas SJ, Roy T, Gleim GW. Quantification of posterior capsule tightness and motion loss in patients with shoulder impingement. Am J Sports Med.',
    year: 2000,
  },
} satisfies Record<string, Reference>;

export const kineticLinks: KineticLink[] = [
  // ─── Drivers of supraspinatus overload ──────────────────────────────────────────────
  {
    id: 'kl_tspine_hypo__supra_overload',
    cause: { structureId: 'jnt_thoracic_spine', state: 'hypomobile' },
    effect: { structureId: 'mus_supraspinatus', state: 'overloaded' },
    mechanism: 'altered_kinematics',
    summary: 'A stiff, rounded T-spine keeps the scapula tipped forward — less room under the acromion.',
    explanation:
      'The final degrees of overhead reach need thoracic extension plus scapular upward rotation and posterior tilt. A flexed, stiff thorax holds the scapula tipped forward, so the acromion stays low as the arm rises. The supraspinatus — which centres the humeral head under that roof — then works compressed at end range in every handstand and overhead press.',
    strength: 3,
    evidence: 'research',
    references: [REF.kebaetse],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_wall_flexion', 'as_lumbar_locked_rotation'],
    fixExerciseIds: ['ex_rel_thoracic_peanut', 'ex_mob_quadruped_tspine_rotation', 'ex_mob_wall_facing_liftoff'],
  },
  {
    id: 'kl_serratus_weak__supra_overload',
    cause: { structureId: 'mus_serratus_anterior', state: 'weak' },
    effect: { structureId: 'mus_supraspinatus', state: 'overloaded' },
    mechanism: 'altered_kinematics',
    summary: 'Weak serratus = less upward rotation and tilt, so the cuff works under a low acromion.',
    explanation:
      'The serratus anterior is the main driver of scapular upward rotation and posterior tilt. When it is weak or fatigued, the scapula lags behind the arm and the socket doesn’t turn up to meet the humerus, so the supraspinatus has to hold the humeral head down against a lower acromion. People with impingement symptoms show reduced serratus activity and reduced upward rotation.',
    strength: 3,
    evidence: 'research',
    references: [REF.ludewig],
    skillIds: ['sk_handstand', 'sk_planche'],
    assessmentIds: ['as_serratus_raise', 'as_scap_dyskinesis'],
    fixExerciseIds: ['ex_stab_pushup_plus', 'ex_stab_wall_hs_shrugs', 'ex_mob_wall_slide_liftoff'],
  },
  {
    id: 'kl_pecminor_short__supra_overload',
    cause: { structureId: 'mus_pectoralis_minor', state: 'shortened' },
    effect: { structureId: 'mus_supraspinatus', state: 'overloaded' },
    mechanism: 'rom_restriction',
    summary: 'A short pec minor pins the scapula in forward tilt and internal rotation.',
    explanation:
      'Pec minor runs from the coracoid to ribs 3–5. When it is short it holds the scapula tipped forward and turned in; healthy people with a short pec minor show less posterior tilt and more internal rotation as the arm rises. Overhead, that narrows the space the supraspinatus tendon passes through.',
    strength: 2,
    evidence: 'research',
    references: [REF.borstad],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_pec_minor_supine'],
    fixExerciseIds: ['ex_rel_pec_minor_ball', 'ex_stab_prone_y_raise'],
  },
  {
    id: 'kl_lowertrap_weak__supra_overload',
    cause: { structureId: 'mus_lower_trapezius', state: 'weak' },
    effect: { structureId: 'mus_supraspinatus', state: 'overloaded' },
    mechanism: 'altered_kinematics',
    summary: 'A slow lower trap lets the shrug win, so the scapula tilts less at the top.',
    explanation:
      'The lower trapezius is the bottom half of the upward-rotation force couple and helps tilt the scapula back at high arm angles. Overhead athletes with impingement symptoms show delayed lower- and middle-trapezius activation. When it lags, the upper-trap shrug dominates and the scapula reaches 180° with less tilt — more work and compression for the supraspinatus.',
    strength: 2,
    evidence: 'clinical',
    references: [REF.cools],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_lower_trap_lift', 'as_scap_dyskinesis'],
    fixExerciseIds: ['ex_stab_prone_y_raise', 'ex_mob_wall_slide_liftoff'],
  },
  {
    id: 'kl_infra_short__supra_overload',
    cause: { structureId: 'mus_infraspinatus', state: 'shortened' },
    effect: { structureId: 'mus_supraspinatus', state: 'overloaded' },
    mechanism: 'altered_kinematics',
    summary: 'A tight posterior shoulder pushes the humeral head forward and up as the arm rises.',
    explanation:
      'Posterior shoulder tightness — the posterior capsule plus a stiff, trigger-point-loaded infraspinatus/teres minor — pushes the humeral head forward and up as the arm flexes and turns in. That migration crowds the space where the supraspinatus works. Posterior capsule tightness and lost internal rotation are common in people with impingement symptoms.',
    strength: 2,
    evidence: 'clinical',
    references: [REF.harryman, REF.tyler],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_hand_behind_back'],
    fixExerciseIds: ['ex_rel_infraspinatus_ball', 'ex_stab_sidelying_er'],
  },

  // ─── Supraspinatus as a driver ──────────────────────────────────────────────────────
  {
    id: 'kl_supra_inhibited__uppertrap_overactive',
    cause: { structureId: 'mus_supraspinatus', state: 'inhibited' },
    effect: { structureId: 'mus_upper_trapezius', state: 'overactive' },
    mechanism: 'compensation',
    summary: 'A painful, inhibited cuff makes the upper trap hike the shoulder to lift the arm.',
    explanation:
      'When the supraspinatus is painful or switched off, the arm still has to go up — so the body hikes the whole shoulder girdle with the upper trapezius instead of turning the humerus in the socket. That shrug pattern loads the neck and keeps the cuff out of the work it needs to get stronger.',
    strength: 2,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_full_can_hold', 'as_scap_dyskinesis'],
    fixExerciseIds: ['ex_rel_supraspinatus_ball', 'ex_stab_full_can_scaption'],
  },

  // ─── Drivers of infraspinatus overload ──────────────────────────────────────────────
  {
    id: 'kl_lats_short__infra_overload',
    cause: { structureId: 'mus_latissimus_dorsi', state: 'shortened' },
    effect: { structureId: 'mus_infraspinatus', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'Short lats fight the handstand external-rotation cue for the whole hold.',
    explanation:
      'The lats internally rotate and extend the shoulder. When they are short, both overhead flexion and the “elbow pits forward” external rotation of a handstand pull against them, so the infraspinatus has to hold that position against passive tension for every second of every set.',
    strength: 2,
    evidence: 'heuristic',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_wall_flexion'],
    fixExerciseIds: ['ex_rel_lats_roller', 'ex_mob_wall_facing_liftoff', 'ex_stab_sidelying_er'],
  },
  {
    id: 'kl_pecminor_short__infra_overload',
    cause: { structureId: 'mus_pectoralis_minor', state: 'shortened' },
    effect: { structureId: 'mus_infraspinatus', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'Rounded, protracted shoulders keep the posterior cuff on constant stretch.',
    explanation:
      'A short pec minor holds the scapula protracted and turned in. The posterior cuff then lives in a lengthened position — sitting, sleeping, training — and has to brake the humeral head from that weak length, a common perpetuating factor for infraspinatus trigger points.',
    strength: 1,
    evidence: 'heuristic',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_pec_minor_supine'],
    fixExerciseIds: ['ex_rel_pec_minor_ball', 'ex_stab_sidelying_er'],
  },

  // ─── Drivers of serratus inhibition ────────────────────────────────────────────────
  {
    id: 'kl_pecminor_short__serratus_inhibited',
    cause: { structureId: 'mus_pectoralis_minor', state: 'shortened' },
    effect: { structureId: 'mus_serratus_anterior', state: 'inhibited' },
    mechanism: 'rom_restriction',
    summary: 'Pec minor brakes the tilt and upward rotation the serratus is trying to produce.',
    explanation:
      'The serratus rotates the scapula up and tilts it back; the pec minor pulls the coracoid down and forward — the opposite. A short pec minor leaves the serratus working against a brake, so it rarely reaches its strong, shortened range and fatigues early overhead.',
    strength: 2,
    evidence: 'research',
    references: [REF.borstad],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_pec_minor_supine', 'as_scap_dyskinesis'],
    fixExerciseIds: ['ex_rel_pec_minor_ball', 'ex_mob_wall_slide_liftoff'],
  },
  {
    id: 'kl_tspine_hypo__serratus_inhibited',
    cause: { structureId: 'jnt_thoracic_spine', state: 'hypomobile' },
    effect: { structureId: 'mus_serratus_anterior', state: 'inhibited' },
    mechanism: 'altered_kinematics',
    summary: 'A rounded thorax robs the scapula of upward rotation — the serratus can’t finish the job.',
    explanation:
      'The scapula glides on the rib cage, so it follows the thorax. A slouched, stiff thoracic spine reduces scapular upward rotation and posterior tilt during arm elevation and reduces shoulder strength, leaving the serratus unable to drive the blade into the overhead position.',
    strength: 2,
    evidence: 'research',
    references: [REF.kebaetse],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_lumbar_locked_rotation', 'as_wall_flexion'],
    fixExerciseIds: ['ex_rel_thoracic_peanut', 'ex_mob_quadruped_tspine_rotation', 'ex_mob_wall_slide_liftoff'],
  },

  // ─── Serratus as a driver ───────────────────────────────────────────────────────────
  {
    id: 'kl_serratus_weak__uppertrap_overactive',
    cause: { structureId: 'mus_serratus_anterior', state: 'weak' },
    effect: { structureId: 'mus_upper_trapezius', state: 'overactive' },
    mechanism: 'compensation',
    summary: 'Weak serratus → the upper trap shrugs harder to rotate the blade up.',
    explanation:
      'Upward rotation is a force couple of upper trapezius, lower trapezius and serratus. When the serratus contributes less, the upper trapezius increases its share and the pattern becomes shrug-dominant; reduced serratus activity alongside increased upper-trapezius activity is seen in people with impingement symptoms.',
    strength: 3,
    evidence: 'research',
    references: [REF.ludewig],
    skillIds: ['sk_handstand', 'sk_planche'],
    assessmentIds: ['as_serratus_raise', 'as_scap_dyskinesis'],
    fixExerciseIds: ['ex_stab_pushup_plus', 'ex_stab_wall_hs_shrugs'],
  },
  {
    id: 'kl_serratus_weak__biceps_overload',
    cause: { structureId: 'mus_serratus_anterior', state: 'weak' },
    effect: { structureId: 'mus_biceps_brachii', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'Lose protraction in a planche lean and the load slides onto the biceps tendon.',
    explanation:
      'In planche leans the serratus must hold maximal protraction. When it fatigues, the shoulder girdle sags into retraction and the humeral head glides forward, shifting the straight-arm load toward the front of the shoulder and the long-head biceps tendon — the most common planche overuse complaint.',
    strength: 2,
    evidence: 'heuristic',
    references: [],
    skillIds: ['sk_planche'],
    assessmentIds: ['as_serratus_raise', 'as_scap_dyskinesis'],
    fixExerciseIds: ['ex_stab_pushup_plus', 'ex_stab_planche_lean'],
  },
  {
    id: 'kl_serratus_weak__pecminor_overactive',
    cause: { structureId: 'mus_serratus_anterior', state: 'weak' },
    effect: { structureId: 'mus_pectoralis_minor', state: 'overactive' },
    mechanism: 'compensation',
    summary: 'Pec minor steps in as protractor — tipping the scapula forward instead of wrapping it.',
    explanation:
      'Pec minor also protracts the scapula, but by tipping it forward and down. When the serratus can’t hold protraction in pseudo-planche work, the pec minor takes over: anterior tilt, coracoid ache and pec-minor trigger points follow — and a shorter pec minor then inhibits the serratus further, closing a feedback loop.',
    strength: 2,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_planche'],
    assessmentIds: ['as_serratus_raise', 'as_scap_dyskinesis', 'as_pec_minor_supine'],
    fixExerciseIds: ['ex_stab_pushup_plus', 'ex_stab_planche_lean', 'ex_rel_pec_minor_ball'],
  },

  // ─── Compensation into the lumbar spine ─────────────────────────────────────────────
  {
    id: 'kl_tspine_hypo__lumbar_comp',
    cause: { structureId: 'jnt_thoracic_spine', state: 'hypomobile' },
    effect: { structureId: 'jnt_lumbar_spine', state: 'compensating' },
    mechanism: 'compensation',
    summary: 'No T-spine extension? The lower back arches to find the missing overhead degrees.',
    explanation:
      'If the thorax can’t extend, the body finds the missing overhead range by arching the lumbar spine and flaring the ribs — the “banana” handstand. It loads the lumbar facet joints and leaks the hollow-body tension that makes balancing easier.',
    strength: 3,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_wall_flexion'],
    fixExerciseIds: ['ex_rel_thoracic_peanut', 'ex_mob_quadruped_tspine_rotation', 'ex_mob_wall_facing_liftoff'],
  },
  {
    id: 'kl_lats_short__lumbar_comp',
    cause: { structureId: 'mus_latissimus_dorsi', state: 'shortened' },
    effect: { structureId: 'jnt_lumbar_spine', state: 'compensating' },
    mechanism: 'compensation',
    summary: 'Short lats pull the ribs and pelvis into an arch as the arms go overhead.',
    explanation:
      'The lats attach to the thoracolumbar fascia, pelvis and lower ribs. When they are short, raising the arms tensions them across the back and pulls the lumbar spine into extension unless the pelvis tucks — exactly what the back-to-wall flexion test exposes.',
    strength: 3,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: ['as_wall_flexion'],
    fixExerciseIds: ['ex_rel_lats_roller', 'ex_mob_wall_facing_liftoff'],
  },

  // ─── Wrist ─────────────────────────────────────────────────────────────────────────
  {
    id: 'kl_wrist_hypo__biceps_overload',
    cause: { structureId: 'jnt_wrist', state: 'hypomobile' },
    effect: { structureId: 'mus_biceps_brachii', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'Not enough wrist extension → hands turn out for the lean, loading the biceps.',
    explanation:
      'A planche lean needs wrist extension well beyond 90°. Without it, athletes turn the hands out or back to reach the lean, which puts the biceps on stretch across a straight elbow and shifts more of the load onto its tendons.',
    strength: 2,
    evidence: 'heuristic',
    references: [],
    skillIds: ['sk_planche'],
    assessmentIds: ['as_wrist_extension'],
    fixExerciseIds: ['ex_mob_wrist_extension_rocks'],
  },
];
