#!/usr/bin/env python3
"""
Builds the demo's human body (src/demo/human/data.ts) from MakeHuman's CC0 base mesh.

The demo rig (src/demo/rig.ts) is a skeleton of anatomical angles; this script fits a real human
surface to it once, offline, so the app can skin it on the GPU (src/demo/human, src/demo/gl):

  1. MakeHuman's base mesh, shaped with its macro targets (a young, lean, athletic man), in its
     A-pose rest position, scaled to the rig's 180 cm.
  2. The shoulders and hips are moved, with their skin weights, onto the rig's joint positions so the
     surface follows the rig without tearing.
  3. Each rig segment gets a bind frame from the MakeHuman joints (origin, orientation, stretch along
     the bone to the rig's segment length). MakeHuman's 163 bone weights are summed into the rig's
     44 segments (4 per vertex).
  4. Per-vertex material: skin, shorts, hair, brows, lips, eyes (with the iris coordinate).
  Before the bind the hands are opened flat: fingers straight and together.

Usage (from the app folder):
    git clone --filter=blob:none --no-checkout --depth 1 https://github.com/makehumancommunity/makehuman.git mh
    (cd mh && git checkout HEAD -- LICENSE.ASSETS.md makehuman/data/3dobjs/base.obj makehuman/data/rigs \
        makehuman/data/targets/macrodetails/{caucasian,african,asian}-male-young.target \
        makehuman/data/targets/macrodetails/universal-male-young-{maxmuscle-averageweight,averagemuscle-minweight,maxmuscle-minweight}.target)
    npx tsx tools/human/rig-rest.ts > rig-rest.json
    python3 tools/human/build_human.py --mh mh/makehuman/data --rig rig-rest.json --out src/demo/human/data.ts

The MakeHuman assets (mesh, skeleton, weights, targets) are CC0 1.0 (mh/LICENSE.ASSETS.md).
"""
import argparse
import base64
import json
import math
import sys

import numpy as np

# ─── Rig segments (order = bone index in the shader) ─────────────────────────────────────
SIDES = ('R', 'L')
FINGERS = {2: 'index', 3: 'middle', 4: 'ring', 5: 'little'}  # MakeHuman's number → name; 1 = first bone, 2 = the rest
SEGMENTS = ['pelvis', 'lumbar', 'thorax', 'neck', 'head', 'jaw']
for _s in SIDES:
    SEGMENTS += [f'girdle{_s}', f'upperArm1{_s}', f'upperArm{_s}', f'forearm1{_s}', f'forearm{_s}', f'hand{_s}',
                 *(f'{_f}{_i}{_s}' for _f in FINGERS.values() for _i in (1, 2)),
                 f'thumb{_s}', f'thigh{_s}', f'shank{_s}', f'foot{_s}', f'toes{_s}']
SEG = {n: i for i, n in enumerate(SEGMENTS)}

