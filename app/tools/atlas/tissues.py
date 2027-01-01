"""
Tendons and ligaments for the bundled 3D body: python3 tools/atlas/tissues.py <folder with the Z-Anatomy FBX files>

The bundled atlas came without them. Z-Anatomy's own models (github.com/LluisV/Z-Anatomy, Resources/Models/FBX,
CC BY-SA 4.0) paint each muscle's tendon with a material of its own and have every ligament as an object. This marks the
tendons on the meshes of assets/anatomy/atlas.bin and adds the ligaments, one mesh per region and side. Safe to run
again: what it added before is replaced. Needs numpy and scipy.
"""
import json, os, re, struct, sys
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fbx import load

ATLAS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/anatomy/atlas.bin')
LIGAMENTS = {
    'shoulder': ['Acromioclavicular ligament', 'Coraco-acromial ligament', 'Conoid ligament', 'Trapezoid ligament', 'Coracohumeral ligament', 'Superior glenohumeral ligament', 'Middle glenohumeral ligament', 'Inferior glenohumeral ligament', 'Transverse humeral ligament', 'Superior transverse scapular ligament', 'Costoclavicular ligament', 'Anterior sternoclavicular ligament', 'Interclavicular ligament'],
    'elbow': ['Annular ligament of radius', 'Radial collateral ligament', 'Ulnar collateral ligament'],
    'wrist': ['Flexor retinaculum of wrist', 'Extensor retinaculum of wrist', 'Radial collateral ligament of wrist joint', 'Ulnar collateral ligament of wrist joint', 'Dorsal radiocarpal ligament', 'Dorsal intercarpal ligaments', 'Radiate carpal ligament', 'Radioscaphocapitate ligament', 'Radiocapitate ligament', 'Ulnocapitate ligament', 'Ulnolunate ligament', 'Ulnotriquetral ligament', 'Deep transverse metacarpal ligament', 'Collateral metacarpophalangeal ligaments', 'Collateral interphalangeal ligaments of hand'],
    'hip': ['Descending part of iliofemoral ligament', 'Transverse part of iliofemoral ligament', 'Pubofemoral ligament', 'Ischiofemoral ligament', 'Sacrotuberous ligament', 'Sacrospinous ligament', 'Anterior sacro-iliac ligament', 'Posterior sacro-iliac ligament', 'Iliolumbar ligament'],
    'knee': ['Anterior cruciate ligament', 'Posterior cruciate ligament', 'Fibular collateral ligament', 'Superficial part of tibial collateral ligament', 'Deep part of tibial collateral ligament', 'Oblique popliteal ligament', 'Lateral patellar retinaculum', 'Medial patellar retinaculum'],
    'ankle': ['Anterior talofibular ligament', 'Calcaneofibular ligament', 'Posterior talofibular ligament', 'Tibionavicular ligament', 'Tibiocalcaneal ligament', 'Posterior tibiotalar ligament', 'Anterior tibiofibular ligament', 'Posterior tibiofibular ligament', 'Plantar calcaneonavicular ligament', 'Long plantar ligament', 'Superior extensor retinaculum of ankle', 'Inferior extensor retinaculum of ankle', 'Flexor retinaculum of ankle', 'Superior fibular retinaculum', 'Inferior fibular retinaculum'],
    'spine': ['Anterior longitudinal ligament', 'Supraspinous ligament', 'Nuchal ligament'],
}
MIDLINE = {'spine'}
align4 = lambda n: (n + 3) & ~3

def read_atlas(path):
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 4)[0]
    h = json.loads(b[8:8 + n]); d = align4(8 + n); M = []
    for e in h['meshes']:
        g = lambda k, t, c: np.frombuffer(b, t, c, d + e['off'][k]).copy()
        M.append((e, dict(pos=g('pos', '<i2', e['vc'] * 3), nrm=g('nrm', 'i1', e['vc'] * 3), uvx=g('uvx', '<i2', e['vc']), uvy=g('uvy', '<u2', e['vc']), idx=g('idx', '<u4' if e['idx32'] else '<u2', e['ic']))))
    return h, M

