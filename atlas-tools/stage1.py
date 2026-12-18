# Build the right-side + midline render meshes from Z-Anatomy, in the app's frame. Writes geo.pkl
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); os.chdir("/home/user/work/data")
import json,re,pickle,collections,numpy as np, fast_simplification as fs
from common import *; from classify import *; from builtin import load_builtin
maps=json.load(open('maps.json')); ni,bparts,bskin=load_builtin()
mus=[m for m in load('MuscularSystem100') if len(m['V'])]
sk=[m for m in load('SkeletalSystem100') if len(m['V'])]
rg=[m for m in load('Regionsofhumanbody100') if len(m['V'])]
# frame: midline x from vertebrae/sternum/sacrum; scale to the built-in body's height (skin regions)
mid=[m for m in sk if re.match(r'(vertebra|sacrum|body of sternum|manubrium)',clean(m['name'])) and '.' not in m['name']]
x0=float(np.concatenate([m['V'] for m in mid])[:,0].mean())
skinV=np.concatenate([m['V'] for m in rg if skin_keep(m['name'])])
zmin,zmax=float(skinV[:,1].min()),float(skinV[:,1].max())
ball=np.concatenate([d['V'] for d in bskin.values()]); bmin,bmax=float(ball[:,1].min()),float(ball[:,1].max())
S=(bmax-bmin)/(zmax-zmin)
print('x0',x0,'Z y',zmin,zmax,'B y',bmin,bmax,'scale',S)
def tf(V): V=V.astype(np.float64).copy(); V[:,0]-=x0; V[:,1]-=zmin; V*=S; V[:,1]+=bmin; return V
def weld(V,T):
    k=np.round(V*1000).astype(np.int64); u,inv=np.unique(k,axis=0,return_inverse=True)
    W=np.zeros((len(u),3)); np.add.at(W,inv.ravel(),V); W/=np.bincount(inv.ravel())[:,None]
    T2=inv.ravel()[T]; good=(T2[:,0]!=T2[:,1])&(T2[:,1]!=T2[:,2])&(T2[:,0]!=T2[:,2])
    return W,T2[good]
def decimate(V,T,target):
    if len(T)<=target: return V,T
    v,t=fs.simplify(V,T.astype(np.int32),target_count=int(target),agg=5)
    used=np.unique(t); remap=-np.ones(len(v),np.int64); remap[used]=np.arange(len(used))
    return v[used],remap[t]
def side_from(name,V):
    s=side_of(name)
    if s: return s
    cx=V[:,0].mean()
    return 'mid' if abs(cx)<1.5 else ('right' if cx<0 else 'left')
def across(V):
    c=V.mean(0); X=V-c
    w,E=np.linalg.eigh(np.cov(X.T)); E=E[:,::-1]; w=w[::-1]
    a=X@E[:,0]; b=X@E[:,1]; d=X@E[:,2]
    if w[2]/max(w[1],1e-9)<0.25:   # sheet-like: plain coordinate across the long axis
        return b
    r=np.sqrt(b*b+d*d).mean()
    return np.arctan2(d,b)*r
# ---- collect sources: (group key) -> list of (name, V, T, tendon)
SRC=collections.OrderedDict()
def add(key,meta,name,V,T,tendon=0):
    if key not in SRC: SRC[key]=dict(meta=meta,src=[])
    SRC[key]['src'].append((name,V,T,tendon))
for m in mus:
    V=tf(m['V']); c=V.mean(0); kind,sid=muscle_class(m['name'],m['V'].mean(0),maps)
    side=side_from(m['name'],V)
    if kind in ('drop','multi'):
        if kind=='multi': print('MULTI',m['name'],sid)
        continue
    if kind=='part':
        lay=bparts[sid]['layer']
        add(('part',sid,side),dict(structureId=sid,structureKind='muscle',layer=lay),m['name'],V,m['T'],255 if clean(m['name'])=='iliotibial tract' else 0)
    elif kind=='tendon':
        add(('decor','tendon',side),dict(look='muscle',layer='superficial'),m['name'],V,m['T'],255)
    else:
        lay=decor_layer(m['name'])
        add(('decor','muscle-'+lay,side),dict(look='muscle',layer=lay),m['name'],V,m['T'],0)
JOINT={'jnt_thoracic_spine':re.compile(r'^vertebra t\d+$'),'jnt_lumbar_spine':re.compile(r'^vertebra l\d$'),
       'jnt_ankle':re.compile(r'^talus$'),'jnt_wrist':re.compile(r'^(scaphoid|lunate|triquetrum) bone$')}
