from pathlib import Path
import sys, math, json, random
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import label,gaussian_filter,distance_transform_edt
import contourpy
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
ROOT=Path(__file__).parent
sys.path.insert(0,str(ROOT/'vendor'))
SRC=ROOT/'Последний город: самурайский шрифт и меню.png'
pic=np.asarray(Image.open(SRC).convert('RGB'),dtype=float)
white=.75*np.minimum(pic[:,:,1],pic[:,:,2])+.25*pic.mean(2)
red=pic[:,:,0]-np.maximum(pic[:,:,1],pic[:,:,2])
# Bounds individually inspected on the approved 19 December reference.
r1=[(78,124),(137,173),(185,226),(246,285),(290,341),(358,398),(414,455),(466,525),(537,572),(585,624),(635,675),(688,726),(734,773),(785,832),(847,887),(901,935),(951,993)]
r2=[(74,112),(122,158),(173,215),(221,265),(278,332),(340,385),(397,438),(460,496),(511,567),(579,635),(653,694),(713,770),(786,822),(840,876),(890,942),(951,997)]
dig=[(1069,1100),(1114,1132),(1141,1173),(1183,1214),(1225,1256),(1266,1301),(1309,1337),(1352,1379),(1387,1418),(1430,1460)]
sym=[(1060,1077),(1087,1110),(1112,1120),(1130,1140),(1153,1163),(1172,1184),(1199,1224),(1232,1258),(1271,1286),(1290,1306),(1318,1342),(1352,1374),(1382,1405),(1414,1437),(1449,1477)]
# Floating marching-square outlines retain original dry-brush interruptions.
def area(p):return abs(sum((a[0]*b[1]-b[0]*a[1]) for a,b in zip(p,p[1:]+p[:1])))*.5
def rdp(p,eps):
 if len(p)<=2:return p
 a=np.array(p[0]);b=np.array(p[-1]);v=b-a;d=np.array(p)-a;den=np.dot(v,v)
 if den>0:dd=np.linalg.norm(d-np.clip((d@v)/den,0,1)[:,None]*v,axis=1)
 else:dd=np.linalg.norm(d,axis=1)
 k=int(np.argmax(dd))
 if dd[k]<eps or k==0 or k==len(p)-1:return[p[0],p[-1]]
 return rdp(p[:k+1],eps)[:-1]+rdp(p[k:],eps)
def contours(score,thr,eps=.20,minarea=.30):
 score=np.pad(score,1,constant_values=thr-1)
 cg=contourpy.contour_generator(z=score,fill_type='OuterOffset')
 out=[]
 for poly,offs in zip(*cg.filled(thr,float(np.max(score))+1)):
  for j in range(len(offs)-1):
   p=(poly[offs[j]:offs[j+1]]-1).tolist()
   if len(p)<4 or area(p)<minarea:continue
   if p[0]==p[-1]:p=p[:-1]
   # Simplify from the farthest edge rather than a closed degenerate segment.
   k=max(range(1,len(p)),key=lambda i:(p[i][0]-p[0][0])**2+(p[i][1]-p[0][1])**2)
   p=rdp(p[:k+1],eps)[:-1]+rdp(p[k:]+[p[0]],eps)[:-1]
   if len(p)>=3:out.append(p)
 return out
def normalize(cont,scale,baseline,pad=31):
 minx=min(x for p in cont for x,y in p)
 return [[(round((x-minx)*scale+pad),round((baseline-y)*scale)) for x,y in p]for p in cont]
glyphs={};origins={}
def extract(char,box,y0,y1,baseline,score=white,thr=132,scale=14):
 l,r=box;l-=2;r+=3
 arr=score[y0:y1,l:r]
 con=contours(arr,thr)
 glyphs[char]=normalize(con,scale,baseline-y0)
 origins[char]={'source':'reference','box':[l,y0,r,y1],'threshold':thr}
for c,x in zip('АБВГДЕЁЖЗИЙКЛМНОП',r1):extract(c,x,449,520,509)
for c,x in zip('РСТУФХЦЧШЩЪЫЬЭЮЯ',r2):extract(c,x,520,586,573)
for c,x in zip('0123456789',dig):extract(c,x,451,520,507)
for c,x in zip('!?.,:;«»()+−×=%',sym):
 extract(c,x,550 if c in '.,' else 520,581,566)
# The original poster's Latin heading names exist in red brush. Trace those
# individually rather than invent a different brush for them.
# projection of red glyphs; hand inspected spans in original coordinates:
for c,x in [('L',(799,816)),('S',(842,860)),('I',(920,928)),('U',(1052,1070)),('R',(1074,1092))]:
 extract(c,x,341,376,370,red,105,scale=24)
