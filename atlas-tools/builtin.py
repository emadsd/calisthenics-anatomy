import json,base64,numpy as np
def load_builtin(path='/home/user/work/data/ni.json'):
    ni=json.load(open(path)); A=ni['vertexCount']
    raw=base64.b64decode(ni['data']+'='*(-len(ni['data'])%4))[:13*A]
    buf=np.frombuffer(raw,dtype=np.uint8)
    pos=np.frombuffer(buf[:6*A].tobytes(),dtype=np.int16).reshape(-1,3)/100.0
    nrm=np.frombuffer(buf[10*A:13*A].tobytes(),dtype=np.int8).reshape(-1,3)/127.0
    def seg(d):
        m=d['mesh']; return pos[m['vStart']:m['vStart']+m['vCount']], nrm[m['vStart']:m['vStart']+m['vCount']]
    parts={}
    for d in ni['parts']:
        p,n=seg(d); parts[d['structureId']]=dict(V=p,N=n,layer=d['layer'],kind=d['kind'],mirror=d['mirror'])
    skin={}
    for d in ni['skin']:
        p,n=seg(d); skin[d['key']]=dict(V=p,N=n,mirror=d['mirror'])
    return ni,parts,skin
