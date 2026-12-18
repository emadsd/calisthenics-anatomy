import json,re,numpy as np
def load(s):
    J=json.load(open(s+'.json')); P=np.fromfile(s+'.pos.f32',dtype=np.float32).reshape(-1,3)
    I=np.fromfile(s+'.idx.u32',dtype=np.uint32).reshape(-1,3)
    vo=np.concatenate([[0],np.cumsum(J['vcounts'])]); to=np.concatenate([[0],np.cumsum(J['tcounts'])])
    out=[]
    for k,n in enumerate(J['names']):
        out.append(dict(name=n,parent=J['parents'][k],V=P[vo[k]:vo[k+1]],T=I[to[k]:to[k+1]].astype(np.int64)))
    return out
def side_of(name):
    m=re.search(r'\.(r|l)$',name)
    return {'r':'right','l':'left'}[m.group(1)] if m else None
def base(name):
    n=re.sub(r'\.(r|l)$','',name)
    n=re.sub(r'\.\d+$','',n)
    return n
def tokens(name):
    n=base(name).lower().replace('(','').replace(')','')
    return [t for t in re.split(r'[^a-z0-9]+',n) if t]
def tmatch(term,toks):
    if term.endswith('*'): return any(t.startswith(term[:-1]) for t in toks)
    return term in toks
def rule_match(rule,toks,centroid):
    if not all(tmatch(t,toks) for t in rule['all']): return False
    if any(tmatch(t,toks) for t in rule.get('none',[])): return False
    r=rule.get('region')
    if r=='foot' and not ('foot' in toks or centroid[1]<12): return False
    if r=='hand' and not ('hand' in toks or (centroid[1]>50 and centroid[1]<110 and abs(centroid[0])>18)): return False
    return True
