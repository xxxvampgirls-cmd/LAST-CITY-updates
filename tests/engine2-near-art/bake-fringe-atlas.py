from PIL import Image
import numpy as np,pathlib,sys
from scipy.ndimage import distance_transform_edt
p=pathlib.Path(__file__).resolve().parent
im=Image.open(sys.argv[1]).convert('RGBA');W,H=im.size
art=Image.new('RGBA',(1024,512),(255,255,255,255));base=Image.open(p/'sakura-petal-atlas.jpg').convert('RGBA');art.paste(base.crop((0,0,512,512)),(0,0))
# Transparent regions confined to two sprite charts; neutral bark remains opaque.
arr=np.array(art)
for idx,(box,slot) in enumerate([((0,0,W//2,H),(532,10,1004,200)),((W//2,0,W,H),(532,312,1004,502))]):
 spr=im.crop(box);a=np.array(spr);assert np.any(a[:,:,3]<10) and np.any(a[:,:,3]>245)
 alpha=(a[:,:,3]>48);ys,xs=np.nonzero(alpha);bbox=(max(0,int(xs.min())-9),max(0,int(ys.min())-9),min(a.shape[1],int(xs.max())+10),min(a.shape[0],int(ys.max())+10))
 spr=spr.crop(bbox);x0,y0,x1,y1=slot;spr=spr.resize((x1-x0,y1-y0),Image.Resampling.LANCZOS);s=np.array(spr)
 # Dilate color into zero-alpha texels so mipmaps do not create dark fringe.
 mask=s[:,:,3]>96
 _,coords=distance_transform_edt(~mask,return_indices=True);near=s[coords[0],coords[1],:3]
 s[:,:,:3]=np.where(mask[...,None],s[:,:,:3],near)
 # Neutral clear padding around slot prevents opaque white border when filtering.
 arr[y0-5:y1+5,x0-5:x1+5,3]=0
 arr[y0:y1,x0:x1]=s
# UV card chart coordinates: right x .52-.98, y .61-.98 or .02-.39; all untouched core opaque
assert arr[256,768,3]==255 and np.min(arr[:,:512,3])==255
Image.fromarray(arr).save(p/'foliage-alpha-atlas.png',optimize=True)
print('atlas bytes',(p/'foliage-alpha-atlas.png').stat().st_size,'alpha coverage sprites',np.mean(arr[10:200,532:1004,3]>112),np.mean(arr[312:502,532:1004,3]>112))
