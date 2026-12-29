from pathlib import Path
from PIL import Image
import numpy as np
ROOT=Path(__file__).parent
a=np.asarray(Image.open(ROOT/'terrain-material-detail-atlas.png').convert('RGBA'))
b=np.asarray(Image.open(ROOT/'terrain-material-detail-garden.png').convert('RGBA'))
assert a.shape==b.shape==(256,512,4)
for i in range(8):
 x=i%4*128;y=i//4*128
 aa=a[y:y+128,x:x+128];bb=b[y:y+128,x:x+128]
 if i<6:assert np.array_equal(aa,bb),i
 else:
  assert not np.array_equal(aa,bb)
  assert bb[:,:,0].std()>5
  assert np.all(bb[:,:,3]==255)
  assert np.array_equal(bb[:4],np.repeat(bb[4:5],4,axis=0))
print('atlas 512x256; six original tiles byte-exact; two direct source tiles opaque and padded')
