"""Pack existing LAST CITY terrain atlas into 512x256 material detail/slope texture.
R: neutral 0.5 relative luminance; G/B: bounded tangent-plane slope; A: opaque.
Each 128px tile has four-pixel replicated padding. No new source art.
"""
from PIL import Image,ImageFilter
import numpy as np,json,sys
def build_detail_atlas(source):
    if source.size!=(1024,512):raise ValueError('expected existing 4x2 terrain atlas with 256px tiles')
    out=np.full((256,512,4),128,dtype=np.uint8);out[:,:,3]=255;metadata=[]
    for i in range(6):
        x=(i%4)*256;y=(i//4)*256
        tile=source.crop((x+5,y+5,x+251,y+251)).resize((120,120),Image.Resampling.LANCZOS).convert('RGB')
        rgb=np.asarray(tile,dtype=np.float32)/255
        lum=(rgb*np.array([.2126,.7152,.0722],dtype=np.float32)).sum(axis=2)
        blur=lambda a,r:np.asarray(Image.fromarray(np.uint8(np.clip(a*255,0,255))).filter(ImageFilter.GaussianBlur(r)),dtype=np.float32)/255
        mean=max(.10,float(lum.mean()));low=blur(lum,7)
        rel=.69*(lum-low)/mean+.31*(lum-mean)/mean;rel-=rel.mean()
        # Preserve authored surface shapes, equalize across tiles to neutral mid-value.
        gain=min(1.85,.18/max(.065,float(rel.std())))
        detail=np.clip(.5+rel*gain,.17,.83)
        height=blur(lum,1.0)-blur(lum,6)
        dz,dx=np.gradient(height)
        sx=np.clip(dx*9.5,-.36,.36);sz=np.clip(dz*9.5,-.36,.36)
        packed=np.stack([detail,.5+sx,.5+sz,np.ones_like(detail)],axis=2)
        data=np.uint8(np.rint(np.clip(packed,0,1)*255));data=np.pad(data,((4,4),(4,4),(0,0)),mode='edge')
        oy=(i//4)*128;ox=(i%4)*128;out[oy:oy+128,ox:ox+128]=data
        metadata.append({'tile':i,'lumaMean':mean,'detailMean':float(data[:,:,0].mean()),'detailStd':float(data[:,:,0].std()),'slopeStd':[float(data[:,:,1].std()),float(data[:,:,2].std())],'gain':gain})
    return Image.fromarray(out,'RGBA'),metadata
if __name__=='__main__':
    img,meta=build_detail_atlas(Image.open('terrain-albedo-atlas.jpg'))
    img.save('terrain-material-detail-atlas.png',optimize=True)
    with open('terrain-material-detail-atlas.json','w') as f:json.dump({'source':'terrain-albedo-atlas.jpg','size':[512,256],'tiles':meta,'channels':'R relative detail G slope X B slope Z A opaque'},f,indent=2)
