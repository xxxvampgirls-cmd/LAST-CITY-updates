"""Offline asset intake: graft exactly the nine Final04 motion fixes into the current bank.
Never replace the shared game bank; write a separate output for MAYK integration.
"""
import json,struct,sys
from pathlib import Path
REPAIRS=('Bow_Shoot','Hit_Knockback','OverhandThrow','Sword_Block','Sword_GroundPound_RM',
         'Sword_Heavy_A','Sword_Heavy_B','Sword_Heavy_C','Sword_Heavy_D')
def bank(path):
    blob=Path(path).read_bytes()
    n=struct.unpack_from('<I',blob)[0]
    assert 0<n<=len(blob)-4 and (len(blob)-4-n)%2==0
    meta=json.loads(blob[4:4+n]); data=blob[4+n:]
    prev=0
    for _,(o,s,e) in sorted(meta.items(),key=lambda kv:kv[1][0]):
        assert o==prev and 0<=s<=e
        prev=o+69*(1+(e-s+1)//2)
    assert prev*2==len(data)
    return blob[:4+n],meta,data
def merge(base,donor,out):
    header,original,data=bank(base)
    _,repaired,donor_data=bank(donor)
    merged=bytearray(data)
    for name in REPAIRS:
        o,s,e=original[name];p,ds,de=repaired[name]
        assert (s,e)==(ds,de),name
        size=2*69*(1+(e-s+1)//2)
        frames=donor_data[p*2:p*2+size]
        assert len(frames)==size and len({frames[i:i+138] for i in range(0,size,138)})>1,name
        merged[o*2:o*2+size]=frames
    with Path(out).open('xb') as f:f.write(header+merged)
if __name__=='__main__':
    assert len(sys.argv)==4,'base donor output'
    merge(*sys.argv[1:])
