"""Minimal binary FBX reader: nodes, models with world matrices, geometry, per-polygon materials."""
import struct, zlib, math
import numpy as np
def read(path):
    d=open(path,'rb').read(); ver=struct.unpack_from('<I',d,23)[0]; big=ver>=7500
    hs=25 if big else 13
    def node(o):
        e,n,pl=struct.unpack_from('<QQQ' if big else '<III',d,o); nl=d[o+hs-1]; 
        if e==0: return None,o+hs
        name=d[o+hs:o+hs+nl].decode(); p=o+hs+nl; props=[]
        for _ in range(n):
            t=chr(d[p]); p+=1
            if t in 'YCIFDL':
                f={'Y':'<h','C':'<b','I':'<i','F':'<f','D':'<d','L':'<q'}[t]; props.append(struct.unpack_from(f,d,p)[0]); p+=struct.calcsize(f)
            elif t in 'fdlib':
                c,enc,cl=struct.unpack_from('<III',d,p); p+=12; raw=d[p:p+cl]; p+=cl
                if enc: raw=zlib.decompress(raw)
                props.append(np.frombuffer(raw,{'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'i1'}[t],c))
            else:
                l=struct.unpack_from('<I',d,p)[0]; p+=4; props.append(d[p:p+l]); p+=l
        kids=[]
        while p<e:
            k,p=node(p)
            if k is None: break
            kids.append(k)
        return (name,props,kids),e
    o=27; top=[]
    while True:
        k,o=node(o)
        if k is None: break
        top.append(k)
    return top
def kid(n,name): return next((k for k in n[2] if k[0]==name),None)
def nm(b): return b.split(b'\0')[0].decode('utf8','replace')
def rot(r):
    x,y,z=[math.radians(a) for a in r]
    X=np.array([[1,0,0],[0,math.cos(x),-math.sin(x)],[0,math.sin(x),math.cos(x)]]);Y=np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]]);Z=np.array([[math.cos(z),-math.sin(z),0],[math.sin(z),math.cos(z),0],[0,0,1]])
    return Z@Y@X
def load(path):
    top=read(path); objs=next(k for k in top if k[0]=='Objects'); con=next(k for k in top if k[0]=='Connections')
    models,geos,mats={}, {}, {}
    for k in objs[2]:
        if k[0]=='Model':
            P={q[1][0].decode():q[1][4:] for q in (kid(k,'Properties70') or (0,0,[]))[2]}
            T=P.get('Lcl Translation',[0,0,0]);R=P.get('Lcl Rotation',[0,0,0]);S=P.get('Lcl Scaling',[1,1,1]);pr=P.get('PreRotation',[0,0,0])
            M=np.eye(4);M[:3,:3]=rot(pr)@rot(R)@np.diag(S);M[:3,3]=T
            G=np.eye(4);G[:3,:3]=rot(P.get('GeometricRotation',[0,0,0]))@np.diag(P.get('GeometricScaling',[1,1,1]));G[:3,3]=P.get('GeometricTranslation',[0,0,0])
            models[k[1][0]]=dict(name=nm(k[1][1]),M=M,G=G,mats=[],geo=None,parent=0)
        elif k[0]=='Geometry' and kid(k,'Vertices'): geos[k[1][0]]=k
        elif k[0]=='Material': mats[k[1][0]]=nm(k[1][1])
    for c in con[2]:
        if c[1][0]!=b'OO': continue
        a,b=c[1][1],c[1][2]
        if b in models:
            if a in models: models[a]['parent']=b
            elif a in geos: models[b]['geo']=a
            elif a in mats: models[b]['mats'].append(mats[a])
    def world(i):
        m=models[i]; return world(m['parent'])@m['M'] if m['parent'] in models else m['M']
    out=[]
    for i,m in models.items():
        if not m['geo']: continue
        g=geos[m['geo']]; v=np.array(kid(g,'Vertices')[1][0]).reshape(-1,3); W=world(i)@m['G']
        v=v@W[:3,:3].T+W[:3,3]
        pi=kid(g,'PolygonVertexIndex')[1][0]; tris=[];tm=[];cur=[];p=0
        lm=kid(g,'LayerElementMaterial'); ma=kid(lm,'Materials')[1][0] if lm else np.zeros(1,int); same=lm is None or kid(lm,'MappingInformationType')[1][0]==b'AllSame'
        for x in pi:
            if x<0:
                cur.append(~x)
                for j in range(1,len(cur)-1): tris.append((cur[0],cur[j],cur[j+1])); tm.append(int(ma[0] if same else ma[p]))
                cur=[];p+=1
            else: cur.append(x)
        path=[];q=m['parent']
        while q in models: path.append(models[q]['name']); q=models[q]['parent']
        out.append(dict(name=m['name'],v=v,t=np.array(tris,int).reshape(-1,3),tm=np.array(tm,int),mats=m['mats'],path=path))
    return out
