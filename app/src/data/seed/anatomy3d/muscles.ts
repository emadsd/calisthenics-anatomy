/**
 * 3D forms for every structure, authored on the body's RIGHT side.
 *
 * Address cheat-sheet (see src/anatomy3d/body.ts):
 *  torso   s 0 = C7/neck base (y 152) … 1 = iliac crest (y 101)   deg 0 front · 90 right · 180 back
 *  pelvis  s 0 = iliac crest (y 106) … 1 = crotch (y 84)
 *  neck    s 0 = skull base (y 162) … 1 = C7 (y 147);  head s 0 = vertex … 1 = chin
 *  limbs   s 0 = proximal joint … 1 = distal joint;   deg 0 front · 90 lateral · 180 back · 270 medial
 *  forearm/hand are in anatomical position (palm forward): 90 = radial/thumb side, 180 = dorsal
 *  foot    s 0 = heel … 1 = toes;  deg 0 = dorsum · 90 = lateral · 180 = sole · 270 = medial
 * Within a layer, later forms drape over earlier ones — order matters.
 */
import type { Model3D, StructureId } from '../../../domain/schema';
import { at, blob, column, sheet, strap } from './helpers';

const m = (...forms: Model3D['forms']): Model3D => ({ forms });
/** Same, built after the rest of its layer so it lies on top. */
const top = (...forms: Model3D['forms']): Model3D => ({ forms, stackOrder: 1 });

