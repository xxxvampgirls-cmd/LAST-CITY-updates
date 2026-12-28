from PIL import Image
import numpy as np,pathlib,sys
p=pathlib.Path(__file__).resolve().parent
a=np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((512,512),Image.Resampling.LANCZOS),dtype=np.float32)/255
Image.fromarray(np.rint(a*255).astype(np.uint8)).save(p/'landmark-bark-source-512.jpg',quality=91,subsampling=0,optimize=True)
def blend(a,axis,w=12):
 b=np.swapaxes(a,0,axis).copy();edge=(b[0]+b[-1])*.5
 for i in range(w):
  f=(1-i/w)**2;b[i]=b[i]*(1-f)+edge*f;b[-1-i]=b[-1-i]*(1-f)+edge*f
 return np.swapaxes(b,0,axis)
a=blend(blend(a,0),1);l=np.sum(a*np.array([.2126,.7152,.0722]),axis=-1)
tone=np.clip(.80+(l-np.median(l))*1.3,.47,1);rgb=np.clip(tone[:,:,None]+.42*(a-l[:,:,None]),.24,1)
atlas=Image.new('RGBA',(1024,1024),(255,255,255,255));atlas.paste(Image.open(p/'foliage-alpha-atlas.png').convert('RGBA'),(0,0));atlas.paste(Image.fromarray(np.rint(rgb*255).astype(np.uint8)).convert('RGBA'),(0,512));atlas.save(p/'landmark-atlas.png',optimize=True)
print('atlas',(p/'landmark-atlas.png').stat().st_size)
