"""Generate a small shared Classic coat atlas from the CC0 Vuena fox albedo."""
import io,json,pathlib,struct,zipfile
import numpy as np
from PIL import Image
arena=pathlib.Path(__file__).resolve().parents[1]/"arena"
with zipfile.ZipFile(arena/"Cute-Pets-Wildlife-FREE-Sample-CC0.zip") as z:
    glb=z.read(next(n for n in z.namelist() if n.endswith("/animal_fox.glb")))
length,=struct.unpack_from("<I",glb,12)
doc=json.loads(glb[20:20+length])
view=doc["bufferViews"][doc["images"][0]["bufferView"]]
off=28+length+view.get("byteOffset",0)
raw=Image.open(io.BytesIO(glb[off:off+view["byteLength"]])).convert("RGB")
a=np.asarray(raw.resize((248,248),Image.Resampling.LANCZOS),dtype=float)/255
r,g,b=a.transpose(2,0,1)
# Repaint only warm fur; preserve the painted eyes, nose, paws and soft light fur.
weight=np.clip((r-g-.075)*4.9,0,1)*np.clip((r-b-.13)*3.8,0,1)*np.clip((r-.28)*3,0,1)
palettes=["e7853f","e3edfa","efb873","df4036","618c55","a175c9","695e80","ef9daf","3d98bc","ce8d41"]
atlas=Image.new("RGB",(1024,1024))
for i,hex in enumerate(palettes):
    color=np.array([int(hex[i:i+2],16)/255 for i in (0,2,4)])
    shade=np.clip((r-.8)*.66+(g-.43)*.33,-.37,.22)
    tone=np.clip(color[None,None,:]+shade[:,:,None],0,1)
    v=a*(1-weight[:,:,None])+tone*weight[:,:,None] if i else a
    v=np.pad(np.round(v*255).astype(np.uint8),((4,4),(4,4),(0,0)),mode="edge")
    atlas.paste(Image.fromarray(v),(256*(i%4),256*(i//4)))
atlas.save(arena/"classic-fox-coats.webp",quality=91,method=6)
