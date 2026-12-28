from PIL import Image
from scipy.ndimage import distance_transform_edt,label,binary_dilation
import numpy as np,pathlib,json,sys
p=pathlib.Path(__file__).resolve().parent;src=Image.open(sys.argv[1]).convert('RGBA');W,H=src.size
atlas=np.array(Image.open(p/'leaf-bark-atlas.png').convert('RGBA')) if (p/'leaf-bark-atlas.png').exists() else np.array(Image.open(p/'foliage-mixed-atlas.png').convert('RGBA'))
atlas[:512,:,:]=0;meta={}
for idx,k in enumerate(['sakura-airy','sakura-rich','maple-airy','maple-rich']):
 col,row=idx%2,idx//2;im=src.crop((col*W//2,row*H//2,(col+1)*W//2,(row+1)*H//2));a=np.array(im)
 core=a[:,:,3]>175;lab,n=label(core);cnt=np.bincount(lab.ravel());keep=(cnt>=14);keep[0]=False;core=keep[lab]
 mask=binary_dilation(core,iterations=2);a[:,:,3]=np.where(mask,a[:,:,3],0)
 # Preserve real antialias and tiny cavities, remove isolated hue noise.
 ys,xs=np.nonzero(a[:,:,3]>100);bbox=(max(0,int(xs.min())-5),max(0,int(ys.min())-5),min(a.shape[1],int(xs.max())+6),min(a.shape[0],int(ys.max())+6))
 im=Image.fromarray(a).crop(bbox);im.thumbnail((490,238),Image.Resampling.LANCZOS);a=np.array(im);h,w=a.shape[:2]
 valid=a[:,:,3]>105;_,nn=distance_transform_edt(~valid,return_indices=True);near=a[nn[0],nn[1],:3];a[:,:,:3]=np.where(valid[...,None],a[:,:,:3],near)
 x=col*512+(512-w)//2;y=row*256+(256-h)//2
 pad=np.pad(a,((4,4),(4,4),(0,0)),mode='edge');pad[:4,:,3]=pad[-4:,:,3]=pad[:,:4,3]=pad[:,-4:,3]=0
 atlas[y-4:y+h+4,x-4:x+w+4]=pad
 meta[k]={'uv':[x/1024,1-(y+h)/1024,(x+w)/1024,1-y/1024],'aspect':w/h,'coverage':float(np.mean(a[:,:,3]>112))}
Image.fromarray(atlas).save(p/'rounded-foliage-atlas.png',optimize=True);(p/'rounded-foliage-atlas.json').write_text(json.dumps(meta,indent=2));print(meta)
