"""Original authored albedo sheet to compact shared material atlases.
Height/normal/AO estimates are artistic derivatives, not scanned material data."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
import sys,json
p=Path(__file__).resolve().parent
im=Image.open(sys.argv[1]).convert("RGB").resize((1536,1024),Image.Resampling.LANCZOS)
im.save(p/'stone-library-source.jpg',quality=94,subsampling=0,optimize=True)
names=['basalt','slate','granite','limestone','schist','lichen-granite']
albedo=np.full((512,1024,3),128,np.uint8);normal=np.zeros_like(albedo);normal[:]=[128,128,255];orm=np.zeros_like(albedo);orm[:]=[255,230,0]
S=240;PAD=8
meta=[]
for i,name in enumerate(names):
    x=(i%3)*512;y=(i//3)*512
    a=np.asarray(im.crop((x,y,x+512,y+512)).resize((S,S),Image.Resampling.LANCZOS),dtype=np.float32)/255
    # Suppress low frequency fake lighting and retain geological pigments.
    l=(a*np.array([.2126,.7152,.0722])).sum(2)
    low=gaussian_filter(l,18,mode='reflect');a=np.clip(a+(l.mean()-low)[:,:,None]*.32,0,1)
    l=(a*np.array([.2126,.7152,.0722])).sum(2)
    height=gaussian_filter(l,1.15)-.45*gaussian_filter(l,8)
    grad_y,grad_x=np.gradient(height)
    strength=[4.0,5.7,2.5,3.3,6.0,2.8][i]
    n=np.stack([-grad_x*strength,grad_y*strength,np.ones_like(height)],axis=2)
    n/=np.linalg.norm(n,axis=2,keepdims=True)
    # Local cavity estimated from medium-scale relief; never global shadow baked into basecolor.
    cavity=np.clip((gaussian_filter(height,4)-height)*2.3,0,.24)
    ao=np.clip(1-cavity,.72,1)
    rough=np.clip([.87,.82,.90,.86,.83,.91][i]+.16*(height.mean()-height),.68,.98)
    o=np.stack([ao,rough,np.zeros_like(ao)],axis=2)
    dstx=i%4*256;dsty=i//4*256
    for dst,src in [(albedo,a),(normal,n*.5+.5),(orm,o)]:
        dst[dsty:dsty+256,dstx:dstx+256]=np.rint(np.clip(np.pad(src,((PAD,PAD),(PAD,PAD),(0,0)),mode='edge'),0,1)*255).astype(np.uint8)
    meta.append(dict(id=i,name=name,tile=[i%4,i//4],roughnessMean=float(rough.mean()),aoMin=float(ao.min()),normalXYRange=[float(n[:,:,:2].min()),float(n[:,:,:2].max())]))
Image.fromarray(albedo).save(p/'stone-library-albedo.jpg',quality=89,subsampling=0,optimize=True)
Image.fromarray(normal).save(p/'stone-library-normal.png',optimize=True)
Image.fromarray(orm).save(p/'stone-library-orm.png',optimize=True)
(p/'stone-library.json').write_text(json.dumps(dict(size=[1024,512],tile=256,gutter=8,source='Original generated albedo; artist-estimated height/normal/AO, no scanned data',materials=meta),indent=2))
print(json.dumps(meta,indent=2))
