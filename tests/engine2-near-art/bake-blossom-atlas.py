from PIL import Image
import numpy as np,pathlib,sys
p=pathlib.Path(__file__).resolve().parent
a=np.array(Image.open(sys.argv[1]).convert('RGB').resize((256,256),Image.Resampling.LANCZOS),dtype=np.float32)/255.
# Crossfade edges to a cyclic tile before 2x repetition. Keep the hand-painted
# petals, veins, stamen and interstitial shadows; limit color multiplication
# since the source game already carries rose vertex pigments.
def tile_axis(a,axis,w=16):
 b=np.swapaxes(a,0,axis).copy();g=(b[0]+b[-1])*.5
 for i in range(w):
  f=(1-i/w)**2
  b[i]=b[i]*(1-f)+g*f;b[-1-i]=b[-1-i]*(1-f)+g*f
 return np.swapaxes(b,0,axis)
a=tile_axis(tile_axis(a,0),1)
l=np.sum(a*np.array([.2126,.7152,.0722]),axis=-1)
# contrast around .85, preserve texture detail while keeping light petals.
tone=np.clip(.90+(l-.70)*.70,.66,1.)
neutral=np.clip(.82*np.stack([tone,tone,tone],-1)+.18*(a+.14),0,1)
atlas=np.full((512,1024,3),255,np.uint8);atlas[:,:512]=np.round(np.tile(neutral,(2,2,1))*255).astype(np.uint8)
Image.fromarray(atlas).save(p/'sakura-petal-atlas.jpg',quality=88,subsampling=0,optimize=True)
print('tile',atlas.shape,'bytes',(p/'sakura-petal-atlas.jpg').stat().st_size,'seam',np.abs(atlas[:256,0].astype(int)-atlas[:256,255].astype(int)).max())
