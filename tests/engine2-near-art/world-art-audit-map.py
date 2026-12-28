"""Diagnostic map only: coordinates from a native snapshot, not game footage."""
from pathlib import Path
import sys,json,math
from PIL import Image,ImageDraw,ImageFont
snapshot=json.loads(Path(sys.argv[1]).read_text());r=json.loads(Path(sys.argv[2]).read_text())
S=snapshot['w']['size'];N=920;pad=65;H=1110
im=Image.new('RGB',(N+2*pad,H),(19,25,30));d=ImageDraw.Draw(im)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',29)
d.text((pad,15),'WORLD ART QA — diagnostic map, not game footage',font=title,fill=(232,239,234))
def xy(x,y):return (pad+x/S*N,80+y/S*N)
d.rectangle((pad,80,pad+N,80+N),fill=(45,55,47))
unit=S/12
for c in r['emptyCandidates']:
 x1,y1=xy(c['ix']*unit,c['iy']*unit);x2,y2=xy((c['ix']+1)*unit,(c['iy']+1)*unit)
 priority=c in r.get('priorityEmptyCandidates',[])
 d.rectangle((x1,y1,x2,y2),fill=(155,105,39) if priority else (74,66,49),outline=(205,158,81) if priority else (111,99,66))
# River is sampled centreline from actual bank-distance raster.
b=snapshot['bank'];n=b['width'];v=b['values']
for j in range(n):
 for i in range(n):
  if abs(v[j*n+i])<35:
   x,y=xy(i*S/(n-1),j*S/(n-1));d.ellipse((x-4,y-4,x+4,y+4),fill=(52,125,170))
for p in snapshot['w'].get('paths',[]):
 d.line([xy(a['x'],a['y']) for a in p],fill=(181,167,137),width=9)
for p in snapshot['w'].get('cross',[]):
 d.line([xy(a['x'],a['y']) for a in p],fill=(136,130,108),width=5)
for a in snapshot['items']:
 if not (0<=a['x']<=S and 0<=a['y']<=S):continue
 x,y=xy(a['x'],a['y']);radius=max(1.2,min(10,a['r']/S*N))
 col=(80,140,89) if a['decorative'] else (177,182,161) if a['key'] in ['crag','basalt','limestone','peak'] else (145,160,114)
 if a['key'].startswith(('maple','sakura')):col=(211,161,175)
 d.ellipse((x-radius,y-radius,x+radius,y+radius),fill=col)
for q in r.get('monotonyCandidates',[]):
 x,y=xy(q['x'],q['y']);d.ellipse((x-12,y-12,x+12,y+12),outline=(104,203,237),width=3)
for q in r['decorSafety'].get('reserveOnlyWarnings',[]):
 x,y=xy(q['x'],q['y']);d.line((x-8,y-8,x+8,y+8),fill=(251,202,74),width=4);d.line((x-8,y+8,x+8,y-8),fill=(251,202,74),width=4)
for q in r['decorSafety'].get('actualViolations',[]):
 x,y=xy(q['x'],q['y']);d.line((x-8,y-8,x+8,y+8),fill=(255,81,80),width=4);d.line((x-8,y+8,x+8,y-8),fill=(255,81,80),width=4)
for i in range(13):
 x,y=xy(i*unit,0);d.line((x,80,x,80+N),fill=(70,77,72),width=1)
 x,y=xy(0,i*unit);d.line((pad,y,pad+N,y),fill=(70,77,72),width=1)
d.text((pad,1010),f"Interior: {len(r.get('priorityEmptyCandidates',[]))} amber cells | Perimeter: {r.get('perimeterEmptyCount',0)} muted | Blue rings: {len(r.get('monotonyCandidates',[]))} review zones",font=font,fill=(229,231,227))
d.text((pad,1041),f"Decor checked: {r['decorSafety'].get('actualChecked',0)} | Actual clearance flags: {len(r['decorSafety'].get('actualViolations',[]))} | Reserve-only: {len(r['decorSafety'].get('reserveOnlyWarnings',[]))}",font=font,fill=(229,231,227))
d.text((pad,1074),'Review candidates only. Open combat space and intentional symmetry are not defects.',font=small,fill=(175,190,179))
im.save(sys.argv[3],quality=91,subsampling=0)
