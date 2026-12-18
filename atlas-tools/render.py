import json,struct,sys,numpy as np
from PIL import Image, ImageDraw
buf=open('/home/user/work/out/atlas.bin','rb').read(); L=struct.unpack('<I',buf[4:8])[0]; H=json.loads(buf[8:8+L]); base=(8+L+3)&~3
def arr(o,dt,n): return np.frombuffer(buf,dt,n,base+o)
M=[]
for m in H['meshes']:
    V=arr(m['off']['pos'],np.int16,m['vc']*3).reshape(-1,3)/100; N=arr(m['off']['nrm'],np.int8,m['vc']*3).reshape(-1,3)/127
    T=arr(m['off']['idx'],np.uint32 if m['idx32'] else np.uint16,m['ic']).reshape(-1,3).astype(np.int64)
    uvy=arr(m['off']['uvy'],np.uint16,m['vc']); ao=(uvy%256)/255; ten=(uvy//256)/255; ac=arr(m['off']['uvx'],np.int16,m['vc'])/100
    M.append(dict(m=m,V=V,N=N,T=T,ao=ao,ten=ten,ac=ac))
COL={'superficial':(169,67,58),'intermediate':(151,57,47),'deep':(130,48,40),'bone':(216,204,178),'joint':(228,220,203)}
def look(m):
    if m.get('structureKind')=='joint': return 'joint'
    if m.get('look')=='bone': return 'bone'
    return m.get('layer','superficial')
LV={'superficial':0,'intermediate':1,'deep':2}
def render(view,xray=0,W=420,Hh=900,zones=(),fn='x.png',hl=()):
    # view: 'front' camera at +z, 'back' at -z, 'side' at -x (right side)
    img=np.zeros((Hh,W,3)); zb=np.full((Hh,W),1e9); sc=Hh/190.0
    def proj(P):
        if view=='front': x,y,d=P[:,0],P[:,1],-P[:,2]
        elif view=='back': x,y,d=-P[:,0],P[:,1],P[:,2]
        else: x,y,d=-P[:,2],P[:,1],P[:,0]
        return W/2+x*sc, Hh-5-y*sc, d
    caps=[c for z in zones for c in H['zones'][z]['capsules']]
    rng=np.random.default_rng(0)
    for g in M:
        m=g['m']; lk=look(m)
        if lk in LV and LV[lk]<xray and m.get('structureId') not in hl: continue
        V,T=g['V'],g['T']; a=V[T[:,0]];e1=V[T[:,1]]-a;e2=V[T[:,2]]-a; area=np.linalg.norm(np.cross(e1,e2),axis=1)/2
        n=np.maximum(1,np.ceil(area*sc*sc*3)).astype(int); idx=np.repeat(np.arange(len(T)),n)
        u=rng.random(len(idx));v=rng.random(len(idx));f=u+v>1;u[f]=1-u[f];v[f]=1-v[f]
        P=a[idx]+e1[idx]*u[:,None]+e2[idx]*v[:,None]
        tri=T[idx]; w=np.stack([1-u-v,u,v],1)
        Nn=(g['N'][tri]*w[...,None]).sum(1); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9
        ao=(g['ao'][tri]*w).sum(1); ten=(g['ten'][tri]*w).sum(1); ac=(g['ac'][tri]*w).sum(1)
        x,y,d=proj(P); _,_,_=0,0,0
        vd={'front':np.array([0,0,1.]),'back':np.array([0,0,-1.]),'side':np.array([-1.,0,0])}[view]
        ndv=np.abs(Nn@vd); key=np.array([0.35,0.55,0.75]); key/=np.linalg.norm(key)
        if view=='back': key=key*[-1,1,-1]
        if view=='side': key=np.array([-0.75,0.55,0.35])/np.linalg.norm([0.75,0.55,0.35])
        Ns=np.where((Nn@vd)[:,None]<0,-Nn,Nn)
        dk=np.clip((Ns@key+0.4)/1.4,0,1); aof=0.3+0.7*ao
        base=np.array(COL[lk],float)/255
        alb=base[None]*(1-ten[:,None])+np.array([232,225,214])/255*ten[:,None]
        if lk in LV: alb=alb*(0.85+0.2*(0.5+0.5*np.sin(ac*8.5)))[:,None]
        if m.get('structureId') in hl: alb=alb*0.6+np.array([0.2,0.5,1.0])*0.5
        c=alb*((0.25)*aof[:,None]+(0.85*dk[:,None])*(0.45+0.55*aof[:,None]))+0.25*(1-ndv)[:,None]**2*np.array([0.95,0.66,0.6])
        if caps:
            heat=np.zeros(len(P))
            for cp in caps:
                A=np.array(cp['a']);B=np.array(cp['b']);AB=B-A;t=np.clip(((P-A)@AB)/max(AB@AB,1e-9),0,1); dd=np.linalg.norm(P-(A+t[:,None]*AB),axis=1)
                heat=np.maximum(heat,np.clip(1-(dd-cp['r'])/1.5,0,1))
            c=c*(1-0.6*heat[:,None])+np.array([1,0.75,0.2])*heat[:,None]*0.9
        xi=np.round(x).astype(int); yi=np.round(y).astype(int); ok=(xi>=0)&(xi<W)&(yi>=0)&(yi<Hh)
        xi,yi,d,c=xi[ok],yi[ok],d[ok],c[ok]
        o=np.argsort(-d); xi,yi,d,c=xi[o],yi[o],d[o],c[o]   # nearest written last
        lin=yi*W+xi; cur=zb.ravel()[lin]; sel=d<cur
        zbf=zb.ravel(); imf=img.reshape(-1,3)
        zbf[lin[sel]]=d[sel]; imf[lin[sel]]=c[sel]
    im=Image.fromarray((np.clip(img,0,1)**(1/1.4)*255).astype(np.uint8)); dr=ImageDraw.Draw(im)
    for tid,mk in H['markers'].items():
        if hl and mk['structureId'] not in hl: continue
        p=np.array([mk['p']]); x,y,d=proj(p); xi,yi=int(x[0]),int(y[0])
        if 0<=xi<W and 0<=yi<Hh:
            vis=d[0]<=zb[yi,xi]+0.8
            dr.ellipse([xi-3,yi-3,xi+3,yi+3],fill=(40,230,255) if vis else None,outline=(40,230,255))
    im.save(fn); return im
if __name__=='__main__':
    ims=[render('front',fn='/tmp/f.png'),render('back',fn='/tmp/b.png'),render('side',fn='/tmp/s.png'),render('front',xray=1,fn='/tmp/fx.png'),render('back',xray=2,fn='/tmp/bx.png')]
    W=sum(i.width for i in ims); out=Image.new('RGB',(W,ims[0].height)); x=0
    for i in ims: out.paste(i,(x,0)); x+=i.width
    out.save('/home/user/work/check/views.png'); print('ok')