export const MODELS = {
  // ─── Neck & head ─────────────────────────────────────────────────────────────────────
  mus_suboccipitals: m(blob(at('head', 0.74, 158, -0.6), [1.5, 2.4, 1.1])),
  mus_scalenes: m(
    strap([at('neck', 0.12, 92), at('neck', 0.55, 78), at('torso', 0.07, 50)], [1.6, 2.4, 2.2], [0.5, 0.9, 0.5]),
  ),
  mus_levator_scapulae: m(
    strap(
      [at('neck', 0.04, 104), at('neck', 0.45, 120), at('neck', 0.92, 136), at('torso', 0.12, 148)],
      [1.8, 2.4, 2.4, 1.6],
      [0.4, 0.7, 0.7, 0.4],
    ),
  ),
  mus_splenius_capitis: m(
    sheet(
      [at('neck', 0.45, 178), at('torso', 0.12, 178)],
      [at('head', 0.7, 120), at('head', 0.68, 140)],
      [0.3, 0.5, 0.5, 0.3],
    ),
  ),
  mus_sternocleidomastoid: top(
    strap(
      [at('neck', -0.1, 112), at('neck', 0.3, 88), at('neck', 0.66, 52), at('neck', 0.95, 20), at('torso', 0.09, 6)],
      [1.8, 2.4, 2.4, 1.9, 1.1],
      [0.4, 0.8, 0.9, 0.7, 0.3],
    ),
    strap([at('neck', 0.48, 66), at('neck', 0.85, 46), at('torso', 0.07, 24)], [1.1, 1.7, 1.3], [0.25, 0.5, 0.25]),
  ),

  // ─── Shoulder girdle & upper back (deep → superficial) ─────────────────────────────────
  mus_supraspinatus: m(
    strap(
      [at('torso', 0.15, 151), at('torso', 0.12, 133), at('torso', 0.09, 114), at('upper_arm', -0.07, 100)],
      [2.4, 3.0, 2.6, 1.4],
      [0.8, 1.3, 1.1, 0.5],
    ),
  ),
  mus_infraspinatus: m(
    sheet(
      [at('torso', 0.25, 155), at('torso', 0.38, 150), at('torso', 0.5, 142)],
      [at('upper_arm', 0.0, 125), at('upper_arm', 0.04, 140)],
      [0.5, 1.4, 1.5, 0.9, 0.5],
    ),
  ),
  mus_teres_minor: m(
    strap([at('torso', 0.43, 131), at('torso', 0.33, 124), at('upper_arm', 0.07, 150)], [1.8, 2.2, 1.4], [0.7, 1.0, 0.5]),
  ),
  mus_subscapularis: m(
    strap(
      [at('torso', 0.4, 150, -2.6), at('torso', 0.28, 136, -2.8), at('torso', 0.2, 112, -2.0), at('upper_arm', 0.02, 330, -0.6)],
      [4.0, 4.6, 3.4, 1.4],
      [1.2, 1.5, 1.2, 0.6],
    ),
  ),
  mus_pectoralis_minor: m(
    sheet(
      [at('torso', 0.27, 30), at('torso', 0.35, 34), at('torso', 0.44, 38)],
      [at('torso', 0.12, 64), at('torso', 0.13, 67)],
      [0.4, 0.8, 0.7, 0.4],
    ),
  ),
  mus_serratus_anterior: m(
    sheet(
      [
        at('torso', 0.2, 58),
        at('torso', 0.26, 66),
        at('torso', 0.32, 56),
        at('torso', 0.38, 64),
        at('torso', 0.44, 56),
        at('torso', 0.5, 64),
        at('torso', 0.56, 58),
        at('torso', 0.62, 70),
      ],
      [at('torso', 0.2, 128, -1.8), at('torso', 0.52, 132, -1.8)],
      [0.5, 0.8, 0.8, 0.6],
    ),
  ),
  mus_rhomboids: m(
    sheet(
      [at('torso', 0.02, 178), at('torso', 0.32, 178)],
      [at('torso', 0.21, 155), at('torso', 0.5, 143)],
      [0.4, 0.9, 0.8, 0.5],
    ),
  ),
  mus_teres_major: m(
    strap(
      [at('torso', 0.5, 137), at('torso', 0.42, 122), at('upper_arm', 0.15, 196), at('upper_arm', 0.19, 222)],
      [2.6, 3.2, 2.4, 1.4],
      [1.0, 1.5, 1.1, 0.5],
    ),
  ),
  mus_erector_spinae: m(
    strap(
      [at('pelvis', 0.3, 160), at('torso', 0.98, 154), at('torso', 0.75, 151), at('torso', 0.5, 150), at('torso', 0.22, 154)],
      [3.0, 4.2, 3.8, 2.8, 1.6],
      [0.8, 1.9, 1.5, 0.9, 0.5],
    ),
    strap(
      [at('pelvis', 0.35, 171), at('torso', 0.98, 169), at('torso', 0.7, 168), at('torso', 0.4, 169), at('torso', 0.08, 172)],
      [2.2, 3.2, 2.8, 2.0, 1.2],
      [0.8, 2.0, 1.5, 0.9, 0.5],
    ),
  ),
  mus_multifidus: m(
    strap(
      [at('pelvis', 0.42, 175), at('pelvis', 0.1, 175), at('torso', 0.85, 175), at('torso', 0.68, 176)],
      [2.2, 2.6, 2.0, 1.2],
      [0.8, 1.1, 0.9, 0.5],
    ),
  ),
  mus_quadratus_lumborum: m(
    strap([at('pelvis', 0.04, 126), at('torso', 0.92, 130), at('torso', 0.8, 128)], [4.4, 4.6, 3.6], [0.9, 1.1, 0.7]),
  ),
  mus_latissimus_dorsi: m(
    sheet(
      [
        at('torso', 0.48, 178),
        at('torso', 0.8, 178),
        at('torso', 1.02, 176),
        at('pelvis', 0.1, 152),
        at('pelvis', 0.06, 122),
        at('torso', 0.82, 100),
      ],
      [at('upper_arm', 0.12, 205), at('upper_arm', 0.16, 232)],
      [0.3, 0.7, 1.1, 1.4, 1.3, 0.8],
      0.74,
    ),
  ),
  mus_middle_trapezius: top(
    sheet(
      [at('torso', 0.0, 178.5), at('torso', 0.2, 178.5)],
      [at('torso', 0.075, 112), at('torso', 0.21, 151)],
      [0.4, 0.8, 0.7, 0.4],
    ),
  ),
  mus_lower_trapezius: top(
    sheet(
      [at('torso', 0.22, 178.5), at('torso', 0.64, 178.5)],
      [at('torso', 0.2, 151), at('torso', 0.25, 152)],
      [0.3, 0.6, 0.7, 0.4],
    ),
  ),
  mus_upper_trapezius: top(
    sheet(
      [at('head', 0.6, 178.5), at('neck', 0.15, 178.5), at('neck', 0.6, 178.5), at('torso', 0.0, 178.5)],
      [at('torso', 0.07, 62), at('torso', 0.065, 86), at('torso', 0.075, 108)],
      [0.3, 0.6, 1.0, 0.9, 0.5],
    ),
  ),
  mus_deltoid: top(
    sheet(
      [
        at('torso', 0.075, 64),
        at('upper_arm', -0.14, 30),
        at('upper_arm', -0.155, 90),
        at('upper_arm', -0.14, 150),
        at('torso', 0.1, 116),
      ],
      [at('upper_arm', 0.44, 85), at('upper_arm', 0.46, 98)],
      [0.8, 1.7, 2.0, 1.4, 0.5],
    ),
  ),

  // ─── Chest ───────────────────────────────────────────────────────────────────────────
  mus_pectoralis_major: m(
    sheet(
      [at('torso', 0.1, 3), at('torso', 0.32, 3), at('torso', 0.52, 5), at('torso', 0.6, 20)],
      [at('upper_arm', 0.21, 12), at('upper_arm', 0.13, 18)],
      [0.5, 1.4, 1.8, 1.5, 0.8],
      0.66,
    ),
    sheet(
      [at('torso', 0.085, 5), at('torso', 0.075, 30), at('torso', 0.075, 55)],
      [at('upper_arm', 0.26, 14), at('upper_arm', 0.22, 20)],
      [0.4, 1.0, 1.2, 0.6],
      0.7,
    ),
  ),

  // ─── Arm ─────────────────────────────────────────────────────────────────────────────
  mus_brachialis: m(
    strap(
      [at('upper_arm', 0.45, 20), at('upper_arm', 0.7, 8), at('upper_arm', 0.93, 4), at('forearm', 0.09, 355)],
      [2.4, 5.0, 4.8, 1.6],
      [0.6, 1.1, 1.0, 0.4],
    ),
  ),
  mus_biceps_brachii: m(
    strap(
      [
        at('torso', 0.12, 64),
        at('upper_arm', 0.12, 348),
        at('upper_arm', 0.32, 0),
        at('upper_arm', 0.62, 2),
        at('upper_arm', 0.9, 5),
        at('forearm', 0.11, 12),
      ],
      [1.0, 2.6, 3.6, 4.0, 3.0, 1.1],
      [0.4, 1.2, 2.1, 2.3, 1.3, 0.4],
    ),
    strap([at('upper_arm', -0.1, 45), at('upper_arm', 0.1, 20), at('upper_arm', 0.3, 8)], [0.9, 1.6, 2.4], [0.3, 0.7, 1.2]),
  ),
  mus_triceps_brachii: m(
    strap(
      [at('torso', 0.22, 116), at('upper_arm', 0.15, 205), at('upper_arm', 0.45, 200), at('upper_arm', 0.8, 186), at('upper_arm', 1.0, 180)],
      [1.2, 3.2, 3.8, 3.4, 1.6],
      [0.4, 1.2, 1.8, 1.0, 0.5],
    ),
    strap(
      [at('upper_arm', 0.06, 132), at('upper_arm', 0.35, 150), at('upper_arm', 0.7, 168), at('upper_arm', 0.98, 178)],
      [2.0, 3.6, 3.2, 1.4],
      [0.6, 1.6, 1.2, 0.4],
    ),
  ),

  // ─── Forearm (anatomical position) ──────────────────────────────────────────────────
  mus_supinator: m(
    strap(
      [at('upper_arm', 0.98, 118), at('forearm', 0.08, 140), at('forearm', 0.2, 112), at('forearm', 0.29, 82)],
      [1.4, 2.4, 2.2, 1.2],
      [0.6, 0.8, 0.7, 0.4],
    ),
  ),
  mus_wrist_flexors: m(
    sheet(
      [at('upper_arm', 0.94, 255), at('forearm', 0.04, 278), at('forearm', 0.09, 322), at('forearm', 0.13, 2)],
      [at('forearm', 0.95, 272), at('forearm', 0.97, 318), at('forearm', 0.97, 8), at('forearm', 0.95, 48)],
      [0.6, 1.5, 1.4, 0.7, 0.3],
    ),
  ),
  mus_wrist_extensors: m(
    sheet(
      [at('upper_arm', 0.86, 102), at('upper_arm', 0.98, 118), at('forearm', 0.06, 152), at('forearm', 0.1, 205)],
      [at('forearm', 0.95, 102), at('forearm', 0.97, 140), at('forearm', 0.97, 185), at('forearm', 0.95, 232)],
      [0.6, 1.4, 1.3, 0.6, 0.3],
    ),
  ),
  mus_brachioradialis: top(
    strap(
      [
        at('upper_arm', 0.7, 100),
        at('upper_arm', 0.95, 78),
        at('forearm', 0.15, 58),
        at('forearm', 0.45, 74),
        at('forearm', 0.75, 86),
        at('forearm', 0.97, 92),
      ],
      [1.4, 2.6, 3.2, 2.4, 1.4, 0.8],
      [0.4, 1.0, 1.4, 0.8, 0.4, 0.3],
    ),
  ),

  // ─── Trunk front ─────────────────────────────────────────────────────────────────────
  mus_external_oblique: m(
    sheet(
      [at('torso', 0.42, 58), at('torso', 0.56, 72), at('torso', 0.7, 88), at('torso', 0.86, 100)],
      [at('torso', 0.52, 24), at('torso', 0.74, 24), at('pelvis', 0.2, 30), at('pelvis', 0.08, 76)],
      [0.4, 0.9, 1.0, 0.7, 0.4],
    ),
  ),
  mus_rectus_abdominis: top(
    strap(
      [
        at('pelvis', 0.7, 5),
        at('pelvis', 0.35, 6),
        at('torso', 0.92, 7),
        at('torso', 0.76, 8),
        at('torso', 0.62, 10),
        at('torso', 0.5, 12),
      ],
      [3.4, 5.2, 6.6, 7.2, 7.8, 8.6],
      [0.5, 0.8, 0.95, 0.95, 0.3, 0.95, 1.0, 0.95, 0.3, 1.0, 1.0, 0.3, 0.95, 0.9, 0.6],
    ),
  ),
  mus_iliopsoas: m(
    strap(
      [
        at('torso', 0.78, 24, -8.6),
        at('torso', 1.02, 26, -8.4),
        at('pelvis', 0.32, 32, -6),
        at('pelvis', 0.56, 34, -2.6),
        at('thigh', 0.1, 300, -1.6),
      ],
      [2.6, 3.8, 4.4, 3.6, 2.0],
      [2.4, 3.2, 3.4, 2.6, 1.4],
    ),
    strap([at('pelvis', 0.04, 62, -4.2), at('pelvis', 0.3, 46, -4.4), at('pelvis', 0.55, 36, -2.8)], [5, 5.5, 3.6], [1.6, 2.2, 2]),
  ),

  // ─── Hip ─────────────────────────────────────────────────────────────────────────────
  mus_gluteus_minimus: m(
    sheet(
      [at('pelvis', 0.12, 82), at('pelvis', 0.08, 105), at('pelvis', 0.14, 130)],
      [at('pelvis', 0.53, 90), at('pelvis', 0.56, 98)],
      [0.4, 1.0, 0.9, 0.5],
    ),
  ),
  mus_piriformis: m(
    strap([at('pelvis', 0.42, 172, -1.2), at('pelvis', 0.43, 148), at('pelvis', 0.48, 118)], [3.0, 2.6, 1.4], [1.0, 1.2, 0.6]),
  ),
  mus_gluteus_medius: m(
    sheet(
      [at('pelvis', 0.04, 68), at('pelvis', 0.0, 98), at('pelvis', 0.03, 128), at('pelvis', 0.12, 150)],
      [at('pelvis', 0.52, 92), at('pelvis', 0.56, 102)],
      [0.5, 1.6, 1.7, 1.0, 0.5],
    ),
  ),
  mus_tfl: m(
    strap(
      [at('pelvis', 0.24, 52), at('pelvis', 0.45, 62), at('thigh', 0.06, 76), at('thigh', 0.2, 84)],
      [1.6, 3.0, 2.8, 1.4],
      [0.5, 1.3, 1.0, 0.3],
    ),
  ),
  mus_gluteus_maximus: top(
    sheet(
      [at('pelvis', 0.02, 146), at('pelvis', 0.2, 164), at('pelvis', 0.45, 175), at('pelvis', 0.72, 177)],
      [at('thigh', 0.0, 104), at('thigh', 0.09, 116), at('thigh', 0.18, 130), at('thigh', 0.26, 146)],
      [0.6, 2.4, 3.2, 2.4, 0.9],
    ),
  ),

  // ─── Thigh ───────────────────────────────────────────────────────────────────────────
  mus_adductor_magnus: m(
    sheet(
      [at('pelvis', 0.8, 178), at('thigh', 0.0, 215), at('thigh', 0.0, 250)],
      [at('thigh', 0.55, 222), at('thigh', 0.8, 245), at('thigh', 0.96, 282)],
      [0.6, 1.8, 2.0, 1.2, 0.5],
    ),
  ),
  mus_adductor_longus: m(
    strap(
      [at('pelvis', 0.74, 16), at('thigh', 0.1, 302), at('thigh', 0.3, 286), at('thigh', 0.5, 268)],
      [2.4, 6.0, 5.6, 2.6],
      [0.6, 1.5, 1.3, 0.4],
    ),
  ),
  mus_vastus_lateralis: m(
    strap(
      [at('thigh', 0.04, 96), at('thigh', 0.3, 94), at('thigh', 0.6, 82), at('thigh', 0.85, 56), at('thigh', 0.99, 34)],
      [4.6, 9.4, 10.0, 7.4, 3.0],
      [0.8, 2.0, 2.2, 1.4, 0.5],
    ),
  ),
  mus_vastus_medialis: m(
    strap(
      [at('thigh', 0.35, 300), at('thigh', 0.6, 304), at('thigh', 0.82, 318), at('thigh', 0.98, 338)],
      [2.6, 5.6, 7.0, 3.4],
      [0.5, 1.4, 2.2, 0.6],
    ),
  ),
  mus_rectus_femoris: m(
    strap(
      [at('pelvis', 0.4, 40), at('thigh', 0.08, 8), at('thigh', 0.3, 2), at('thigh', 0.6, 0), at('thigh', 0.88, 0), at('thigh', 1.02, 0)],
      [1.8, 4.6, 6.4, 6.4, 4.4, 2.6],
      [0.5, 1.4, 2.2, 2.0, 1.0, 0.6],
    ),
    strap([at('thigh', 1.03, 0), at('shank', 0.06, 0), at('shank', 0.13, 2)], [3.6, 2.4, 2.2], [0.9, 0.4, 0.3]),
  ),
  mus_gracilis: top(
    strap(
      [at('thigh', -0.02, 292), at('thigh', 0.3, 272), at('thigh', 0.65, 262), at('thigh', 0.95, 262), at('shank', 0.12, 292)],
      [3.6, 3.8, 3.0, 1.8, 1.0],
      [0.5, 0.9, 0.8, 0.4, 0.3],
    ),
  ),
  mus_biceps_femoris: m(
    strap(
      [at('thigh', 0.02, 186), at('thigh', 0.3, 170), at('thigh', 0.6, 156), at('thigh', 0.88, 140), at('shank', 0.06, 124)],
      [2.8, 5.2, 5.6, 4.0, 1.4],
      [0.6, 1.6, 1.8, 1.0, 0.4],
    ),
  ),
  mus_medial_hamstrings: m(
    strap(
      [at('thigh', 0.02, 200), at('thigh', 0.3, 212), at('thigh', 0.6, 222), at('thigh', 0.88, 240), at('shank', 0.08, 266)],
      [3.0, 5.4, 5.8, 4.0, 1.4],
      [0.6, 1.6, 1.8, 1.0, 0.4],
    ),
  ),
  mus_sartorius: top(
    strap(
      [
        at('pelvis', 0.27, 50),
        at('thigh', 0.1, 14),
        at('thigh', 0.35, 330),
        at('thigh', 0.65, 292),
        at('thigh', 0.92, 272),
        at('shank', 0.1, 286),
      ],
      [1.6, 3.2, 3.6, 3.2, 2.4, 1.2],
      [0.4, 0.8, 0.9, 0.8, 0.6, 0.3],
    ),
  ),

  // ─── Lower leg ───────────────────────────────────────────────────────────────────────
  mus_soleus: m(
    strap(
      [at('shank', 0.08, 178), at('shank', 0.3, 180), at('shank', 0.55, 180), at('shank', 0.78, 180), at('shank', 0.95, 180)],
      [5.0, 8.6, 8.6, 5.0, 2.0],
      [0.6, 1.3, 1.5, 0.8, 0.4],
    ),
  ),
  mus_tibialis_anterior: m(
    strap(
      [at('shank', 0.08, 38), at('shank', 0.3, 38), at('shank', 0.6, 30), at('shank', 0.88, 10), at('foot', 0.3, 330), at('foot', 0.45, 300)],
      [2.2, 3.6, 3.0, 1.4, 1.0, 0.8],
      [0.6, 1.4, 1.0, 0.5, 0.4, 0.3],
    ),
  ),
  mus_fibularis: m(
    strap(
      [at('shank', 0.06, 110), at('shank', 0.35, 104), at('shank', 0.7, 110), at('shank', 0.95, 128), at('foot', 0.2, 112), at('foot', 0.45, 98)],
      [2.4, 3.4, 3.0, 1.4, 1.0, 0.8],
      [0.6, 1.2, 1.0, 0.4, 0.3, 0.3],
    ),
  ),
  mus_gastrocnemius: top(
    strap(
      [at('thigh', 0.94, 214), at('shank', 0.12, 205), at('shank', 0.32, 194), at('shank', 0.52, 184), at('shank', 0.75, 180), at('shank', 1.0, 180)],
      [2.2, 5.6, 6.0, 3.6, 1.8, 1.4],
      [0.6, 1.8, 2.0, 0.6, 0.4, 0.5],
    ),
    strap(
      [at('thigh', 0.94, 150), at('shank', 0.12, 158), at('shank', 0.3, 168), at('shank', 0.48, 178), at('shank', 0.6, 180)],
      [2.0, 4.8, 5.0, 3.0, 1.6],
      [0.6, 1.6, 1.6, 0.6, 0.4],
    ),
  ),

  // ─── Joints ──────────────────────────────────────────────────────────────────────────
  jnt_thoracic_spine: {
    forms: [column(at('torso', 0.02, 180, -2.2), at('torso', 0.64, 180, -2.4), 12, [2.4, 3.2, 2.8])],
    midline: true,
  },
  jnt_lumbar_spine: {
    forms: [column(at('torso', 0.68, 180, -2.6), at('pelvis', 0.06, 180, -2.8), 5, [3.2, 4.0, 3.2])],
    midline: true,
  },
  jnt_wrist: m(blob(at('forearm', 1.0, 0, -1.5), [1.3, 2.6, 1.3])),
  jnt_hip: m(blob(at('pelvis', 0.55, 62, -6), [3, 3, 3])),
  jnt_ankle: m(
    blob(at('shank', 1.0, 0, -2.6), [1.6, 2.6, 2.0]),
    blob(at('shank', 1.0, 100, -0.5), [1.4, 1.1, 1.0]),
    blob(at('shank', 0.97, 262, -0.5), [1.4, 1.1, 1.0]),
  ),

  // ─── Completion pack: jaw & scalp ────────────────────────────────────────────────────
  mus_masseter: m(
    strap([at('head', 0.55, 68), at('head', 0.7, 74), at('head', 0.85, 82)], [3.0, 3.6, 3.0], [0.6, 1.2, 0.7]),
  ),
  mus_temporalis: m(
    sheet(
      [at('head', 0.27, 48), at('head', 0.21, 78), at('head', 0.27, 112), at('head', 0.4, 126)],
      [at('head', 0.58, 74, -0.4), at('head', 0.6, 84, -0.4)],
      [0.3, 0.7, 0.8, 0.4],
    ),
  ),
  mus_pterygoids: m(
    blob(at('head', 0.64, 80, -2.4), [1.0, 1.9, 0.8]),
    blob(at('head', 0.78, 86, -2.0), [1.8, 1.4, 0.8]),
  ),
  mus_occipitofrontalis: m(
    sheet([at('head', 0.19, 3), at('head', 0.21, 42)], [at('head', 0.35, 3), at('head', 0.37, 40)], [0.2, 0.35, 0.2]),
    sheet([at('head', 0.36, 172), at('head', 0.35, 138)], [at('head', 0.52, 172), at('head', 0.5, 142)], [0.2, 0.35, 0.2]),
  ),

  // ─── Completion pack: deep neck ──────────────────────────────────────────────────────
  mus_semispinalis: m(
    strap(
      [at('head', 0.66, 172, -0.5), at('neck', 0.15, 172, -0.8), at('neck', 0.55, 173, -0.9), at('torso', 0.1, 174, -0.8)],
      [2.0, 2.4, 2.2, 1.6],
      [0.6, 1.0, 1.0, 0.5],
    ),
  ),
  mus_deep_neck_flexors: m(
    strap(
      [at('neck', -0.12, 10, -3.4), at('neck', 0.35, 10, -3.6), at('neck', 0.8, 12, -3.8), at('torso', 0.06, 10, -4.2)],
      [1.4, 1.8, 1.8, 1.2],
      [0.8, 1.0, 1.0, 0.6],
    ),
  ),

  // ─── Completion pack: breathing & deep core ──────────────────────────────────────────
  mus_diaphragm: {
    forms: [blob(at('torso', 0.58, 0, -9.6), [3.0, 11.5, 7.6])],
    midline: true,
  },
  mus_transversus_abdominis: m(
    sheet(
      [at('torso', 0.6, 96, -1.8), at('torso', 0.8, 98, -1.8), at('pelvis', 0.04, 92, -1.8)],
      [at('torso', 0.6, 12, -1.8), at('torso', 0.8, 10, -1.8), at('pelvis', 0.16, 10, -1.8)],
      [0.3, 0.45, 0.3],
    ),
  ),
  mus_internal_oblique: m(
    sheet(
      [at('pelvis', 0.1, 64, -0.8), at('pelvis', 0.03, 96, -0.8), at('torso', 0.92, 112, -0.8)],
      [at('pelvis', 0.22, 16, -0.8), at('torso', 0.74, 20, -0.8), at('torso', 0.62, 56, -0.8)],
      [0.4, 0.7, 0.4],
    ),
  ),

  // ─── Completion pack: arm, forearm & hand (anatomical position) ──────────────────────
  mus_coracobrachialis: m(
    strap(
      [at('upper_arm', -0.06, 335, -0.8), at('upper_arm', 0.15, 312), at('upper_arm', 0.35, 292), at('upper_arm', 0.52, 280)],
      [1.6, 2.2, 2.0, 1.2],
      [0.6, 1.0, 0.9, 0.4],
    ),
  ),
  mus_pronator_teres: m(
    strap(
      [at('upper_arm', 0.97, 262), at('forearm', 0.1, 322), at('forearm', 0.27, 24), at('forearm', 0.42, 66)],
      [1.4, 2.4, 2.2, 1.2],
      [0.4, 0.9, 0.8, 0.3],
    ),
  ),
  mus_thenar: m(
    strap([at('hand', 0.05, 32), at('hand', 0.19, 56), at('hand', 0.34, 80)], [1.8, 2.8, 1.8], [0.5, 1.0, 0.5]),
  ),
  mus_hypothenar: m(
    strap([at('hand', 0.06, 328), at('hand', 0.24, 306), at('hand', 0.44, 288)], [1.4, 2.1, 1.3], [0.4, 0.8, 0.4]),
  ),
  mus_hand_interossei: m(
    sheet([at('hand', 0.14, 148), at('hand', 0.14, 222)], [at('hand', 0.5, 146), at('hand', 0.5, 224)], [0.2, 0.35, 0.2]),
    strap([at('hand', 0.1, 108), at('hand', 0.24, 112), at('hand', 0.38, 118)], [1.4, 1.9, 1.3], [0.4, 0.8, 0.4]),
  ),

  // ─── Completion pack: pelvis, hip & thigh ────────────────────────────────────────────
  mus_pelvic_floor: { forms: [blob(at('pelvis', 0.86, 0, -7.6), [1.2, 5.4, 6.2])], midline: true },
  mus_deep_hip_rotators: m(
    strap([at('pelvis', 0.55, 166, -1.1), at('pelvis', 0.56, 144, -1.0), at('pelvis', 0.58, 118, -0.9)], [2.4, 2.2, 1.4], [0.8, 0.9, 0.5]),
    strap([at('pelvis', 0.66, 160, -1.1), at('pelvis', 0.67, 140, -1.0), at('pelvis', 0.68, 118, -0.9)], [2.4, 2.4, 1.6], [0.8, 0.9, 0.5]),
  ),
  mus_pectineus: m(
    strap([at('pelvis', 0.6, 22, -0.6), at('thigh', 0.02, 330, -0.6), at('thigh', 0.13, 300, -0.6)], [2.8, 3.0, 1.6], [0.6, 0.8, 0.4]),
  ),
  mus_vastus_intermedius: m(
    strap(
      [at('thigh', 0.12, 12, -1.5), at('thigh', 0.4, 10, -1.5), at('thigh', 0.7, 6, -1.4), at('thigh', 0.88, 2, -1.3)],
      [4.6, 6.4, 6.0, 3.6],
      [1.0, 1.6, 1.4, 0.6],
    ),
  ),

  // ─── Completion pack: knee, deep calf & foot ─────────────────────────────────────────
  mus_popliteus: m(
    strap([at('thigh', 0.98, 136, -1.6), at('shank', 0.06, 180, -1.8), at('shank', 0.17, 218, -1.6)], [1.6, 2.8, 2.0], [0.6, 0.9, 0.5]),
  ),
  mus_tibialis_posterior: m(
    strap(
      [at('shank', 0.12, 196, -2.6), at('shank', 0.4, 200, -2.8), at('shank', 0.75, 214, -2.0), at('shank', 0.98, 258, -0.6), at('foot', 0.42, 268, -0.4)],
      [2.4, 3.0, 2.2, 1.0, 0.8],
      [1.0, 1.3, 1.0, 0.4, 0.3],
    ),
  ),
  mus_long_toe_flexors: m(
    strap(
      [at('shank', 0.3, 228, -1.6), at('shank', 0.62, 232, -1.4), at('shank', 0.97, 252, -0.6), at('foot', 0.3, 214, -0.6), at('foot', 0.78, 190, -0.6)],
      [1.8, 2.2, 1.0, 0.9, 0.8],
      [0.7, 0.9, 0.4, 0.3, 0.3],
    ),
    strap(
      [at('shank', 0.45, 168, -2.0), at('shank', 0.78, 190, -1.6), at('shank', 1.0, 236, -0.8), at('foot', 0.3, 238, -0.6), at('foot', 0.88, 246, -0.5)],
      [2.0, 2.2, 1.0, 0.8, 0.7],
      [0.8, 0.9, 0.4, 0.3, 0.3],
    ),
  ),
  mus_long_toe_extensors: m(
    strap(
      [at('shank', 0.08, 72), at('shank', 0.35, 70), at('shank', 0.7, 58), at('shank', 0.95, 36), at('foot', 0.4, 32), at('foot', 0.9, 30)],
      [1.8, 2.4, 2.0, 1.2, 1.6, 2.4],
      [0.5, 0.9, 0.7, 0.3, 0.25, 0.2],
    ),
    strap([at('shank', 0.55, 46, -0.8), at('shank', 0.9, 18), at('foot', 0.4, 334), at('foot', 0.95, 316)], [1.2, 1.0, 0.8, 0.8], [0.5, 0.3, 0.25, 0.2]),
  ),
  mus_short_toe_extensors: m(
    strap([at('foot', 0.3, 72), at('foot', 0.48, 52), at('foot', 0.64, 30)], [1.6, 2.2, 1.4], [0.4, 0.7, 0.3]),
  ),
  mus_plantar_intrinsics: m(
    strap([at('foot', 0.12, 180), at('foot', 0.35, 182), at('foot', 0.6, 182), at('foot', 0.8, 180)], [2.2, 3.2, 3.6, 2.8], [0.4, 0.8, 0.7, 0.3]),
  ),
  mus_abductor_hallucis: m(
    strap([at('foot', 0.1, 226), at('foot', 0.35, 236), at('foot', 0.6, 246), at('foot', 0.8, 252)], [1.8, 2.4, 2.0, 1.2], [0.5, 1.0, 0.8, 0.4]),
  ),

  // ─── Sports pack ───────────────────────────────────────────────────────────────────────
  mus_anconeus: m(
    strap([at('upper_arm', 0.95, 122), at('forearm', 0.06, 148), at('forearm', 0.18, 172)], [1.6, 2.2, 1.1], [0.4, 0.6, 0.3]),
  ),
  mus_plantaris: m(
    strap(
      [at('thigh', 0.9, 150, -0.9), at('shank', 0.03, 172, -1.3), at('shank', 0.14, 188, -1.7), at('shank', 0.5, 194, -1.7), at('shank', 0.95, 190, -0.8)],
      [1.6, 2.0, 1.1, 0.5, 0.4],
      [0.5, 0.7, 0.4, 0.2, 0.2],
    ),
  ),
  mus_intercostals: m(
    sheet(
      [at('torso', 0.2, 42, -0.9), at('torso', 0.42, 46, -0.9), at('torso', 0.62, 52, -0.9)],
      [at('torso', 0.2, 142, -0.9), at('torso', 0.42, 138, -0.9), at('torso', 0.62, 134, -0.9)],
      [0.2, 0.3, 0.2],
    ),
  ),
  mus_serratus_posterior_superior: m(
    sheet(
      [at('torso', 0.0, 177, -1.3), at('torso', 0.14, 177, -1.3)],
      [at('torso', 0.16, 151, -1.4), at('torso', 0.36, 147, -1.4)],
      [0.2, 0.35, 0.2],
    ),
  ),
  mus_serratus_posterior_inferior: top(
    sheet(
      [at('torso', 0.68, 177, -0.5), at('torso', 0.92, 177, -0.5)],
      [at('torso', 0.56, 128, -0.5), at('torso', 0.74, 124, -0.5)],
      [0.25, 0.4, 0.25],
    ),
  ),
  mus_splenius_cervicis: m(
    strap(
      [at('torso', 0.3, 176, -1.7), at('torso', 0.12, 168, -1.9), at('neck', 0.75, 142, -1.9), at('neck', 0.3, 126, -1.6)],
      [2.0, 2.4, 2.2, 1.6],
      [0.4, 0.6, 0.6, 0.4],
    ),
  ),
  mus_apl_epb: top(
    strap(
      [at('forearm', 0.36, 186, -0.3), at('forearm', 0.55, 158), at('forearm', 0.74, 122), at('forearm', 0.92, 96), at('hand', 0.07, 90)],
      [2.0, 2.4, 1.8, 1.2, 0.9],
      [0.5, 0.8, 0.6, 0.3, 0.25],
    ),
  ),
  mus_subclavius: m(
    strap([at('torso', 0.09, 18, -1.0), at('torso', 0.06, 34, -1.0), at('torso', 0.035, 52, -0.9)], [1.0, 1.4, 0.9], [0.5, 0.7, 0.4]),
  ),
  mus_palmaris_longus: top(
    strap(
      [at('upper_arm', 0.96, 265), at('forearm', 0.12, 330), at('forearm', 0.4, 358), at('forearm', 0.7, 2), at('forearm', 0.98, 0), at('hand', 0.25, 0)],
      [1.2, 2.0, 1.5, 0.5, 0.5, 2.4],
      [0.4, 0.6, 0.5, 0.2, 0.2, 0.1],
    ),
  ),
} satisfies Record<StructureId, Model3D>;

export type ModelledStructureId = keyof typeof MODELS;
