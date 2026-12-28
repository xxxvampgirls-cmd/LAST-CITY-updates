from PIL import Image
import numpy as np,pathlib,sys
p=pathlib.Path(__file__).resolve().parent
atlas=np.array(Image.open(p/'stone-library-albedo.jpg').convert('RGB'))
a=atlas[:256,768:1024].astype(float)/255
# Limestone keeps its weathered albedo and pore detail, less pale cream.
g=a@np.array([.2126,.7152,.0722]);a=(.56*a+.44*g[:,:,None])*np.array([.83,.87,.91])
atlas[:256,768:1024]=np.clip(np.rint(a*255),0,255).astype(np.uint8)
m=np.array(Image.open(sys.argv[1]).convert('RGB').resize((240,240),Image.Resampling.LANCZOS),dtype=float)/255
g=m@np.array([.2126,.7152,.0722]);m=.77*m+.23*g[:,:,None];m=np.clip(m*np.array([1.03,.97,1.06]),0,1)
for axis in [0,1]:
 a=np.swapaxes(m,0,axis);edge=(a[0]+a[-1])*.5
 for i in range(10):
  t=(1-i/10)**2;a[i]=a[i]*(1-t)+edge*t;a[-1-i]=a[-1-i]*(1-t)+edge*t
atlas[256:512,512:768]=np.pad(np.rint(m*255).astype(np.uint8),((8,8),(8,8),(0,0)),mode='wrap')
Image.fromarray(atlas).save(p/'stone-moss-albedo-atlas.jpg',quality=91,subsampling=0,optimize=True)
Image.open(sys.argv[1]).convert('RGB').resize((512,512),Image.Resampling.LANCZOS).save(p/'moss-source-preview.jpg',quality=91,subsampling=0)
