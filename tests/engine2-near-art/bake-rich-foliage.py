from PIL import Image
from scipy.ndimage import distance_transform_edt
import numpy as np,json,pathlib,sys
p=pathlib.Path(__file__).resolve().parent;im=Image.open(sys.argv[1]).convert('RGBA');W,H=im.size
atlas=np.array(Image.open(p/'landmark-atlas.png').convert('RGBA'));result={}
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
for i,key in enumerate(['sakura','maple']):
 crop=im.crop((i*W//2,0,(i+1)*W//2,H));a=np.array(crop,dtype=np.float32);sat=a[:,:,:3].max(2)-a[:,:,:3].min(2);alpha=a[:,:,3]
 # Generated RGBA includes faint neutral haze. Retain true colorful foliage and
 # opaque pale blossom centers, remove background instead of sampling white veil.
 ab=np.maximum(smooth(188,226,alpha)*smooth(8,22,sat),smooth(226,245,alpha)*smooth(3,15,sat));a[:,:,3]=ab*255
 m=a[:,:,3]>100;ys,xs=np.nonzero(m);bbox=(max(0,int(xs.min())-9),max(0,int(ys.min())-9),min(a.shape[1],int(xs.max())+10),min(a.shape[0],int(ys.max())+10))
 crop=Image.fromarray(np.rint(a).astype(np.uint8)).crop(bbox);crop.thumbnail((476,236),Image.Resampling.LANCZOS);a=np.array(crop);h,w=a.shape[:2]
 mask=a[:,:,3]>90;_,coords=distance_transform_edt(~mask,return_indices=True);a[:,:,:3]=np.where(mask[...,None],a[coords[0],coords[1],:3],a[:,:,:3])
 # two new sprites in unused upper-left area; bark stays lower-left and airy sprites right.
 x=(512-w)//2;y=i*256+(256-h)//2;atlas[i*256:(i+1)*256,:512,3]=0;atlas[y:y+h,x:x+w]=a
 pad=np.pad(a,((4,4),(4,4),(0,0)),mode='edge');pad[:4,:,3]=pad[-4:,:,3]=pad[:,:4,3]=pad[:,-4:,3]=0;atlas[y-4:y+h+4,x-4:x+w+4]=pad
 result[key]={'uv':[x/1024,1-(y+h)/1024,(x+w)/1024,1-y/1024],'aspect':w/h,'coverage':float(np.mean(a[:,:,3]>112))}
Image.fromarray(atlas).save(p/'foliage-mixed-atlas.png',optimize=True);(p/'rich-foliage-atlas.json').write_text(json.dumps(result,indent=2))
print(result,(p/'foliage-mixed-atlas.png').stat().st_size)
