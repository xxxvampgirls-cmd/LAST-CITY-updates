"""One tiny repeatable neutral detail map, from existing original terrain albedo.
Babylon detail packing: R=albedo modulation, G=normal Y, B=roughness (neutral), A=normal X."""
from PIL import Image,ImageFilter
import numpy as np,pathlib
p=pathlib.Path(__file__).resolve().parent
im=Image.open(p/'terrain-albedo-atlas.jpg').convert('L')
a=np.asarray(im.crop((8,8,248,248)).resize((256,256),Image.Resampling.LANCZOS),dtype=np.float32)/255
b=np.asarray(im.crop((520,8,760,248)).resize((256,256),Image.Resampling.LANCZOS),dtype=np.float32)/255
z=.52*a+.48*b
# Remove broad pattern, retain only small surface detail. Wrapped feather before derivation.
for axis in (0,1):
 v=np.swapaxes(z,0,axis);edge=(v[0]+v[-1])*.5
 for k in range(12):
  f=(1-k/12)**2;v[k]=v[k]*(1-f)+edge*f;v[-1-k]=v[-1-k]*(1-f)+edge*f
blur=np.asarray(Image.fromarray(np.rint(z*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)),dtype=np.float32)/255
micro=np.clip((z-blur)*2.3,-.28,.28)
micro-=micro.mean()
dx=(np.roll(micro,-1,1)-np.roll(micro,1,1))*.8;dy=(np.roll(micro,-1,0)-np.roll(micro,1,0))*.8
rgb=np.stack([.5+micro,.5-dy,.5+np.zeros_like(micro),.5-dx],axis=2)
rgb=np.rint(np.clip(rgb,0,1)*255).astype(np.uint8)
Image.fromarray(rgb,'RGBA').save(p/'ground-microdetail.png',optimize=True)
print('microdetail',rgb.shape,'R range',rgb[:,:,0].min(),rgb[:,:,0].max(),'mean',rgb[:,:,0].mean(),'bytes',(p/'ground-microdetail.png').stat().st_size)
