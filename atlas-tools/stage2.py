import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); os.chdir("/home/user/work/data")
import json,pickle,hashlib,struct,collections,numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from builtin import load_builtin
G=pickle.load(open('geo.pkl','rb')); out=G['out']; ni,bparts,bskin=load_builtin()
def normals(V,T):
    fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,T[:,k],fn)
    n=np.linalg.norm(N,axis=1,keepdims=True); n[n==0]=1; return N/n
def merge(meshes,mirror=False):
    Vs,Ts,As,Ws=[],[],[],[]; o=0
    for m in meshes:
        V=m['V']*([-1,1,1] if mirror else 1); T=m['T'][:,::-1] if mirror else m['T']
        Vs.append(V); Ts.append(T+o); As.append(m['ac']); Ws.append(np.full(len(V),m['ten'])); o+=len(V)
    V=np.concatenate(Vs); T=np.concatenate(Ts)
    return dict(V=V,T=T,N=normals(V,T),ac=np.concatenate(As),ten=np.concatenate(Ws))
# ---- final render meshes
R=[]   # dicts: key, side, meta, V,T,N,ac,ten
for (kind,name,side),g in out.items():
    if kind=='skin' or not g['meshes']: continue
    sid=g['meta'].get('structureId')
    if sid and side=='right' and not bparts[sid]['mirror']:
        m=merge(g['meshes']); mm=merge(g['meshes'],True)
        o=len(m['V']); M={k:np.concatenate([m[k],mm[k]]) for k in ('V','N','ac','ten')}; M['T']=np.concatenate([m['T'],mm['T']+o])
        R.append(dict(key=f'z:{name}:mid',side='mid',meta=g['meta'],**M)); continue
    m=merge(g['meshes']); R.append(dict(key=f'z:{name}:{side}',side=side,meta=g['meta'],**m))
    if side=='right': R.append(dict(key=f'z:{name}:left',side='left',meta=g['meta'],**merge(g['meshes'],True)))
skinZ=merge(out[('skin','skin','right')]['meshes'])
print('render meshes',len(R),'tris',sum(len(r['T']) for r in R),'verts',sum(len(r['V']) for r in R))
byS=collections.defaultdict(dict)
for r in R:
    s=r['meta'].get('structureId')
    if s: byS[s][r['side']]=r
miss=[s for s in bparts if s not in byS]; print('structures without mesh:',miss)
# ---- warp built-in -> Z (landmarks = area-weighted centroids of each structure, right side + mirror)
def acent(V,T):
    a=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1); c=V[T].mean(1)
    return (c*a[:,None]).sum(0)/a.sum()
def zr(s): d=byS[s]; return d.get('right') or d.get('mid')
src,dst=[],[]; lmn=[]
for s,b in bparts.items():
    z=zr(s); bc=b['V'].mean(0)
    keep=(z['ten'][z['T']]==0).all(1); zc=acent(z['V'],z['T'][keep])
    zv=z['V'][np.unique(z['T'][keep])]; ze=zv.max(0)-zv.min(0); be=b['V'].max(0)-b['V'].min(0)
    if (ze>1.6*be+6).any() or (be>1.6*ze+6).any(): print('skip landmark',s,ze.round(1),be.round(1)); continue
    if z['side']=='mid' and b['mirror']: continue
    if z['side']=='mid': zc=zc*[0,1,1]+[0,0,0]; bc=bc*[0,1,1]
    src.append(bc); dst.append(zc); lmn.append(s)
    if b['mirror']: src.append(bc*[-1,1,1]); dst.append(zc*[-1,1,1]); lmn.append(s+'(L)')
# distal segments: map the built-in hand/foot boxes onto Z-Anatomy's hand/foot skin regions (corner landmarks)
import re
def zgroup(rx,ex=None):
    ms=[m for m in out[('skin','skin','right')]['meshes'] if re.search(rx,m['name'].lower()) and not (ex and re.search(ex,m['name'].lower()))]
    return np.concatenate([m['V'] for m in ms])
for seg,rx,ex in [('hand',r'hand|palm|nail plate|perionyx|radial foveola',r'foot'),('foot',r'foot|sole|heel|hallucial|metatarsal region',None)]:
    B=bskin[f'skin:{seg}:right']['V']; Z=zgroup(rx,ex); bl,bh=B.min(0),B.max(0); zl,zh=Z.min(0),Z.max(0)
    for cx in (0,1):
        for cy in (0,1):
            for cz in (0,1):
                f=np.array([cx,cy,cz]); bp=bl+(bh-bl)*f; zp=zl+(zh-zl)*f
                for sg in (1,-1): src.append(bp*[sg,1,1]); dst.append(zp*[sg,1,1]); lmn.append(f'{seg}-box{"" if sg==1 else "(L)"}')