FACE = ('eye', 'levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'special', 'temporalis', 'tongue')


def segment_of(bone: str) -> str:
    """MakeHuman bone → rig segment."""
    side = 'L' if bone.endswith('.L') else 'R' if bone.endswith('.R') else ''
    b = bone.split('.')[0]
    if b in ('root', 'spine05') or b == 'pelvis':
        return 'pelvis'
    if b in ('spine04', 'spine03'):
        return 'lumbar'
    if b in ('spine02', 'spine01', 'breast', 'clavicle'):
        return 'thorax'
    if b.startswith('neck'):
        return 'neck'
    if b == 'jaw':
        return 'jaw'
    if b == 'head' or b.startswith(FACE):
        return 'head'
    if b == 'shoulder01':
        return f'girdle{side}'
    if b == 'upperarm01':
        return f'upperArm1{side}'
    if b == 'upperarm02':
        return f'upperArm{side}'
    if b == 'lowerarm01':
        return f'forearm1{side}'
    if b == 'lowerarm02':
        return f'forearm{side}'
    if b == 'wrist' or b.startswith('metacarpal'):
        return f'hand{side}'
    if b.startswith('finger1-'):
        return f'thumb{side}'
    if b.startswith('finger'):
        return f"{FINGERS[int(b[6])]}{1 if b.endswith('-1') else 2}{side}"
    if b.startswith('upperleg'):
        return f'thigh{side}'
    if b.startswith('lowerleg'):
        return f'shank{side}'
    if b == 'foot':
        return f'foot{side}'
    if b.startswith('toe'):
        return f'toes{side}'
    raise ValueError(f'unmapped bone {bone}')


# ─── MakeHuman input ─────────────────────────────────────────────────────────────────────
SHAPE = [  # (target, weight): MakeHuman's macro weights for male · 25 y · muscle 0.7 · weight 0.3 (lean)
    ('caucasian-male-young', 1 / 3), ('african-male-young', 1 / 3), ('asian-male-young', 1 / 3),
    ('universal-male-young-maxmuscle-averageweight', 0.4 * 0.6),
    ('universal-male-young-averagemuscle-minweight', 0.6 * 0.4),
    ('universal-male-young-maxmuscle-minweight', 0.4 * 0.4),
]
KEEP_GROUPS = ('body', 'helper-l-eye', 'helper-r-eye')
# The shoulder (src/demo/human/index.ts has the same three): how much of the arm's swing the shoulder cap
# follows, where an upper arm hangs with its skin at ease (left side), and the middle of its range of twist.
GIRDLE_SHARE = 0.3
EASE = (0.7, -1.0, 0.4)
TWIST_MIDDLE = 20


def load_obj(path):
    V, F, G = [], [], []
    g = None
    with open(path) as f:
        for line in f:
            if line.startswith('v '):
                V.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('g '):
                g = line.split()[1]
            elif line.startswith('f '):
                F.append([int(t.split('/')[0]) - 1 for t in line.split()[1:]])
                G.append(g)
    return np.array(V), F, G


def apply_targets(V, data):
    V = V.copy()
    for name, w in SHAPE:
        with open(f'{data}/targets/macrodetails/{name}.target') as f:
            for line in f:
                if line.startswith('#') or not line.strip():
                    continue
                p = line.split()
                V[int(p[0])] += w * np.array([float(p[1]), float(p[2]), float(p[3])])
    return V


# ─── Small 3D helpers ────────────────────────────────────────────────────────────────────
def unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else v


def triad(a_local, b_local, a_world, b_world):
    """Rotation R with R·a_local = a_world (exactly) and R·b_local ≈ b_world (orthogonalised)."""
    def frame(a, b):
        e1 = unit(a)
        e2 = unit(b - np.dot(b, e1) * e1)
        return np.column_stack([e1, e2, np.cross(e1, e2)])
    return frame(a_world, b_world) @ frame(a_local, b_local).T


def axis_angle(axis, deg):
    a = unit(np.asarray(axis, float))
    t = math.radians(deg)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K


def rx(deg):
    return axis_angle([1, 0, 0], deg)


def angle_deg(R):
    return math.degrees(math.acos(max(-1.0, min(1.0, (np.trace(R) - 1) / 2))))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mh', required=True, help='makehuman/data folder')
    ap.add_argument('--rig', required=True, help='rig rest pose JSON (tools/human/rig-rest.ts)')
    ap.add_argument('--out', required=True)
    args = ap.parse_args()
    data = args.mh

    V0, F, G = load_obj(f'{data}/3dobjs/base.obj')
    V = apply_targets(V0, data)
    skel = json.load(open(f'{data}/rigs/default.mhskel'))
    mhw = json.load(open(f'{data}/rigs/default_weights.mhw'))['weights']
    rig = json.load(open(args.rig))
    SK = rig['SK']
    P = {k: np.array(v, float) for k, v in rig['p'].items()}

    # Keep the body and the eyeballs; quads → triangles.
    keep_faces = [f for f, g in zip(F, G) if g in KEEP_GROUPS]
    group_of = {}
    for f, g in zip(F, G):
        if g in KEEP_GROUPS:
            for i in f:
                group_of[i] = g
    used = sorted(group_of)
    remap = {old: new for new, old in enumerate(used)}

    # ── Scale: decimetres → cm, MakeHuman's height → the rig's 180 cm, feet on the rig's floor ──
    body_idx = [i for i in used if group_of[i] == 'body']
    lo_y, hi_y = V[body_idx, 1].min(), V[body_idx, 1].max()
    sole_rig = P['ankleR'][1] - 7.3
    top_rig = P['headC'][1] + 11.5
    g = (top_rig - sole_rig) / ((hi_y - lo_y) * 10)
    joints_dm = {k: V[v].mean(axis=0) for k, v in skel['joints'].items()}
    bones = {b: (joints_dm[d['head']], joints_dm[d['tail']]) for b, d in skel['bones'].items()}
    hip_c = (bones['upperleg01.L'][0] + bones['upperleg01.R'][0]) / 2
    # MakeHuman cm space with the hip centre at the rig's root (y: the rig's hip height above its sole).
    def cm(p):
        q = (np.asarray(p) - hip_c) * 10 * g
        return q
    X = cm(V)  # every vertex
    J = {b: (cm(h), cm(t)) for b, (h, t) in bones.items()}
    head = lambda b: J[b][0]
    tail = lambda b: J[b][1]

    # ── Weights → rig segments ───────────────────────────────────────────────────────────
    W = np.zeros((len(V), len(SEGMENTS)))
    for bone, pairs in mhw.items():
        s = SEG[segment_of(bone)]
        for vi, w in pairs:
            W[vi, s] += w
    W /= np.maximum(W.sum(axis=1, keepdims=True), 1e-9)

    def subtree(names):
        return W[:, [SEG[n] for n in names]].sum(axis=1)

    for m, sx in (('R', -1.0), ('L', 1.0)):
        open_hand(X, J, mhw, m, sx)

    # ── Trunk reference points: the centre of the body's cross-section (the rig's joints sit in
    #    the middle of the trunk, MakeHuman's on the spine).
    torso = np.array([i for i in body_idx if W[i, SEG['pelvis']] + W[i, SEG['lumbar']] + W[i, SEG['thorax']] > 0.6])
    def section_centre(y):
        near = torso[np.abs(X[torso, 1] - y) < 1.0]
        mid = near[np.abs(X[near, 0]) < 8]
        return np.array([0.0, y, (X[mid, 2].min() + X[mid, 2].max()) / 2])

    mh = {}
    mh['root'] = np.zeros(3)
    # The base of the neck sits as far above the shoulder joints as the rig's C7 does; the lumbar and
    # thoracic joints at the rig's heights between the hips and C7.
    gh_y = (head('upperarm01.L')[1] + head('upperarm01.R')[1]) / 2
    c7_y = gh_y + (P['c7'][1] - P['ghL'][1])
    mh['c7'] = section_centre(c7_y)
    mh['lumbar'] = section_centre(P['lumbar'][1] * c7_y / P['c7'][1])
    mh['thor'] = section_centre(P['thor'][1] * c7_y / P['c7'][1])
    mh['pivot'] = head('head')
    mh['tmj'] = head('jaw')
    for s, m in (('R', 'R'), ('L', 'L')):
        mh[f'gh{s}'] = head(f'upperarm01.{m}')
        mh[f'elbow{s}'] = head(f'lowerarm01.{m}')
        mh[f'wrist{s}'] = head(f'wrist.{m}')
        mh[f'mcp{s}'] = np.mean([head(f'finger{k}-1.{m}') for k in (2, 3, 4, 5)], axis=0)
        for k, f in FINGERS.items():
            mh[f'{f}1{s}'] = head(f'finger{k}-1.{m}')
            mh[f'{f}2{s}'] = head(f'finger{k}-2.{m}')
        mh[f'tip{s}'] = np.mean([tail(f'finger{k}-3.{m}') for k in (2, 3, 4, 5)], axis=0)
        mh[f'index{s}'] = head(f'finger2-1.{m}')
        mh[f'pinky{s}'] = head(f'finger5-1.{m}')
        mh[f'thumb{s}'] = head(f'finger1-1.{m}')
        mh[f'thumbTip{s}'] = tail(f'finger1-3.{m}')
        mh[f'hip{s}'] = head(f'upperleg01.{m}')
        mh[f'knee{s}'] = head(f'lowerleg01.{m}')
        mh[f'ankle{s}'] = head(f'foot.{m}')
        mh[f'ball{s}'] = np.mean([head(f'toe{k}-1.{m}') for k in (1, 2, 3, 4, 5)], axis=0)
        mh[f'toeTip{s}'] = np.mean([tail(f'toe{k}-{3 if k > 1 else 2}.{m}') for k in (1, 2, 3, 4, 5)], axis=0)

    report = []

    # ── Trunk bind frames: primary axis to the next joint, front = +z ────────────────────
    Z = np.array([0.0, 0, 1])
    Xax = np.array([1.0, 0, 0])
    binds = {}  # name → (R_mh, o_mh, scale, a_local)

    def bind(name, origin_mh, R_mh, a_local=None, length_rig=None, length_mh=None):
        s = 1.0 if a_local is None else length_rig / length_mh
        binds[name] = (R_mh, origin_mh, s, None if a_local is None else unit(np.asarray(a_local, float)))
        report.append(f'{name:10s} rot {angle_deg(R_mh):6.1f}°  stretch {s:5.3f}')

    def chain(name, j0_mh, j1_mh, a_local, front_mh=Z, front_local=Z):
        a_local = np.asarray(a_local, float)
        R_mh = triad(a_local, np.asarray(front_local, float), j1_mh - j0_mh, np.asarray(front_mh, float))
        bind(name, j0_mh, R_mh, a_local, np.linalg.norm(a_local), np.linalg.norm(j1_mh - j0_mh))

    # The pelvis is upright in both: its own frame, at the hip centre (its short axis to the lumbar
    # joint says little about its orientation).
    bind('pelvis', mh['root'], np.eye(3))
    chain('lumbar', mh['lumbar'], mh['thor'], SK['abdomen'])
    chain('thorax', mh['thor'], mh['c7'], SK['chestTop'])
    # The neck's local frame is tilted forward by neckTilt at rest: its local axis is +y.
    chain('neck', mh['c7'], mh['pivot'], [0, SK['neck'], 0], front_local=Z)

    def map_point(seg, p_mh):
        """Where a MakeHuman point lands in the rig's rest pose through segment `seg`'s bind."""
        R_mh, o, s, a = binds[seg]
        l = R_mh.T @ (p_mh - o)
        if a is not None:
            l = l + (s - 1) * np.dot(l, a) * a
        return l  # local, rig rest frame of that segment

    # Rig rest frames (all identity except the neck: rx(neckTilt)).
    R_rest = {n: np.eye(3) for n in SEGMENTS}
    R_rest['neck'] = rx(SK['neckTilt'])
    origin_rest = {'pelvis': P['root'], 'lumbar': P['lumbar'], 'thorax': P['thor'], 'neck': P['c7'], 'head': P['pivot']}

    # Head: upright like the rig's (identity), origin at the top of the neck.
    bind('head', mh['pivot'], np.eye(3))

    # ── Shoulders and hips: move them (with everything they carry) onto the rig's joints ────
    def warp(names, delta):
        w = subtree(names)
        X[:] += w[:, None] * delta[None, :]
        return w

    for s in SIDES:
        # Where the rig's shoulder sits in MakeHuman space, through the thorax bind.
        R_mh, o, sc, a = binds['thorax']
        local = R_rest['thorax'].T @ (P[f'gh{s}'] - P['thor'])
        # Undo the stretch along the thorax axis, then back to MakeHuman space.
        l = local - (1 - 1 / sc) * np.dot(local, a) * a
        target = o + R_mh @ l
        delta = target - mh[f'gh{s}']
        arm = [f'girdle{s}', f'upperArm1{s}', f'upperArm{s}', f'forearm1{s}', f'forearm{s}', f'hand{s}', *(f'{f}{i}{s}' for f in FINGERS.values() for i in (1, 2)), f'thumb{s}']
        # Only the arm and the shoulder cap move fully; the girdle blends into the chest.
        warp(arm, delta)
        for k in ('gh', 'elbow', 'wrist', 'mcp', 'tip', 'index', 'pinky', 'thumb', 'thumbTip', *(f'{f}{i}' for f in FINGERS.values() for i in (1, 2))):
            mh[f'{k}{s}'] = mh[f'{k}{s}'] + delta
        report.append(f'shoulder {s} moved {np.round(delta, 1)} cm')

        R_mh, o, sc, a = binds['pelvis']
        target = o + R_mh @ (P[f'hip{s}'] - P['root'])
        delta = target - mh[f'hip{s}']
        warp([f'thigh{s}', f'shank{s}', f'foot{s}', f'toes{s}'], delta)
        for k in ('hip', 'knee', 'ankle', 'ball', 'toeTip'):
            mh[f'{k}{s}'] = mh[f'{k}{s}'] + delta
        report.append(f'hip {s} moved {np.round(delta, 1)} cm')

    # ── Limb bind frames ─────────────────────────────────────────────────────────────────
    children = {}  # name → (parent, offset in the parent's local frame)
    for s in SIDES:
        sx = -1.0 if s == 'R' else 1.0
        # Upper arm: front = the way the elbow bends (towards the forearm).
        up = mh[f'elbow{s}'] - mh[f'gh{s}']
        fore = mh[f'wrist{s}'] - mh[f'elbow{s}']
        bend = fore - np.dot(fore, unit(up)) * unit(up)
        chain(f'upperArm{s}', mh[f'gh{s}'], mh[f'elbow{s}'], [0, -SK['upperArm'], 0], front_mh=bend)
        # Shoulder cap and the shoulder end of the upper arm, both pivoting at the shoulder joint.
        R_g, R_u1 = shoulder_frames(binds['thorax'][0], binds[f'upperArm{s}'][0], sx)
        bind(f'girdle{s}', mh[f'gh{s}'], R_g)
        bind(f'upperArm1{s}', mh[f'gh{s}'], R_u1, [0, -1, 0], SK['upperArm'], np.linalg.norm(up))
        # Hand frame: fingers along −y, thumb side lateral, palm = +z (the rig's convention).
        fingers = mh[f'mcp{s}'] - mh[f'wrist{s}']
        lat = sx * (mh[f'index{s}'] - mh[f'pinky{s}'])  # → the rig's local +x
        y_h = unit(-fingers)
        x_h = unit(lat - np.dot(lat, y_h) * y_h)
        z_h = np.cross(x_h, y_h)
        palm = z_h
        # Forearm (wrist half): front = palm.
        chain(f'forearm{s}', mh[f'elbow{s}'], mh[f'wrist{s}'], [0, -SK['forearm'], 0], front_mh=palm)
        # Forearm (elbow half): half the twist between the bent upper arm and the forearm.
        U = binds[f'upperArm{s}'][0]
        F2 = binds[f'forearm{s}'][0]
        F1 = half_twist(U, F2)
        bind(f'forearm1{s}', mh[f'elbow{s}'], F1, [0, -1, 0], SK['forearm'], np.linalg.norm(fore))
        # Hand: wrist → knuckles.
        mcp_rig = np.array([0, -9.6, 0.2])
        Rh = triad(mcp_rig, Z, fingers, z_h)
        bind(f'hand{s}', mh[f'wrist{s}'], Rh, mcp_rig, np.linalg.norm(mcp_rig), np.linalg.norm(fingers))
        # Fingers and thumb: the hand's frame, pivoting at the knuckles / thumb base.
        for c in ('thumb', *(f'{f}{i}' for f in FINGERS.values() for i in (1, 2))):
            bind(f'{c}{s}', mh[f'{c}{s}'], Rh)
            children[f'{c}{s}'] = (f'hand{s}', map_point(f'hand{s}', mh[f'{c}{s}']))
        # Legs.
        chain(f'thigh{s}', mh[f'hip{s}'], mh[f'knee{s}'], [0, -SK['thigh'], 0])
        chain(f'shank{s}', mh[f'knee{s}'], mh[f'ankle{s}'], [0, -SK['shank'], 0])
        ball_rig = np.array([0, -5.3, 14.5])
        chain(f'foot{s}', mh[f'ankle{s}'], mh[f'ball{s}'], ball_rig, front_mh=Xax, front_local=Xax)
        bind(f'toes{s}', mh[f'ball{s}'], binds[f'foot{s}'][0])
        children[f'toes{s}'] = (f'foot{s}', map_point(f'foot{s}', mh[f'ball{s}']))
    # Jaw: the head's frame, pivoting at the jaw joint.
    bind('jaw', mh['tmj'], np.eye(3))
    children['jaw'] = ('head', map_point('head', mh['tmj']))

    # ── Check the rest pose: every vertex through each of its segments should land in one place ──
    rest_R = dict(R_rest)
    rest_o = dict(origin_rest)
    for s in SIDES:
        rest_R[f'girdle{s}'], rest_R[f'upperArm1{s}'] = shoulder_frames(R_rest['thorax'], R_rest[f'upperArm{s}'], -1.0 if s == 'R' else 1.0)
        rest_o[f'girdle{s}'] = P[f'gh{s}']
        rest_o[f'upperArm1{s}'] = P[f'gh{s}']
        rest_o[f'upperArm{s}'] = P[f'gh{s}']
        rest_o[f'forearm1{s}'] = P[f'elbow{s}']
        rest_o[f'forearm{s}'] = P[f'elbow{s}']
        rest_o[f'hand{s}'] = P[f'wrist{s}']
        rest_o[f'thigh{s}'] = P[f'hip{s}']
        rest_o[f'shank{s}'] = P[f'knee{s}']
        rest_o[f'foot{s}'] = P[f'ankle{s}']
    for c, (par, off) in children.items():
        rest_o[c] = rest_o[par] + rest_R[par] @ off

    K = {}
    for n in SEGMENTS:
        R_mh, o, s, a = binds[n]
        M = np.eye(3) if a is None else np.eye(3) + (s - 1) * np.outer(a, a)
        K[n] = M @ R_mh.T

    def place(i, n):
        return rest_o[n] + rest_R[n] @ (K[n] @ (X[i] - binds[n][1]))

    def rest_place(i):
        return sum(W[i, j] * place(i, SEGMENTS[j]) for j in np.nonzero(W[i] > 0)[0])

    worst = []
    for i in used:
        segs = [j for j in np.argsort(-W[i])[:4] if W[i, j] > 0.05]
        if len(segs) < 2:
            continue
        pts = [place(i, SEGMENTS[j]) for j in segs]
        spread = max(np.linalg.norm(p - pts[0]) for p in pts)
        worst.append((spread, i, [SEGMENTS[j] for j in segs]))
    worst.sort(reverse=True)
    for y in (-8, 0, 10, 20, 30, 40):
        sel = [i for i in body_idx if abs(place(i, 'pelvis')[1] - y) < 1.5 and abs(X[i, 0]) < 9 and W[i, SEG['pelvis']] + W[i, SEG['lumbar']] + W[i, SEG['thorax']] > 0.5]
        if sel:
            zs = [rest_place(i)[2] for i in sel]
            report.append(f'trunk at y={y:3d}: z {min(zs):6.1f} … {max(zs):5.1f}')
    report.append('rest-pose seams (cm, worst): ' + ', '.join(f'{w:.1f} {"/".join(s)}' for w, _, s in worst[:8]))

    # ── Mesh: positions in the bind space, normals, 4 weights, materials ─────────────────
    tris = []
    for f in keep_faces:
        a, b, c, d = (remap[i] for i in f)
        tris += [(a, b, c), (a, c, d)]
    tris = np.array(tris, dtype=np.int64)
    pos = X[used]
    nrm = np.zeros_like(pos)
    for t in tris:
        p0, p1, p2 = pos[t]
        fn = np.cross(p1 - p0, p2 - p0)
        nrm[t] += fn
    nrm = np.array([unit(n) for n in nrm])

    Wu = W[used]
    idx4 = np.argsort(-Wu, axis=1)[:, :4]
    w4 = np.take_along_axis(Wu, idx4, axis=1)
    w4 /= np.maximum(w4.sum(axis=1, keepdims=True), 1e-9)

    mats = materials([group_of[i] for i in used], pos, nrm, Wu, mh)

    write_ts(args.out, pos, nrm, idx4, w4, mats, tris, K, binds, children, report)
    print('\n'.join(report))
    print(f'{len(used)} vertices · {len(tris)} triangles · scale {g:.4f}')


# The open hand: where each finger's bones point, in degrees — sideways (+ toward the thumb) and toward the palm.
OPEN_HAND = {
    1: [(40, 30), (24, 22), (14, 18)],
    2: [(3.5, 3), (2.5, 5), (1.5, 6)],
    3: [(0.5, 3), (0.5, 5), (0, 6)],
    4: [(-3, 3), (-2.5, 5), (-2, 6)],
    5: [(-7, 3), (-6, 5), (-5, 6)],
}


def open_hand(X, J, mhw, m, sx):
    """MakeHuman's hand rests as a claw: fingers fanned out ±20° and bent up to 34°. Straightens and closes them
    (OPEN_HAND) before the bind, so a hand on the floor or a wall lies flat and the rig's `grip` does the curling."""
    head = lambda b: J[f'{b}.{m}'][0]
    tail = lambda b: J[f'{b}.{m}'][1]
    wrist = head('wrist')
    mcp = np.mean([head(f'finger{k}-1') for k in (2, 3, 4, 5)], axis=0)
    y = unit(wrist - mcp)
    lat = sx * (head('finger2-1') - head('finger5-1'))
    x = unit(lat - np.dot(lat, y) * y)
    z = np.cross(x, y)  # the palm's side
    thumb_side = sx * x
    for k, target in OPEN_HAND.items():
        names = [f'finger{k}-{i}' for i in (1, 2, 3)]
        old = [head(names[0]), head(names[1]), head(names[2]), tail(names[2])]
        new = [old[0]]
        turns = []
        for i, (side, bend) in enumerate(target):
            a, b = math.radians(side), math.radians(bend)
            want = unit(math.cos(b) * (math.cos(a) * -y + math.sin(a) * thumb_side) + math.sin(b) * z)
            v = old[i + 1] - old[i]
            have = unit(v)
            ax = np.cross(have, want)
            n = np.linalg.norm(ax)
            R = np.eye(3) if n < 1e-6 else axis_angle(ax / n, math.degrees(math.atan2(n, float(np.dot(have, want)))))
            turns.append(R)
            new.append(new[i] + R @ v)
        out = {}
        for i, name in enumerate(names):
            for vi, w in mhw[f'{name}.{m}']:
                p = X[vi]
                moved = new[i] + turns[i] @ (p - old[i])
                out.setdefault(vi, np.zeros(3))
                out[vi] += w * (moved - p)
        for vi, d in out.items():
            X[vi] += d
        for i, name in enumerate(names):
            J[f'{name}.{m}'] = (new[i], new[i + 1])


def half_twist(U, F):
    """The forearm frame with half its twist: the upper arm's frame bent onto the forearm axis, turned
    about that axis by half the angle to F."""
    yF = F[:, 1]
    yU = U[:, 1]
    # Minimal rotation taking U's y onto F's y.
    v = np.cross(yU, yF)
    c = float(np.dot(yU, yF))
    if np.linalg.norm(v) < 1e-9:
        Rb = np.eye(3)
    else:
        Kx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
        Rb = np.eye(3) + Kx + Kx @ Kx * (1 / (1 + c))
    NT = Rb @ U
    # Twist from NT's z to F's z about yF.
    z0, z1 = NT[:, 2], F[:, 2]
    tw = math.degrees(math.atan2(np.dot(np.cross(z0, z1), yF), np.dot(z0, z1)))
    return axis_angle(yF, tw / 2) @ NT


def shoulder_frames(T, U, sx):
    """The shoulder cap (a share of the arm's swing) and the shoulder end of the upper arm (all of its swing,
    half its twist), for a thorax frame T and an upper-arm frame U. The same as src/demo/human/index.ts."""
    ease = unit(np.array([sx * EASE[0], EASE[1], EASE[2]]))
    down = np.array([0.0, -1, 0])
    d = T.T @ -U[:, 1]
    axis = np.cross(ease, d)
    swing = math.degrees(math.atan2(np.linalg.norm(axis), float(np.dot(ease, d))))
    turned = lambda share: T @ axis_angle(axis, share * swing) if np.linalg.norm(axis) > 1e-6 else T
    N = turned(1) @ axis_angle(np.cross(down, ease), math.degrees(math.acos(float(np.dot(down, ease)))))
    y = U[:, 1]
    z0, z1 = N[:, 2], U[:, 2]
    tw = math.degrees(math.atan2(np.dot(np.cross(z0, z1), y), np.dot(z0, z1)))
    middle = sx * TWIST_MIDDLE
    tw = middle + (tw - middle + 180) % 360 - 180
    return turned(GIRDLE_SHARE), axis_angle(y, tw / 2) @ N


def materials(groups, pos, nrm, W, mh):
    """Per vertex: kind (0 body · 5 eye) and three continuous channels, interpolated across the
    triangles so every edge is a clean line: shorts (signed distance to the waistband / hem, cm),
    hair (signed distance to the hairline, cm), and face (+ brows · − lips). An eye's first channel
    is its iris coordinate (the cosine to the gaze)."""
    n = len(pos)
    kind = np.zeros(n)
    shorts = np.full(n, -6.0)
    hair = np.full(n, -6.0)
    face = np.zeros(n)
    seg = np.argmax(W, axis=1)
    trunk_legs = W[:, [SEG[k] for k in ('pelvis', 'lumbar', 'thighR', 'thighL')]].sum(axis=1)
    head_neck = W[:, [SEG[k] for k in ('head', 'jaw', 'neck')]].sum(axis=1)
    knee_y = (mh['kneeR'][1] + mh['kneeL'][1]) / 2
    waist = 11.0
    hem = knee_y * 0.5
    pivot = mh['pivot']
    for i in range(n):
        x, y, z = pos[i]
        if groups[i] != 'body':
            kind[i] = 5
            shorts[i] = float(np.dot(nrm[i], unit(np.array([0, -0.08, 1]))))
            continue
        if trunk_legs[i] > 0.5:
            shorts[i] = max(-6.0, min(6.0, y - hem, waist - y))
        if head_neck[i] > 0.5:
            hx, hy, hz = x - pivot[0], y - pivot[1], z - pivot[2]
            phi = math.degrees(math.atan2(abs(hx), hz))  # 0 = front, 180 = back
            hair[i] = max(-6.0, min(6.0, hy - hairline(phi), 2.0 * (7.6 - abs(hx))))
            ax = abs(hx)
            if hz > 7.0:
                # Brows: a soft arch above each eye; lips: an ellipse round the mouth.
                brow_c = 6.55 + 0.22 * (ax - 1.6) - 0.05 * (ax - 3.4) ** 2
                bd = 1.0 - (abs(hy - brow_c) / 0.42) ** 2 - ((ax - 3.3) / 2.1) ** 4
                ld = 1.0 - ((hy + 3.05) / 1.05) ** 2 - (hx / 2.5) ** 2
                if bd > 0:
                    face[i] = min(1.0, bd * 2.5)
                elif ld > 0 and hz > 9.0:
                    face[i] = -min(1.0, ld * 2.5)
    return kind, shorts, hair, face


def hairline(phi):
    """Height of a short haircut's edge above the top of the neck, by angle round the head (cm)."""
    pts = [(0, 11.7), (30, 11.3), (60, 10.0), (90, 9.2), (120, 7.0), (150, 4.4), (180, 3.8)]
    for (a0, h0), (a1, h1) in zip(pts, pts[1:]):
        if phi <= a1:
            t = (phi - a0) / (a1 - a0)
            return h0 + (h1 - h0) * t
    return pts[-1][1]


def write_ts(out, pos, nrm, idx4, w4, mats, tris, K, binds, children, report):
    n = len(pos)
    # Packing: int16 positions (0.01 cm), int8 normals, uint8 bone indices, uint8 weights, uint8 kind
    # and three int8 material channels — 18 bytes per vertex; uint16 triangle indices.
    P16 = np.round(pos * 100).astype(np.int16)
    N8 = np.clip(np.round(nrm * 127), -127, 127).astype(np.int8)
    I8 = idx4.astype(np.uint8)
    w = np.round(w4 * 255).astype(np.int32)
    w[:, 0] += 255 - w.sum(axis=1)  # exact sum
    W8 = w.astype(np.uint8)
    kind, shorts, hair, face = mats
    K8 = kind.astype(np.uint8)
    # Channels: eyes keep the cosine (−1…1); distances are stored as cm / 6.
    ch1 = np.where(kind > 4, shorts, shorts / 6)
    C8 = np.clip(np.round(np.column_stack([ch1, hair / 6, face]) * 127), -127, 127).astype(np.int8)
    T16 = tris.astype(np.uint16)
    blob = b''.join(a.tobytes() for a in (P16, N8, I8, W8, K8, C8, T16))
    segs = []
    for name in SEGMENTS:
        k = K[name]
        o = binds[name][1]
        entry = {'k': [round(float(v), 5) for v in k.flatten()], 'o': [round(float(v), 3) for v in o]}
        if name in children:
            par, off = children[name]
            entry['parent'] = SEGMENTS.index(par)
            entry['off'] = [round(float(v), 3) for v in off]
        segs.append(entry)
    b64 = base64.b64encode(blob).decode('ascii')
    lines = [b64[i:i + 120] for i in range(0, len(b64), 120)]
    with open(out, 'w') as f:
        f.write('/**\n * ⚙ Generated by tools/human/build_human.py — do not edit.\n')
        f.write(' * The demo body: MakeHuman base mesh (CC0 1.0, makehumancommunity/makehuman), shaped and\n')
        f.write(' * fitted to the demo rig. ' + ' · '.join(report[:1]) + '\n */\n')
        f.write(f'export const HUMAN_SEGMENTS = {json.dumps(SEGMENTS)} as const;\n')
        f.write(f'export const HUMAN_VERTICES = {n};\nexport const HUMAN_TRIANGLES = {len(tris)};\n')
        f.write('/** Per segment: K (3×3 row-major: bind space → the segment frame, with its stretch), the bind origin,\n')
        f.write(' *  and for derived segments the parent and the pivot offset in the parent frame. */\n')
        f.write(f'export const HUMAN_BINDS: readonly {{ k: number[]; o: number[]; parent?: number; off?: number[] }}[] = {json.dumps(segs)};\n')
        f.write('/** Vertices: int16 pos ×3 · int8 normal ×3 · uint8 bones ×4 · uint8 weights ×4 · uint8 kind · int8 channels ×3 (shorts|iris, hair, face);\n')
        f.write(' *  then uint16 triangles. */\n')
        f.write('export const HUMAN_DATA =\n')
        f.write(' +\n'.join(f"  '{l}'" for l in lines))
        f.write(';\n')


if __name__ == '__main__':
    main()
