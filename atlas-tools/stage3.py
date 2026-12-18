# AO bake + write atlas.bin
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); os.chdir("/home/user/work/data")
import json,pickle,hashlib,struct,numpy as np
D=pickle.load(open('stage2.pkl','rb')); R=D['R']
# --- occupancy grid from surface samples of every rendered mesh
VX=0.6
allV=np.concatenate([r['V'] for r in R]); lo=allV.min(0)-12; dims=np.ceil((allV.max(0)+12-lo)/VX).astype(int)+1
occ=np.zeros(dims,bool)
rng=np.random.default_rng(1)
for r in R:
    V,T=r['V'],r['T']; a=V[T[:,0]];e1=V[T[:,1]]-a;e2=V[T[:,2]]-a
    area=np.linalg.norm(np.cross(e1,e2),axis=1)/2; n=np.maximum(1,np.ceil(area/(VX*VX*0.25))).astype(int)
    idx=np.repeat(np.arange(len(T)),n); u=rng.random(len(idx)); v=rng.random(len(idx)); f=u+v>1; u[f]=1-u[f]; v[f]=1-v[f]
    P=a[idx]+e1[idx]*u[:,None]+e2[idx]*v[:,None]; P=np.concatenate([P,V])
    g=np.floor((P-lo)/VX).astype(int); occ[g[:,0],g[:,1],g[:,2]]=True
print('grid',dims,'occupied',occ.sum())
# directions: cosine-weighted hemisphere, fixed set
K=32; i=np.arange(K)+0.5; phi=np.arccos(np.sqrt(1-i/K)); th=np.pi*(1+5**0.5)*i
LD=np.stack([np.sin(phi)*np.cos(th),np.sin(phi)*np.sin(th),np.cos(phi)],1)
steps=np.arange(1.5,6.01,0.5)
def ao(V,N):
    res=np.empty(len(V))
    for s in range(0,len(V),4000):
        v=V[s:s+4000]; n=N[s:s+4000]
        t=np.where(np.abs(n[:,0:1])<0.9,np.array([[1,0,0]]),np.array([[0,1,0]])); b1=np.cross(n,t); b1/=np.linalg.norm(b1,axis=1,keepdims=True); b2=np.cross(n,b1)
        dirs=LD[None,:,0:1]*b1[:,None]+LD[None,:,1:2]*b2[:,None]+LD[None,:,2:3]*n[:,None]   # (m,K,3)
        hit=np.zeros(dirs.shape[:2],bool)
        for d in steps:
            P=v[:,None]+dirs*d; g=np.floor((P-lo)/VX).astype(int); g=np.clip(g,0,dims-1)
            hit|=occ[g[...,0],g[...,1],g[...,2]]
        res[s:s+4000]=1-hit.mean(1)
    return res
for r in R:
    bad=~np.isfinite(r['N']).all(1)|(np.linalg.norm(r['N'],axis=1)<0.5); r['N'][bad]=[0,1,0]
    a=ao(r['V'],r['N']); r['ao']=np.clip(0.12+a*1.1,0,1)
allao=np.concatenate([r['ao'] for r in R]); print('AO mean',allao.mean().round(3),'p10',np.percentile(allao,10).round(3))
# --- pack
blobs=[]; meshes=[]; off=0
def push(arr):
    global off
    b=arr.tobytes(); pad=(-len(b))%4; o=off; blobs.append(b+b'\0'*pad); off+=len(b)+pad; return o
for r in R:
    V=r['V'];N=r['N'];T=r['T']
    pos=np.round(V*100).astype(np.int16); nrm=np.round(np.clip(N,-1,1)*127).astype(np.int8)
    uvx=np.round(np.clip(r['ac'],-327,327)*100).astype(np.int16)
    uvy=(r['ten'].astype(np.uint16)*256+np.round(r['ao']*255).astype(np.uint16)).astype(np.uint16)
    big=len(V)>65535; idx=T.astype(np.uint32 if big else np.uint16).ravel()
    m=dict(key=r['key'],side=r['side'],vc=int(len(V)),ic=int(idx.size),idx32=bool(big))
    meta=r['meta']
    if meta.get('structureId'): m.update(structureId=meta['structureId'],structureKind=meta['structureKind'],layer=meta['layer'])
    else:
        m['look']=meta['look']
        if meta.get('layer'): m['layer']=meta['layer']
    m['off']=dict(pos=push(pos),nrm=push(nrm),uvx=push(uvx),uvy=push(uvy),idx=push(idx))
    meshes.append(m)
data=b''.join(blobs)
CREDIT="3D anatomy: Z-Anatomy (CC BY-SA 4.0), based on BodyParts3D \u00a9 DBCLS (CC BY-SA 2.1 JP)"
hdr=dict(format=1,meshes=meshes,markers=D['markers'],zones=D['zones'],credit=CREDIT,sourceHash=hashlib.sha256(data).hexdigest()[:8])
js=json.dumps(hdr,separators=(',',':'),ensure_ascii=True).encode()
head=b'ATL1'+struct.pack('<I',len(js))+js; head+=b'\0'*((-len(head))%4)
open('/home/user/work/out/atlas.bin','wb').write(head+data)
print('meshes',len(meshes),'bytes',len(head)+len(data),'header',len(js))