src=np.array(src); dst=np.array(dst)
warp=RBFInterpolator(src,dst-src,kernel='thin_plate_spline',smoothing=20.0)
W=lambda P: np.asarray(P,float)+warp(np.atleast_2d(np.asarray(P,float)))
res=np.linalg.norm(W(src)-dst,axis=1); print('landmarks',len(src),'warp residual cm: median',np.median(res).round(2),'max',res.max().round(2))
# ---- ray casting
def ray_hits(o,d,V,T):
    a=V[T[:,0]]; e1=V[T[:,1]]-a; e2=V[T[:,2]]-a
    p=np.cross(d,e2); det=(e1*p).sum(1); ok=np.abs(det)>1e-12; inv=np.zeros_like(det); inv[ok]=1/det[ok]
    s=o-a; u=(s*p).sum(1)*inv; q=np.cross(s,e1); v=(q*d).sum(1)*inv; t=(e2*q).sum(1)*inv
    m=ok&(u>=0)&(v>=0)&(u+v<=1)&(t>1e-6)
    return t[m], np.nonzero(m)[0], u[m], v[m]
def bary_n(N,T,ti,u,v): n=N[T[ti,0]]*(1-u-v)+N[T[ti,1]]*u+N[T[ti,2]]*v; return n/np.linalg.norm(n)
# ---- markers
markers={}; dev=[]
for tid,mk in ni['markers'].items():
    s=mk['structureId']; z=zr(s); p=np.array(mk['p']); n=np.array(mk['n']); n/=np.linalg.norm(n)
    q=W(p)[0]; o=q+n*12
    t,ti,u,v=ray_hits(o,-n,z['V'],z['T'])
    if len(t):
        k=np.argmin(np.abs(t-12)); h=o-n*t[k]; hn=bary_n(z['N'],z['T'],ti[k],u[k],v[k])
    else:
        i=cKDTree(z['V']).query(q)[1]; h=z['V'][i]; hn=z['N'][i]
    if hn@n<0: hn=-hn
    nn=hn*0.6+n*0.4; nn/=np.linalg.norm(nn)
    markers[tid]=dict(structureId=s,p=[round(float(x),2) for x in h],n=[round(float(x),2) for x in nn],onMuscle=bool(mk.get('onMuscle',True)))
    dev.append(np.linalg.norm(h-q))
print('markers',len(markers),'snap distance cm median',np.median(dev).round(2),'max',np.max(dev).round(2))
# ---- zones
ballV=np.concatenate([d['V'] for d in bskin.values()]+[d['V'] for d in bparts.values()])
ballN=np.concatenate([d['N'] for d in bskin.values()]+[d['N'] for d in bparts.values()])
btree=cKDTree(ballV)
allV=np.concatenate([r['V'] for r in R]); offs=np.cumsum([0]+[len(r['V']) for r in R]); allT=np.concatenate([r['T']+offs[i] for i,r in enumerate(R)])
allN=np.concatenate([r['N'] for r in R]); ztree=cKDTree(allV)
zones={}; zd=[]
def place(p,N):
    d,i=btree.query(p); off=float((p-ballV[i])@ballN[i]); off=float(np.clip(off,-4,4))
    q=W(p)[0]; o=q+N*15; t,ti,u,v=ray_hits(o,-N,allV,allT)
    k=np.argmin(np.abs(t-15)) if len(t) else -1
    if k>=0 and abs(t[k]-15)<4: h=o-N*t[k]
    else: h=allV[ztree.query(q)[1]]
    zd.append((np.linalg.norm(h-q),cur)); return h+N*off
for zid,zn in ni['zones'].items():
    cur=zid
    N=np.array(zn['normal'],float); N/=np.linalg.norm(N); caps=[]
    for c in zn['capsules']:
        a=place(np.array(c['a'],float),N); b=place(np.array(c['b'],float),N) if c['b']!=c['a'] else a
        caps.append(dict(a=[round(float(x),2) for x in a],b=[round(float(x),2) for x in b],r=c['r']))
    ctr=np.mean([(np.array(c['a'])+np.array(c['b']))/2 for c in caps],0)
    zones[zid]=dict(capsules=caps,center=[round(float(x),2) for x in ctr],normal=[round(float(x),2) for x in N])
zz=sorted(zd,key=lambda x:-x[0]); print('zones',len(zones),'surface snap cm median',round(float(np.median([x[0] for x in zd])),2),'worst',[(round(float(a),1),b) for a,b in zz[:6]])
pickle.dump(dict(R=R,markers=markers,zones=zones),open('stage2.pkl','wb'))
if os.environ.get('DBG'):
    for i in np.argsort(-res)[:6]: print('res',lmn[i],res[i].round(1),src[i].round(1),dst[i].round(1))
    ks=list(markers); 
    for i in np.argsort(-np.array(dev))[:6]: print('mk',ks[i],round(dev[i],1),markers[ks[i]]['p'],ni['markers'][ks[i]]['p'])
