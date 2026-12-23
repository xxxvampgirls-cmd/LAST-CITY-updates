import json,struct,sys
from pathlib import Path
def get(p):
 b=Path(p).read_bytes();n=struct.unpack_from('<I',b)[0]
 return json.loads(b[4:4+n]),b[4+n:]
base,body=get(sys.argv[1]);donor,repair=get(sys.argv[2]);out,data=get(sys.argv[3])
assert set(out)==set(base),f'missing {len(set(base)-set(out))} existing clips'
assert out==base,'metadata or frame timing changed'
def segment(x,k): 
 o,s,e=base[k];return x[o*2:2*(o+69*(1+(e-s+1)//2))]
changed=['Bow_Shoot','Hit_Knockback','OverhandThrow','Sword_Block','Sword_GroundPound_RM','Sword_Heavy_A','Sword_Heavy_B','Sword_Heavy_C','Sword_Heavy_D']
for k in base:
 if k in changed:
  assert donor[k]==base[k]
  assert segment(data,k)==segment(repair,k) and segment(data,k)!=segment(body,k),k
  frames=segment(data,k)
  assert len({frames[i:i+138] for i in range(0,len(frames),138)})>1,k
 else: assert segment(data,k)==segment(body,k),k
assert len(body)==len(data)
print(f'PASS {len(changed)} repaired motion clips + {len(base)-len(changed)} unchanged, exact metadata and size')
