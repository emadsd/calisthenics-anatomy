/**
 * 3D extent of every pain zone (right side): spheres and capsules on the body surface. They drive
 * the referral heat map and Mode A hit-testing ("where does it hurt?"). A tap on the left side is
 * mirrored before lookup, so zones only need authoring once.
 */
import type { PainZoneId, ZoneVolume } from '../../../domain/schema';
import { at, capsule, sphere } from './helpers';

export const ZONE_VOLUMES = {
  // Head & neck
  pz_temple: [sphere(at('head', 0.42, 72), 3.6)],
  pz_forehead_eye: [capsule(at('head', 0.36, 10), at('head', 0.47, 32), 3)],
  pz_occiput: [sphere(at('head', 0.56, 160), 3.6)],
  pz_vertex: [sphere(at('head', 0.1, 130), 3.6)],
  pz_jaw_ear: [capsule(at('head', 0.62, 98), at('head', 0.82, 70), 2.4)],
  pz_posterolateral_neck: [capsule(at('neck', 0.05, 130), at('neck', 0.85, 122), 2.6)],
  pz_neck_shoulder_angle: [sphere(at('torso', 0.04, 135), 3.2)],
  // Shoulder & arm
  pz_anterior_shoulder: [capsule(at('upper_arm', -0.05, 25), at('upper_arm', 0.28, 15), 3.4)],
  pz_lateral_shoulder: [capsule(at('upper_arm', -0.08, 92), at('upper_arm', 0.38, 92), 3.4)],
  pz_posterior_shoulder: [capsule(at('upper_arm', -0.05, 160), at('upper_arm', 0.3, 170), 3.2)],
  pz_lateral_arm: [capsule(at('upper_arm', 0.45, 95), at('upper_arm', 0.9, 95), 2.6)],
  pz_posterior_arm: [capsule(at('upper_arm', 0.3, 185), at('upper_arm', 0.92, 182), 2.6)],
  pz_lateral_elbow: [sphere(at('upper_arm', 0.98, 100), 2.8)],
  pz_medial_elbow: [sphere(at('upper_arm', 0.98, 272), 2.6)],
  pz_ulnar_arm_hand: [
    capsule(at('upper_arm', 0.4, 270), at('forearm', 0.5, 265), 2.4),
    capsule(at('forearm', 0.5, 265), at('hand', 0.8, 260), 2.2),
  ],
  // Forearm, wrist & hand
  pz_radial_forearm: [capsule(at('forearm', 0.15, 85), at('forearm', 0.88, 90), 2.4)],
  pz_dorsal_forearm: [capsule(at('forearm', 0.15, 170), at('forearm', 0.85, 172), 2.4)],
  pz_dorsal_wrist_hand: [capsule(at('forearm', 0.96, 172), at('hand', 0.45, 178), 2.4)],
  pz_volar_wrist_palm: [capsule(at('forearm', 0.94, 0), at('hand', 0.4, 0), 2.4)],
  pz_radial_hand: [capsule(at('hand', 0.1, 95), at('hand', 0.75, 75), 2.4)],
  // Chest & upper back
  pz_pectoral: [capsule(at('torso', 0.18, 18), at('torso', 0.38, 38), 4.6)],
  pz_lateral_chest: [capsule(at('torso', 0.34, 82), at('torso', 0.56, 84), 3.6)],
  pz_suprascapular: [capsule(at('torso', 0.13, 150), at('upper_arm', -0.14, 105), 2.8)],
  pz_medial_scapula: [capsule(at('torso', 0.14, 163), at('torso', 0.46, 160), 3)],
  pz_inferior_angle: [sphere(at('torso', 0.53, 140), 3.2)],
  // Abdomen & lower back
  pz_upper_abdomen: [capsule(at('torso', 0.56, 4), at('torso', 0.68, 22), 3.6)],
  pz_lower_abdomen: [capsule(at('torso', 0.98, 14), at('pelvis', 0.38, 24), 3.6)],
  pz_midback_band: [capsule(at('torso', 0.66, 176), at('torso', 0.66, 112), 3)],
  pz_low_back: [capsule(at('torso', 0.78, 168), at('torso', 1.02, 166), 3)],
  pz_sacroiliac: [sphere(at('pelvis', 0.25, 162), 3.2)],
  pz_coccyx: [sphere(at('pelvis', 0.7, 177), 2.4)],
  // Hip & thigh
  pz_buttock: [sphere(at('pelvis', 0.45, 140), 4.4)],
  pz_lateral_hip: [sphere(at('pelvis', 0.56, 96), 3.6)],
  pz_groin: [capsule(at('pelvis', 0.62, 40), at('thigh', 0.06, 318), 3)],
  pz_anterior_thigh: [capsule(at('thigh', 0.14, 8), at('thigh', 0.7, 4), 3.6)],
  pz_lateral_thigh: [capsule(at('thigh', 0.1, 92), at('thigh', 0.88, 90), 3.2)],
  pz_posterior_thigh: [capsule(at('thigh', 0.1, 180), at('thigh', 0.85, 180), 3.6)],
  pz_medial_thigh: [capsule(at('thigh', 0.12, 280), at('thigh', 0.85, 276), 3.2)],
  // Knee
  pz_anterior_knee: [sphere(at('thigh', 1.0, 0), 3.2)],
  pz_medial_knee: [sphere(at('shank', 0.02, 292), 3)],
  pz_lateral_knee: [sphere(at('thigh', 0.98, 82), 3)],
  pz_posterior_knee: [sphere(at('thigh', 1.0, 180), 3.2)],
  // Lower leg, ankle & foot
  pz_calf: [capsule(at('shank', 0.15, 182), at('shank', 0.6, 180), 3.6)],
  pz_lateral_leg: [capsule(at('shank', 0.15, 100), at('shank', 0.85, 102), 2.6)],
  pz_shin: [capsule(at('shank', 0.2, 20), at('shank', 0.85, 14), 2.4)],
  pz_anterior_ankle_toe: [
    capsule(at('shank', 0.94, 345), at('foot', 0.4, 320), 2.2),
    capsule(at('foot', 0.4, 320), at('foot', 0.95, 300), 1.8),
  ],
  pz_lateral_ankle: [capsule(at('shank', 0.97, 112), at('foot', 0.3, 100), 2.4)],
  pz_heel: [capsule(at('shank', 0.92, 180), at('foot', 0.06, 180), 2.6)],
  pz_arch_instep: [capsule(at('foot', 0.3, 235), at('foot', 0.62, 240), 2.2)],
  // Completion pack
  pz_cheek_teeth: [capsule(at('head', 0.6, 48), at('head', 0.8, 58), 2.6)],
  pz_anterior_neck: [capsule(at('neck', 0.1, 18), at('neck', 0.88, 20), 2.4)],
  pz_costal_margin: [capsule(at('torso', 0.56, 22), at('torso', 0.66, 72), 2.6)],
  pz_little_finger: [capsule(at('hand', 0.3, 288), at('hand', 0.96, 278), 1.6)],
  pz_pelvic_floor: [sphere(at('pelvis', 0.98, 168), 2.6)],
  pz_achilles: [capsule(at('shank', 0.7, 180), at('shank', 0.96, 180), 2.0)],
  pz_sole_forefoot: [capsule(at('foot', 0.62, 196), at('foot', 0.9, 176), 2.4)],
  pz_dorsal_foot: [capsule(at('foot', 0.35, 26), at('foot', 0.88, 22), 2.4)],
  // Sports pack
  pz_radial_wrist: [capsule(at('forearm', 0.84, 94), at('hand', 0.12, 92), 2.0)],
} satisfies Record<PainZoneId, ZoneVolume[]>;
