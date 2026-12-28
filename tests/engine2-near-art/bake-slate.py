from PIL import Image
import pathlib,sys,numpy as np
p=pathlib.Path(__file__).resolve().parent
a=np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((512,512),Image.Resampling.LANCZOS),dtype=np.float32)/255.
Image.fromarray(np.rint(a*255).astype(np.uint8)).save(p/'slate-source-512.jpg',quality=91,subsampling=0,optimize=True)
def blend_axis(a,axis,w=12):
 b=np.swapaxes(a,0,axis).copy();edge=(b[0]+b[-1])*.5
 for i in range(w):
  f=(1-i/w)**2;b[i]=b[i]*(1-f)+edge*f;b[-1-i]=b[-1-i]*(1-f)+edge*f
 return np.swapaxes(b,0,axis)
a=blend_axis(blend_axis(a,0),1)
l=np.sum(a*np.array([.2126,.7152,.0722]),axis=-1)
tone=np.clip(.83+(l-np.median(l))*1.14,.53,1.)
rgb=np.clip(tone[:,:,None]+.54*(a-l[:,:,None]),.46,1)
out=np.rint(rgb*255).astype(np.uint8)
Image.fromarray(out).save(p/'slate-albedo.jpg',quality=89,subsampling=0,optimize=True)
print('bytes',(p/'slate-albedo.jpg').stat().st_size,'min/mean',out.min(),out.mean(),'seam',abs(out[:,0].astype(int)-out[:,-1].astype(int)).max())
