"""Compare real game captures, never fabricate timing or visual scores.
Run inside near-art after native A/B/C completes. Output contact sheets + JSON.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json,math
root=Path(__file__).resolve().parent
labels=['golem-sparse','meadow-river-day','night-overhead','day-overhead']
profiles={v:json.loads((root/f'rendered-world-art-{v}'/'report.json').read_text()) for v in 'ABC'}
out=root/'world-art-comparison';out.mkdir(exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
head=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
summary={}
for p,data in profiles.items():
    st=data['enabled']['info']['status']
    summary[p]={'profile':st['worldArt'],'worker':st['worker'],'bootWallMs':data['enabled']['wallMs'],'frames':{}}
    for f in data['frames']:
        summary[p]['frames'][f['label']]={k:f[k] for k in ('time','mode','triangles','draws','textures','eye','target','lighting','timing')}
    assert not data['errors']
for label in labels:
    frames=[next(f for f in profiles[p]['frames'] if f['label']==label) for p in 'ABC']
    for f in frames[1:]:
        assert f['time']==frames[0]['time'] and f['mode']==frames[0]['mode'] and f['lighting']==frames[0]['lighting'], label
        assert all(abs(a-b)<1e-5 for k in ('eye','target') for a,b in zip(f[k],frames[0][k])), (label, f['eye'],frames[0]['eye'])
    tiles=[]
    old=root/'rendered-native-landscape-integrated'/f'{label}.png'
    if old.exists():tiles.append(('008 | before',old,None))
    for p,f in zip('ABC',frames):tiles.append((f'{p} | {f["draws"]} draws | {f["triangles"]:,} triangles',root/f'rendered-world-art-{p}'/f'{label}.png',f))
    first=Image.open(tiles[0][1]).convert('RGB')
    w,h=first.size;box=52
    sheet=Image.new('RGB',(w,(h+box)*len(tiles)),(17,22,28));d=ImageDraw.Draw(sheet)
    for k,(title,file,_) in enumerate(tiles):
        im=Image.open(file).convert('RGB');assert im.size==first.size
        y=k*(h+box);d.text((14,y+10),title,font=head,fill=(232,242,240));sheet.paste(im,(0,y+box))
    sheet.save(out/f'{label}.jpg',quality=91,subsampling=0)
summary['limitations']='Same frozen native WebGL2 software scenes, not hardware FPS. JS scene render wall time is not GPU completion. GPU timer values unavailable when extension absent. JS heap includes transient GC behavior and not VRAM; final atlas resolution same. No perceptual score generated.'
(out/'summary.json').write_text(json.dumps(summary,indent=2))
print(json.dumps(summary,indent=2))
