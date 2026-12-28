'''Build a small original terrain albedo atlas with true wrapped gutters.'''
from PIL import Image
import numpy as np,pathlib,sys,json
p=pathlib.Path(__file__).resolve().parent
im=Image.open(sys.argv[1]).convert('RGB');assert im.size==(1536,1024)
im.resize((960,640),Image.Resampling.LANCZOS).save(p/'terrain-source-preview.jpg',quality=91,subsampling=0)
atlas=np.zeros((512,1024,3),np.uint8);means=[]
for i in range(6):
 x,y=i%3*512,i//3*512
 a=np.asarray(im.crop((x+3,y+3,x+509,y+509)).resize((240,240),Image.Resampling.LANCZOS),dtype=np.float32)/255
 # Feather opposite edges with wrapped matching averages, preserve interior grain.
 for axis in [0,1]:
  b=np.swapaxes(a,0,axis);edge=(b[0]+b[-1])*.5
  for k in range(12):
   f=(1-k/12)**2;b[k]=b[k]*(1-f)+edge*f;b[-1-k]=b[-1-k]*(1-f)+edge*f
  assert np.max(abs(b[0]-b[-1]))<1e-6
 a=np.rint(a*255).astype(np.uint8)
 lum=np.sum(a/255*np.array([.2126,.7152,.0722]),axis=2);means.append(round(float(np.mean(lum)),5))
 padded=np.pad(a,((8,8),(8,8),(0,0)),mode='wrap')
 tx,ty=i%4*256,i//4*256;atlas[ty:ty+256,tx:tx+256]=padded
Image.fromarray(atlas).save(p/'terrain-albedo-atlas.jpg',quality=91,subsampling=0,optimize=True)
(p/'terrain-materials.json').write_text(json.dumps({'meanLuma':means,'names':['grass','moss-earth','packed-trail','aged-stone','wet-bank','gravel'],'tileSize':240,'size':[1024,512],'gutter':8},indent=2))
print(means,(p/'terrain-albedo-atlas.jpg').stat().st_size)
