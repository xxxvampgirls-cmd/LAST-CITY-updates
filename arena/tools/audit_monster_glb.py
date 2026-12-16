"""Run: python arena/tools/audit_monster_glb.py > monster-audit.json
Read-only audit of original GLBs and rig archives; no Blender required.
"""
import json, struct, pathlib, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[1]
def audit(f):
    magic, version, length = struct.unpack('<4sII', f.read(12))
    if magic != b'glTF' or version != 2:
        raise ValueError('Not GLB 2')
    size, kind = struct.unpack('<I4s', f.read(8))
    if kind != b'JSON' or size + 20 > length:
        raise ValueError('Invalid JSON chunk')
    d = json.loads(f.read(size))
    nodes = d.get('nodes', [])
    skins = d.get('skins', [])
    meshes = d.get('meshes', [])
    weighted = [dict(node=i, skin=n.get('skin'), primitives=[
        dict(joints='JOINTS_0' in p.get('attributes', {}),
             weights='WEIGHTS_0' in p.get('attributes', {}))
        for p in meshes[n['mesh']].get('primitives', [])])
        for i,n in enumerate(nodes) if 'mesh' in n]
    return dict(skins=len(skins), joints=[[dict(index=j,name=nodes[j].get('name')) for j in s['joints']] for s in skins],
        mesh_bindings=weighted, animations=[dict(name=a.get('name'), channels=len(a.get('channels', [])),
        targets=sorted(set(c['target']['node'] for c in a.get('channels', []) if 'node' in c['target'])))
        for a in d.get('animations', [])], visual_identity=None)
def safe(f):
    try: return audit(f)
    except Exception as e: return dict(error=str(e))
out={}
for p in sorted(ROOT.glob('magnific_image-to-3d_*.glb')):
    with p.open('rb') as f: out[p.name]=safe(f)
for p in sorted(ROOT.glob('LAST_CITY*.zip')):
    try:
        with zipfile.ZipFile(p) as z:
            for n in z.namelist():
                if n.lower().endswith('.glb'):
                    with z.open(n) as f: out[p.name+'/'+n]=safe(f)
    except Exception as e: out[p.name]=dict(error=str(e))
print(json.dumps(out, ensure_ascii=False, indent=2))