# The source has Cyrillic visual counterparts for these Latin capitals.
# Reuse their authentic ink contours, keeping one explicit glyph for each code point.
for c,cy in zip('ABCEHKMOPTXY','АВСЕНКМОРТХУ'):
 glyphs[c]=[p[:] for p in glyphs[cy]];origins[c]={'source':'reference-homograph','letter':cy}
# Remaining Latin characters are not printed in the reference. Draw tailored
# outlines with the same slanted variable-width brush and tapered torn tips.
# No external font is used. Hand-authored strokes in a 44x48 design space.
S=5
brush={
'D':[([(9,3),(8,18),(7,33),(7,45)],[7,10,10,3]), ([(7,4),(21,4),(31,8),(36,18),(34,29),(24,39),(7,45)],[4,8,10,9,10,8,2])],
'F':[([(10,4),(8,23),(7,45)],[8,11,3]), ([(9,5),(26,4),(40,2)],[7,7,1]), ([(9,24),(22,22),(32,21)],[7,6,1])],
'G':[([(37,6),(27,3),(17,8),(8,19),(6,30),(10,40),(21,44),(32,38),(37,29)],[2,8,9,11,10,9,8,7,3]), ([(24,26),(38,25),(36,39)],[1,8,3])],
'J':[([(18,5),(31,4),(42,3)],[2,7,1]), ([(33,4),(31,22),(29,34),(21,43),(10,43),(6,36)],[7,11,10,8,7,1])],
'N':[([(7,45),(8,24),(10,4)],[2,10,7]), ([(11,5),(23,23),(32,43)],[7,9,4]), ([(32,44),(34,24),(36,4)],[4,10,7])],
'Q':[([(22,3),(12,6),(6,17),(5,29),(12,41),(22,45),(34,38),(39,25),(39,12),(30,4),(22,3)],[5,9,10,10,9,8,9,10,9,8,5]), ([(23,32),(32,39),(43,49)],[3,8,1])],
'V':[([(4,4),(10,22),(17,45)],[6,10,3]), ([(38,3),(29,22),(17,45)],[8,10,2])],
'W':[([(4,4),(5,27),(10,45)],[7,10,3]), ([(10,45),(18,25),(23,8)],[3,9,5]), ([(23,8),(26,29),(30,45)],[5,9,3]), ([(30,45),(39,24),(45,3)],[3,10,7])],
'Z':[([(6,5),(23,4),(39,2)],[3,9,2]), ([(37,4),(21,23),(6,44)],[7,11,3]), ([(6,44),(24,43),(39,41)],[4,8,1])],
}
def stroke_mask(paths,seed):
 rng=random.Random(seed);im=Image.new('L',(72*S,72*S),0);d=ImageDraw.Draw(im)
 for pts,widths in paths:
  points=[];ww=[]
  # Smooth densely interpolated authored control polyline, with microragged edge jitter.
  for i in range(len(pts)-1):
   a,b=pts[i],pts[i+1];n=max(2,math.ceil(math.dist(a,b)*2))
   for k in range(n):
    t=k/n;points.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));ww.append(widths[i]+(widths[i+1]-widths[i])*t)
  points.append(pts[-1]);ww.append(widths[-1])
  left=[];right=[]
  for i,((x,y),w) in enumerate(zip(points,ww)):
   a=points[max(0,i-1)];b=points[min(len(points)-1,i+1)];v=(b[0]-a[0],b[1]-a[1]);l=max(.1,math.hypot(*v));nx,ny=-v[1]/l,v[0]/l
   j=rng.uniform(-.55,.55);k=rng.uniform(-.55,.55)
   def px(xx,yy):return ((xx+(48-yy)*.23+8)*S,(yy+8)*S)
   left.append(px(x+nx*(w*.5+j),y+ny*(w*.5+j)));right.append(px(x-nx*(w*.5+k),y-ny*(w*.5+k)))
  d.polygon(left+right[::-1],fill=255)
  # dry split fibres aligned to the final stroke direction
  if len(points)>6:
   x,y=points[-1];a=points[max(0,len(points)-12)];vx,vy=x-a[0],y-a[1];n=max(.1,math.hypot(vx,vy));vx/=n;vy/=n
   for j in range(3):
    t=rng.uniform(-2.4,2.4);length=rng.uniform(1.5,4.2);p=(x-vy*t,y+vx*t);q=(p[0]+vx*length,p[1]+vy*length)
    d.line([((xx+(48-yy)*.23+8)*S,(yy+8)*S) for xx,yy in (p,q)],fill=255,width=max(1,int(S*rng.uniform(.25,.75))))
   # Splits in dry ink near the brush exit. Narrow and following stroke direction.
   for j in range(2):
    o=rng.uniform(-2.1,2.1);length=rng.uniform(2.0,5.2);p=(x-vy*o+vx*.8,y+vx*o+vy*.8);q=(p[0]-vx*length,p[1]-vy*length)
    d.line([((xx+(48-yy)*.23+8)*S,(yy+8)*S) for xx,yy in (p,q)],fill=0,width=max(1,int(S*rng.uniform(.18,.38))))
 return np.asarray(im,dtype=float)
