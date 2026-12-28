from PIL import Image
from scipy.ndimage import distance_transform_edt
import numpy as np,json,pathlib,sys
p=pathlib.Path(__file__).resolve().parent
src=Image.open(sys.argv[1]).convert('RGBA');assert src.size==(1536,1024)
atlas=np.zeros((512,1024,4),np.uint8);manifest={}
for i,name in enumerate(['grass','bamboo','pine','bush','fern','flower']):
 col,row=i%3,i//3;im=src.crop((col*512,row*512,col*512+512,row*512+512));a=np.array(im)
 mask=a[:,:,3]>76;ys,xs=np.nonzero(mask)
 bbox=(max(0,int(xs.min())-12),max(0,int(ys.min())-12),min(512,int(xs.max())+13),min(512,int(ys.max())+13))
 im=im.crop(bbox);im.thumbnail((236,236),Image.Resampling.LANCZOS);a=np.array(im)
 mask=a[:,:,3]>90;_,pos=distance_transform_edt(~mask,return_indices=True)
 a[:,:,:3]=np.where(mask[...,None],a[pos[0],pos[1],:3],a[:,:,:3])
 h,w=a.shape[:2];x=i%4*256+(256-w)//2;y=i//4*256+(256-h)//2
 # pad transparent surrounding texels with nearest valid color, prevent white/dark halo
 pad=np.pad(a,((4,4),(4,4),(0,0)),mode='edge');pad[:4,:,3]=pad[-4:,:,3]=pad[:,:4,3]=pad[:,-4:,3]=0
 atlas[y-4:y+h+4,x-4:x+w+4]=pad
 manifest[name]={'uv':[x/1024,1-(y+h)/512,(x+w)/1024,1-y/512],'aspect':w/h,'coverage':float(np.mean(a[:,:,3]>112))}
# existing original bark texture, reuse rather than duplicate an unrelated source
atlas[256:512,512:768]=np.array(Image.open(p/'landmark-atlas.png').crop((0,512,512,1024)).resize((256,256),Image.Resampling.LANCZOS))
manifest['bark']={'uv':[.505,.01,.745,.49]}
atlas[256:512,768:1024]=255
Image.fromarray(atlas).save(p/'green-foliage-atlas.png',optimize=True)
(p/'green-foliage-atlas.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(manifest), (p/'green-foliage-atlas.png').stat().st_size)
