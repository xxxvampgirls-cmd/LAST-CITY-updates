"""Use original unused tiles 6/7 for direct albedo of existing moss/litter & soil.
The six original packed detail/slope tiles remain bit exact; original 4px edge pad retained."""
from PIL import Image
import numpy as np
from pathlib import Path
ROOT=Path(__file__).parent
src=Image.open(ROOT/'terrain-albedo-atlas.jpg').convert('RGB')
base=Image.open(ROOT/'terrain-material-detail-atlas.png').convert('RGBA')
assert src.size==(1024,512) and base.size==(512,256)
for dest,source in [(6,1),(7,2)]:
    x=source%4*256;y=source//4*256
    tile=src.crop((x+5,y+5,x+251,y+251)).resize((120,120),Image.Resampling.LANCZOS).convert('RGBA')
    data=np.pad(np.asarray(tile),((4,4),(4,4),(0,0)),mode='edge')
    base.paste(Image.fromarray(data),(dest%4*128,dest//4*128))
    print(dest, np.mean(np.asarray(tile)[:,:,:3],axis=(0,1))/255)
base.save(ROOT/'terrain-material-detail-garden.png',optimize=True)