for c,paths in brush.items():
 con=contours(stroke_mask(paths,ord(c)),130,eps=.55,minarea=1)
 glyphs[c]=normalize(con,14/S,(45+8)*S);origins[c]={'source':'authored-matching-brush','reason':'not present in poster'}
# For punctuation alternate lengths / ordinary keyboard signs, derive actual poster geometry.
def transform(c,src,sx=1,sy=1,dx=0,dy=0):
 glyphs[c]=[[(round(x*sx+dx),round(y*sy+dy))for x,y in p]for p in glyphs[src]];origins[c]={'source':'reference-derived','letter':src}
transform('-','−')
transform('–','−',1.45)
transform('—','−',2.15)
transform("'",'.',.76,.92,0,440)
transform('’',"'")
transform('‘',"'")
transform('“',"'")
transform('”',"'")
# Straight/dry punctuation drawn in same hand, not from a system typeface.
extra={'/':[([(9,45),(30,2)],[3,7])],'\\':[([(7,2),(28,45)],[7,3])],'_':[([(4,45),(32,44)],[2,6])],'[':[([(25,3),(10,3),(8,45),(24,45)],[3,7,7,3])],']':[([(7,3),(23,3),(21,45),(6,45)],[3,7,7,3])],'#':[([(11,5),(8,46)],[5,2]), ([(25,4),(22,45)],[6,2]), ([(3,17),(35,15)],[5,4]), ([(1,30),(33,28)],[5,4])], '°':[([(22,5),(14,6),(10,15),(14,22),(23,21),(28,13),(24,6),(22,5)],[3,4,4,4,4,4,4,3])]}
for c,paths in extra.items():
 glyphs[c]=normalize(contours(stroke_mask(paths,ord(c)),130,.55,1),14/S,(45+8)*S);origins[c]={'source':'authored-matching-brush'}
# Original artwork is uppercase-only. Lowercase display letters intentionally are
# individually scaled small caps rather than substitute Latin/Cyrillic text fonts.
for c in list(glyphs):
 if c.isalpha() and c.isupper():transform(c.lower(),c,.84,.84,0,0)
# Explicit standard spacing and special symbols using source brush shapes.
transform('·','.',.86,.86,0,240)
transform('…','.')
glyphs['…']=[[(x+i*145,y) for x,y in p]for i in range(3) for p in glyphs['.']]
glyphs['"']=[[(x+i*115,y)for x,y in p]for i in range(2)for p in glyphs["'"]]
origins['"']={'source':'reference-derived'}
# Build a genuine TrueType outline font. Each mapped symbol has a separate outline/glyph.
def pen_for(cont):
 pen=TTGlyphPen(None)
 for p in cont:
  if len(p)<3:continue
  pen.moveTo(p[0])
  for q in p[1:]:pen.lineTo(q)
  pen.closePath()
 return pen.glyph()
names=['.notdef','space']+[f'uni{ord(c):04X}' for c in glyphs]
fb=FontBuilder(1000,isTTF=True)
fb.setupGlyphOrder(names)
mapping={ord(c):f'uni{ord(c):04X}' for c in glyphs};mapping[32]=mapping[160]='space'
fb.setupCharacterMap(mapping)
gdict={'.notdef':pen_for([[(35,0),(35,600),(450,600),(450,0)],[(90,60),(395,60),(395,540),(90,540)]]),'space':pen_for([])}
metrics={'.notdef':(500,35),'space':(245,0)}
for c,cont in glyphs.items():
 key=mapping[ord(c)];gdict[key]=pen_for(cont);mn=min(x for p in cont for x,y in p);mx=max(x for p in cont for x,y in p);metrics[key]=(max(130,mx+42),mn)
