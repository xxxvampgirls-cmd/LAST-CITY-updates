from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import numpy as np,json
out=Path('art-sunken-sun-1810-020');out.mkdir(exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
def im(mode,frame):
 root={'BEFORE':Path('rendered-lord-reference'),'A':Path('rendered-sunken-sun/A'),'B':Path('rendered-sunken-sun/B'),'C':Path('rendered-sunken-sun/C'),'FINAL':Path('rendered-sunken-final/C')}[mode]
 return Image.open(root/(frame+'.png')).convert('RGB')
def sheet(items,filename,cols=1,scale=1,crop=None):
 ims=[]
 for label,mode,frame in items:
  x=im(mode,frame)
  if crop:x=x.crop(crop)
  if scale!=1:x=x.resize((round(x.width*scale),round(x.height*scale)),Image.Resampling.LANCZOS)
  ims.append((label,x))
 w,h=ims[0][1].size;rows=(len(ims)+cols-1)//cols
 canvas=Image.new('RGB',(w*cols,(h+38)*rows),'#171c25');d=ImageDraw.Draw(canvas)
 for i,(label,img) in enumerate(ims):
  x=i%cols*w;y=i//cols*(h+38);canvas.paste(img,(x,y+38));d.text((x+14,y+6),label,font=font,fill='#ffffff')
 canvas.save(out/filename,quality=89,subsampling=0)
prefix='ART-SUNKEN-SUN-1810-020-'
sheet([('BEFORE','BEFORE','lord-day'),('A: trim atlas','A','lord-day'),('B: weathered slate','B','lord-day'),('C: sun seal','C','lord-day')],prefix+'variants.jpg',cols=2,scale=.8)
for frame,name in [('lord-day','overhead-day'),('lord-third-day','third-day'),('lord-third-night','third-night')]:
 sheet([('BEFORE','BEFORE',frame),('C FINAL','FINAL',frame)],prefix+name+'.jpg')
sheet([('BEFORE NIGHT','BEFORE','lord-third-night'),('C WITHOUT EMISSION','C','lord-third-night'),('C WITH EXISTING MASK','FINAL','lord-third-night')],prefix+'lantern-detail.jpg',cols=1,scale=2.5,crop=(729,242,905,370))
# Exact objective measurements with actor animation caveat.
a=np.asarray(im('C','lord-third-night')).astype('int16');b=np.asarray(im('FINAL','lord-third-night')).astype('int16')
roi=(slice(275,340),slice(735,900));d=b[roi]-a[roi]
print('lantern-region positive luminance change:',float(d.mean()),'pixels positive >10',int((np.max(d,axis=2)>10).sum()))