def write_atlas(path, h, M):
    at = 0; blocks = []
    for e, a in M:
        for k in ('pos', 'nrm', 'uvx', 'uvy', 'idx'):
            e['off'][k] = at; raw = a[k].tobytes(); raw += b'\0' * (align4(len(raw)) - len(raw)); blocks.append(raw); at += len(raw)
    h['meshes'] = [e for e, _ in M]; j = json.dumps(h, separators=(',', ':'), ensure_ascii=True).encode()
    head = b'ATL1' + struct.pack('<I', len(j)) + j; open(path, 'wb').write(head + b'\0' * (align4(len(head)) - len(head)) + b''.join(blocks))

def decimate(v, t, cell):
    k = np.round(v / cell).astype(int); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1
    w = np.zeros((n, 3)); np.add.at(w, inv, v); w /= np.bincount(inv)[:, None]; t = inv[t]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; return w, np.unique(t, axis=0) if len(t) else t

def normals(v, t):
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, t[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

def split_context(M):
    """What belongs to no structure (loose tendons, fascia, small muscles, some bones) comes as one mesh per tissue and
    side: the hand's and the leg's pieces go with their limb."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    out = []
    for e, a in M:
        if e.get('structureId') or re.search(r'-(hand|leg|arm|foot|skull|thorax):|ligament', e['key']): out.append((e, a)); continue
        q, t = a['pos'].reshape(-1, 3), a['idx'].reshape(-1, 3).astype(int)
        _, w = np.unique(q, axis=0, return_inverse=True); w = w.ravel(); wt = w[t]
        _, lab = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[wt[:, 0], wt[:, 1]], np.r_[wt[:, 1], wt[:, 2]])), shape=(w.max() + 1,) * 2), directed=False)
        piece = lab[wt[:, 0]]; c = (q / 100)[t].mean(1); n = np.bincount(piece); c = np.stack([np.bincount(piece, c[:, i]) / np.maximum(n, 1) for i in range(3)], 1)[piece]
        hand = (np.abs(c[:, 0]) > 19) & (c[:, 1] < 120); leg = ~hand & (c[:, 1] < 84)
        name, side = e['key'][2:].split(':')
        for end, pick in (('-hand', hand), ('-leg', leg), ('', ~hand & ~leg)):
            if not pick.any(): continue
            used, idx = np.unique(t[pick], return_inverse=True)
            f = dict(e, key=f'z:{name}{end}:{side}', vc=len(used), ic=int(pick.sum()) * 3, off={})
            out.append((f, dict(pos=q[used].ravel(), nrm=a['nrm'].reshape(-1, 3)[used].ravel(), uvx=a['uvx'][used], uvy=a['uvy'][used], idx=idx.astype('<u2').ravel())))
    return out

def main(folder):
    h, M = read_atlas(ATLAS); M = [(e, a) for e, a in M if not e['key'].startswith('z:ligament-')]
    M = split_context(M)
    muscles = [o for o in load(os.path.join(folder, 'MuscularSystem100.fbx')) if len(o['t'])]; joints = load(os.path.join(folder, 'Joints100.fbx'))
    pos = {e['key']: a['pos'].reshape(-1, 3) / 100 for e, a in M}
    # ── Same body, another scale: fitted on muscles that are one object in both ──
    S, D = [], []
    for key, name in {'supraspinatus': 'Supraspinatus', 'sartorius': 'Sartorius', 'teres_major': 'Teres major', 'soleus': 'Soleus', 'brachioradialis': 'Brachioradialis', 'popliteus': 'Popliteus', 'rectus_femoris': 'Rectus femoris', 'palmaris_longus': 'Palmaris longus'}.items():
        v = next(o['v'] for o in muscles if re.fullmatch(name + r' muscle\.r', o['name'])); w = pos[f'z:mus_{key}:right']
        S += [v.min(0), v.max(0)]; D += [w.min(0), w.max(0)]
    S, D = np.array(S), np.array(D); sc, off = 1.0, np.zeros(3)
    keep = np.ones(S.shape, bool)
    for _ in range(6):
        ms = np.array([S[keep[:, a], a].mean() for a in range(3)]); md = np.array([D[keep[:, a], a].mean() for a in range(3)])
        sc = float(((S - ms) * (D - md) * keep).sum() / (((S - ms) ** 2) * keep).sum()); off = md - sc * ms; r = np.abs(S * sc + off - D); keep = r < max(0.15, np.quantile(r, 0.8))
    to = lambda v: v * sc + off
    # ── Tendons ──
    pv, pt = [], []
    for o in muscles:
        if re.search(r'sheath|bursa|fascia|retinac', o['name'], re.I) or not o['mats']: continue
        ten = np.array([m.startswith('Tendon') for m in o['mats']] + [False])[np.minimum(o['tm'], len(o['mats']))].astype(float)
        v = to(o['v']); pv.append(v[o['t']].mean(1)); pt.append(ten)
    tree, ten = cKDTree(np.vstack(pv)), np.concatenate(pt); far = []
    for e, a in M:
        if e.get('structureKind') != 'muscle': continue
        d, i = tree.query(pos[e['key']] * [1 if e['side'] != 'left' else -1, 1, 1] if e['side'] == 'left' else pos[e['key']], k=8); w = 1 / (d + 0.05) ** 2
        share = (ten[i] * w).sum(1) / w.sum(1); far.append(np.median(d[:, 0]))
        a['uvy'] = (np.round(share * 255).astype(int) * 256 + (a['uvy'].astype(int) % 256)).astype('<u2')
        if e['side'] == 'right': print(f"  {e['structureId']:36s} tendon {share.mean():.2f}")
    print(f'fit: scale {sc:.4f}, offset {off.round(2)}, error {np.median(r):.3f} cm; atlas to source {np.median(far):.3f} cm')
    # ── Ligaments ──
    named = {}
    for o in joints + muscles: named.setdefault(re.sub(r'\.r$', '', o['name']), o)
    for region, names in LIGAMENTS.items():
        vs, ts, n = [], [], 0
        for name in names:
            o = named[name]; v, t = to(o['v']), o['t']
            if region == 'spine': v, t = decimate(v, t, 0.3)
            if not len(t): raise SystemExit(f'nothing left of {name}')
            v = v + normals(v, t) * 0.06
            vs.append(v); ts.append(t + n); n += len(v)
        v, t = np.vstack(vs), np.vstack(ts); nr = normals(v, t)
        # Thin sheets: both faces.
        v2, n2, t2 = np.vstack([v, v - nr * 0.05]), np.vstack([nr, -nr]), np.vstack([t, t[:, ::-1] + len(v)])
        for side in (['mid'] if region in MIDLINE else ['right', 'left']):
            m = np.array([-1, 1, 1]) if side == 'left' else np.ones(3); tt = t2[:, ::-1] if side == 'left' else t2
            M.append((dict(key=f'z:ligament-{region}:{side}', side=side, layer='deep', look='ligament', vc=len(v2), ic=tt.size, idx32=False, off={}), dict(pos=np.round(v2 * m * 100).astype('<i2'), nrm=np.round(n2 * m * 127).astype('i1'), uvx=np.zeros(len(v2), '<i2'), uvy=np.full(len(v2), 235, '<u2'), idx=tt.astype('<u2').ravel())))
        print(f'  ligaments of the {region}: {len(names)}, {len(v2)} vertices, {v.min(0).round(1)} to {v.max(0).round(1)}')
    h.pop('views', None)  # made for the old meshes: npm run build:views
    write_atlas(ATLAS, h, M)
    ts = os.path.join(os.path.dirname(ATLAS), '../../src/anatomy3d/generated/atlas.ts'); s = open(ts, encoding='utf8').read()
    s = re.sub(r'bytes: \d+', f'bytes: {os.path.getsize(ATLAS)}', s); s = re.sub(r'triangles: \d+', f"triangles: {sum(e['ic'] for e, _ in M) // 3}", s); open(ts, 'w', encoding='utf8').write(s)
    print(f'{os.path.getsize(ATLAS) / 1e6:.2f} MB')

main(sys.argv[1])