fb.setupGlyf(gdict);fb.setupHorizontalMetrics(metrics);fb.setupHorizontalHeader(ascent=950,descent=-220)
fb.setupNameTable({'familyName':'LAST CITY SAKURA','styleName':'Regular','uniqueFontIdentifier':'LAST CITY SAKURA 1.0 — approved brush reference 2026-12-19','fullName':'LAST CITY SAKURA','psName':'LastCitySakura','version':'Version 1.000','copyright':'LAST CITY — original game artwork, vector adaptation'})
fb.setupOS2(sTypoAscender=950,sTypoDescender=-220,usWinAscent=950,usWinDescent=220,sTypoLineGap=0,sxHeight=525,sCapHeight=630)
fb.setupPost();fb.setupMaxp()
out=ROOT/'out';out.mkdir(exist_ok=True)
ttf=out/'LastCitySakura.ttf';fb.save(ttf)
f=TTFont(ttf);f.flavor='woff2';f.save(out/'LastCitySakura.woff2')
# Recreate white original logo contours, and brush-ring red contour separately.
# The mask excludes the poster's petals and lower subtitle, preserving only the wordmark.
l,t,r,b=337,59,1180,266
a=white[t:b,l:r].copy();Y,X=np.mgrid[t:b,l:r]
valid=((Y>=74)|(X>414))&((Y<250)|((X>1010)&(X<1059)))&((Y<240)|(X<600)|(X>970))
a[~valid]=0
# Remove isolated flower/subtitle fragments while retaining nearby split-brush fibres.
lab,n=label(a>145);counts=np.bincount(lab.ravel());large=np.isin(lab,np.flatnonzero((counts>170)&(np.arange(len(counts))>0)));a[distance_transform_edt(~large)>5]=0
con=contours(a,145,.28,.8)
# Main red circle restricted to the original annular brush stroke;
# layered saturated reds retain source's irregular rim, not a perfect circle.
rl,rt,rr,rb=620,2,970,244
R=red[rt:rb,rl:rr].copy();Y,X=np.mgrid[rt:rb,rl:rr]
rho=((X-794)/161)**2+((Y-127)/126)**2
R[(rho<.43)|(rho>1.35)|(Y>128)]=0
ring=contours(R,95,.35,.85)
ring_high=(pic[rt:rb,rl:rr,1]-35).copy();ring_high[R<95]=0;ring_high[(X-794)>30]=0;high=contours(ring_high,30,.35,1.5)
def svg(cont,dx,dy):
 return ' '.join('M'+' L'.join(f'{x+dx:.2f},{y+dy:.2f}'for x,y in p)+' Z'for p in cont)
def mirror_ring(cont):
 return [[(2*794-(x+rl),2*127-(y+rt)) for x,y in p] for p in cont]
svgpath=out/'last-city-sakura-logo.svg';svgpath.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="324 -12 872 294" aria-label="LAST CITY"><title>LAST CITY original brush logo with complete red circle</title><defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b90c1c"/><stop offset=".5" stop-color="#f91f25"/><stop offset="1" stop-color="#cf1120"/></linearGradient></defs><path fill="url(#r)" fill-rule="evenodd" d="{svg(ring,rl,rt)} {svg(mirror_ring(ring),0,0)}"/><path fill="#ff5c31" opacity=".46" fill-rule="evenodd" d="{svg(high,rl,rt)} {svg(mirror_ring(high),0,0)}"/><path fill="#fff8f0" fill-rule="evenodd" d="{svg(con,l,t)}"/></svg>')
(out/'glyph-origins.json').write_text(json.dumps(origins,ensure_ascii=False,indent=2))
# Render a genuine specimen straight from the exported TTF.
font=ImageFont.truetype(str(ttf),64);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
sheet=Image.new('RGB',(1510,660),'#141a2c');d=ImageDraw.Draw(sheet)
rows=['А Б В Г Д Е Ё Ж З И Й К Л М Н О П','Р С Т У Ф Х Ц Ч Ш Щ Ъ Ы Ь Э Ю Я','A B C D E F G H I J K L M','N O P Q R S T U V W X Y Z','0 1 2 3 4 5 6 7 8 9 ! ? . , : ; « » ( ) + − × = %','САД САКУРЫ · ПОСЛЕДНИЙ ГОРОД · В БОЙ!']
for i,txt in enumerate(rows):
 size=62 if i<4 else 45 if i==4 else 48
 d.text((28,22+i*106),txt,font=ImageFont.truetype(str(ttf),size),fill='#fff8ed')
sheet.save(out/'specimen.png')
print('glyph count',len(mapping), 'ttf',ttf.stat().st_size,'woff2',(out/'LastCitySakura.woff2').stat().st_size)
