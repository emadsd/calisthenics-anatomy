import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import json,re,numpy as np
from common import *
EXCL=['bursa','sheath','septum','retinacul','ligament','cross section','tendinous ring','trochlea','tarsus',
      'iliopectineal arch','tendinous arch','arytenoid','crico','constrictor','palatopharyngeus','stylopharyngeus',
      'genioglossus','hyoglossus','levator palpebrae','fibrous sheath']
EYE=re.compile(r'^(superior|inferior|medial|lateral) (rectus|oblique) muscle$')
TENDON_DECOR=['calcaneal tendon','tendon of extensor digitorum longus','linea alba','palmar aponeurosis','plantar aponeurosis',
              'epicranial aponeurosis','intermediate tendon of digastric']
DEEP_DECOR=['pronator quadratus','semispinalis thoracis','interspinales','intertransversarii','levatores','rotatores',
            'transversus thoracis','rectus anterior capitis','rectus lateralis capitis','coccygeus','iliococcygeus','pubococcygeus','pubo-analis',
            'innermost intercostal','internal intercostal','multifidus','longissimus','iliocostalis','spinalis','quadratus plantae',
            'interossei','lumbrical','adductor hallucis','flexor hallucis brevis','opponens','gemellus','obturator','quadratus femoris']
INTER_DECOR=['digastric','hyoid','thyroid','sternothyroid','omohyoid','external intercostal','anal sphincter','external anal']
def clean(n): return base(n).strip('() ').lower()
def muscle_class(name,c,maps):
    b=clean(name)
    if any(k in b for k in EXCL) or re.search(r'\bfascia\b',b) or EYE.match(b): return ('drop',None)
    if b=='iliotibial tract': return ('part','mus_tfl')
    # Z-Anatomy has the ascending and descending trapezius labels swapped (its 'ascending' mesh is the top one); stage1 asserts this.
    if 'trapezius' in b and 'ascending' in b: return ('part','mus_upper_trapezius')
    if 'trapezius' in b and 'descending' in b: return ('part','mus_lower_trapezius')
    if any(b.startswith(k) for k in TENDON_DECOR): return ('tendon',None)
    toks=tokens(name)
    hits=[]
    for sid,rules in maps['M'].items():
        for r in rules:
            r=dict(r,none=list(r.get('none',[]))+['fascia'])
            if sid in ('mus_thenar','mus_hypothenar','mus_hand_interossei') and 'foot' in toks: continue
            if rule_match(r,toks,c): hits.append(sid); break
    if len(hits)==1: return ('part',hits[0])
    if len(hits)>1: return ('multi',hits)
    return ('decor',None)
def decor_layer(name):
    b=clean(name)
    if any(k in b for k in DEEP_DECOR): return 'deep'
    if any(k in b for k in INTER_DECOR): return 'intermediate'
    return 'superficial'
BONE_DROP=['take a picture','incus','malleus','stapes','cells of ethmoid','sinus of','arytenoid','corniculate','ethmoid bone','vomer',
           'palatine','lacrimal','inferior nasal concha','sphenoid','lateral process of nasal']
def bone_keep(name):
    if not (re.search(r'\.(r|l)$',name) or '.' not in name): return False
    b=clean(name)
    return not any(k in b for k in BONE_DROP)
SKIN_DROP=['hair','eyelash','eyebrow','urogenital','cross section']
def skin_keep(name):
    if not re.search(r'\.(r|l)$',name) and '.' in name: return False
    b=clean(name)
    return not any(k in b for k in SKIN_DROP)