def region(c,name):
    b=clean(name); ax=abs(c[0]); y=c[1]
    if 'hand' in b or re.search(r'metacarpal|carpal|scaphoid|lunate|triquetrum|pisiform|trapezi|capitate|hamate',b): return 'hand'
    if 'foot' in b or re.search(r'metatarsal|calcaneus|cuboid|navicular|cuneiform|talus|sesamoid',b): return 'foot'
    if re.search(r'humerus|radius|ulna',b): return 'arm'
    if re.search(r'femur|patella|tibia|fibula',b): return 'leg'
    if y>150: return 'skull'
    if re.search(r'rib|costal|stern|xiphoid|clavicle|scapula',b): return 'thorax'
    return 'spine_pelvis'
femurR=hipR=None
for m in sk:
    if not bone_keep(m['name']): continue
    V=tf(m['V']); side=side_from(m['name'],V); b=clean(m['name'])
    hit=[sid for sid,rx in JOINT.items() if rx.match(b)]
    if hit:
        sid=hit[0]; add(('part',sid,'mid' if 'spine' in sid else side),dict(structureId=sid,structureKind='joint',layer=bparts[sid]['layer']),m['name'],V,m['T']); continue
    if b=='femur' and side=='right': femurR=(m['name'],V,m['T']); continue
    if b=='hip bone' and side=='right': hipR=(m['name'],V,m['T']); continue
    if b in('femur','hip bone') and side=='left': continue   # mirrored from the right
    add(('decor','bone-'+region(V.mean(0),m['name']),side),dict(look='bone'),m['name'],V,m['T'])
ut=[s for s in SRC[('part','mus_upper_trapezius','right')]['src']]; lt=SRC[('part','mus_lower_trapezius','right')]['src']
assert np.concatenate([x[1] for x in ut])[:,1].mean() > np.concatenate([x[1] for x in lt])[:,1].mean()+8, 'trapezius order'
# hip joint: femoral head+neck and the acetabular rim, cut from the right femur and hip bone
fn,FV,FT=femurR; top=FV[:,1].max(); sel=FV[FV[:,1]>top-5]; head=sel[sel[:,0]>np.median(sel[:,0])].mean(0)
print('femoral head centre',head.round(1))
def split(name,V,T,R):
    inside=(np.linalg.norm(V-head,axis=1)<R)[T].all(1)
    return (name+' (joint)',V,T[inside]),(name,V,T[~inside])
fj,fr=split(fn,FV,FT,6.0); hn,HV,HT=hipR; hj,hr=split(hn,HV,HT,4.2)
for s in (fj,hj): add(('part','jnt_hip','right'),dict(structureId='jnt_hip',structureKind='joint',layer=bparts['jnt_hip']['layer']),*s)
add(('decor','bone-leg','right'),dict(look='bone'),*fr); add(('decor','bone-spine_pelvis','right'),dict(look='bone'),*hr)
# skin, for zone placement only (not rendered)
for m in rg:
    if skin_keep(m['name']):
        V=tf(m['V']); add(('skin','skin',side_from(m['name'],V)),dict(look='skin'),m['name'],V,m['T'])
# ---- choose right/mid sources (mirror left-only groups), decimate
BUDGET={'part':0.10,'decor':0.075,'skin':0.25}; MINT={'part':300,'decor':40,'skin':60}
out=collections.OrderedDict(); tot=collections.Counter()
for key,g in SRC.items():
    kind,name,side=key
    if side=='left':
        rk=(kind,name,'right')
        if rk in SRC: continue
        print('mirror-only group',key)
        src=[(n,V*[-1,1,1],T[:,::-1],t) for n,V,T,t in g['src']]; side='right'
    else: src=g['src']
    # within a right group, drop left-only names only when a right copy of the same name exists (mixed suffix groups)
    meshes=[]
    for n,V,T,ten in src:
        W,T2=weld(V,T)
        if not len(T2): continue
        tgt=max(MINT[kind],int(len(T2)*BUDGET[kind])) if kind!='skin' else max(MINT[kind],int(len(T2)*BUDGET[kind]))
        W,T2=decimate(W,T2,tgt)
        meshes.append(dict(name=n,V=W,T=T2,ac=across(W),ten=ten))
        tot[kind]+=len(T2)
    out[(kind,name,side)]=dict(meta=g['meta'],meshes=meshes)
print('triangles right+mid',dict(tot))
pickle.dump(dict(out=out,x0=x0,S=S,zmin=zmin,bmin=bmin,head=head),open('geo.pkl','wb'))
