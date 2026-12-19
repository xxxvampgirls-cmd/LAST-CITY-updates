"""Build material maps for ONLY the original playable Tanuki (iskra.glb)."""
import argparse,io,json,struct
from pathlib import Path
import numpy as np
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('glb',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
b=a.glb.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n])
if len(g['images'])!=1:raise ValueError('Unexpected Tanuki source atlas')
v=g['bufferViews'][g['images'][0]['bufferView']];offset=28+n+v.get('byteOffset',0)
original=Image.open(io.BytesIO(b[offset:offset+v['byteLength']])).convert('RGB')
w=h=768
im=np.asarray(original.resize((w,h),Image.Resampling.LANCZOS)).astype(np.float32)/255
r,gr,bl=im.transpose(2,0,1)
y,x=np.ogrid[:h,:w];x=(x+.5)/w;y=(y+.5)/h
def smooth(low,high,v):
 t=np.clip((v-low)/(high-low),0,1);return t*t*(3-2*t)
disks=np.zeros((h,w),dtype=np.float32)
for cx,cy,rx,ry in [(0.641,.262,.0375,.0425),(.7065,.550,.037,.045)]:
 d=((x-cx)/rx)**2+((y-cy)/ry)**2
 disks=np.maximum(disks,1-smooth(.65,1.15,d))
# Restrict lens finish to the painted cyan within the two UV islands.
lens=disks*smooth(.17,.41,gr-r)*smooth(.15,.39,bl-r)*smooth(.25,.56,bl)
gold=smooth(.13,.30,gr-bl)*smooth(.57,.89,r)*smooth(.38,.70,gr)*(1-smooth(.27,.46,r-gr))
fabric=smooth(.12,.34,r-gr)*(1-smooth(.12,.31,gr))*smooth(.25,.54,r)
rough=np.clip(.79-.37*gold-.63*lens+.07*fabric,.12,.88)
metal=np.clip(.44*gold+.11*lens,0,.49)
surface=np.stack([np.ones_like(rough),rough,metal],axis=-1)
# The lenses retain the base paint. A restrained fill keeps them legible in deep shadow.
shine=np.stack([lens*.09,lens*.66,lens*.68],axis=-1)
a.out.mkdir(parents=True,exist_ok=True)
for name,output in [('tanuki-scout-surface.webp',surface),('tanuki-scout-lenses.webp',shine)]:
 Image.fromarray(np.uint8(np.clip(output,0,1)*255+.5)).save(a.out/name,format='WEBP',lossless=name.endswith('lenses.webp'),quality=87,method=6)
print(f'Lens area: {np.mean(lens>.2):.3%} of atlas / warm metal: {np.mean(gold>.3):.2%}')
