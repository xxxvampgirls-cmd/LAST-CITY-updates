import numpy as np
from PIL import Image
from terrain_detail_atlas import build_detail_atlas
src=Image.open('terrain-albedo-atlas.jpg')
a,meta=build_detail_atlas(src)
b,_=build_detail_atlas(src)
assert a.size==(512,256) and a.mode=='RGBA'
p=np.asarray(a);assert np.array_equal(p,np.asarray(b))
for i,row in enumerate(meta):
 y=(i//4)*128;x=(i%4)*128;t=p[y:y+128,x:x+128]
 assert t[:,:,3].min()==255
 assert np.array_equal(t[:4,4:-4],np.repeat(t[4:5,4:-4],4,axis=0))
 assert np.array_equal(t[4:-4,:4],np.repeat(t[4:-4,4:5],4,axis=1))
 assert 110<t[:,:,0].mean()<145, t[:,:,0].mean()
 assert t[:,:,0].std()>5
 assert t[:,:,1].min()>=32 and t[:,:,1].max()<=224
assert np.all(p[128:,256:,:3]==128)
print('PASS deterministic six existing material tiles, packed neutral detail/slope, padding')
