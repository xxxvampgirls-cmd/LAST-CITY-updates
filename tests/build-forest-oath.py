"""Finish original Classic Forest Golem. No new external images or mesh.
Emissive pixels require a front-facing surface region AND original warm gold color.
Embeds ordinary glTF PNG textures, usable in browser/cloud/mobile without extensions.
"""
import argparse,io,json,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
sys.path.insert(0,str(Path(__file__).parent))
if __name__=='__main__':
 cli=argparse.ArgumentParser()
 cli.add_argument('source',type=Path);cli.add_argument('out',type=Path);cli.add_argument('--maps-from',type=Path,default=None);cli.add_argument('--dump-maps',type=Path)
 ns=cli.parse_args()
else:raise SystemExit(0)
def read(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);return j,b[28+n:]
def arrays(g,blob):
 def get(i):
  q=g['accessors'][i];v=g['bufferViews'][q['bufferView']]
  dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'B'}[q['componentType']]
  dim={'SCALAR':1,'VEC2':2,'VEC3':3}[q['type']]
  size=np.dtype(dtype).itemsize
  return np.ndarray((q['count'],dim),dtype=dtype,buffer=blob,offset=v.get('byteOffset',0)+q.get('byteOffset',0),strides=(v.get('byteStride',dim*size),size))
 p=g['meshes'][0]['primitives'][0];return get(p['attributes']['POSITION']),get(p['attributes']['TEXCOORD_0']),get(p['indices']).ravel().reshape(-1,3)
def rgb_img(g,b,i):
 q=g['images'][i];v=g['bufferViews'][q['bufferView']];s=v.get('byteOffset',0)
 return Image.open(io.BytesIO(b[s:s+v['byteLength']])).convert('RGB')
def png(im):
 x=io.BytesIO();im.save(x,'PNG',optimize=True);return x.getvalue()
def smooth(x,a,b):
 t=np.clip((x-a)/(b-a),0.,1.);return t*t*(3-2*t)
def maps(g,blob):
 pos,uv,tri=arrays(g,blob);N=768
 x,y,z=pos[tri].mean(axis=1).T
 # Keep front atlas islands, never shoulder leaves, seam-side or rear wood.
 areas=[(np.abs(x)<.48)&(y>1.34)&(y<1.96)&(z>.28),
       (np.abs(x)<.43)&(y>2.07)&(y<2.49)&(z>.26),
       (np.abs(x)>1.00)&(y>1.05)&(y<1.63)&(z>.28)]
 colors=np.asarray(rgb_img(g,blob,0).resize((N,N),Image.Resampling.LANCZOS),dtype=np.float32)/255
 r,gg,b=colors.transpose(2,0,1)
 # Gold lines/iris require bright red and green, and a colder blue channel.
 warm=smooth(r,.72,.91)*smooth(gg,.49,.70)*smooth(r-b,.12,.31)
 regs=[]
 for area in areas:
  mask=Image.new('L',(N,N));pen=ImageDraw.Draw(mask)
  for t in tri[area]:
   pen.polygon([tuple(v*(N-1)) for v in uv[t]],fill=255)
  regs.append(np.asarray(mask.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.52)))/255.)
 glow=np.maximum.reduce([.87*regs[0],.96*regs[1],.69*regs[2]])*warm
 # Narrow lifted rim keeps contours readable rather than flooding the foliage.
 brightness=glow**1.12
 emission=np.stack([brightness*.99,brightness*.63,brightness*.218],axis=-1)
 leaf=smooth(gg-r,.03,.13)*smooth(gg-b,.18,.32)
 gold=warm*np.maximum.reduce(regs)
 rough=np.clip(.83-.25*leaf-.45*gold,.28,.9)
 metal=np.clip(.035+.46*gold,0,.6)
 combined=np.stack([np.ones_like(rough),rough,metal],axis=-1)
 print('lit coverage',round(float((glow>.14).mean())*100,3),'%','components',[int(((a*warm)>.18).sum()) for a in regs])
 assert all(((a*warm)>.18).sum()>25 for a in regs),'lost shield, eyes or wrist emission'
 assert .002<(glow>.14).mean()<.065,'unexpected halo coverage'
 return Image.fromarray(np.round(emission*255).astype(np.uint8),'RGB'),Image.fromarray(np.round(combined*255).astype(np.uint8),'RGB')
src,blob=read(ns.source)
if ns.maps_from:
 main,mainbin=read(ns.maps_from);e,p=maps(main,mainbin)
else:e,p=maps(src,blob)
if ns.dump_maps:
 ns.dump_maps.mkdir(exist_ok=True,parents=True);e.save(ns.dump_maps/'forest-emission.png');p.save(ns.dump_maps/'forest-surface.png')
def append(img,name):
 global blob
 data=png(img);offset=len(blob);bufs=src['bufferViews'];imgs=src['images'];tex=src['textures']
 bufs.append({'buffer':0,'byteOffset':offset,'byteLength':len(data),'name':name})
 imgs.append({'name':name,'mimeType':'image/png','bufferView':len(bufs)-1})
 tex.append({'name':name,'source':len(imgs)-1,'sampler':0})
 blob+=data+b'\x00'*((-len(data))%4)
 return len(tex)-1
em=append(e,'Forest oath • amber etching');mr=append(p,'Forest oath • stone, foliage, brass')
m=src['materials'][0];m['name']='Forest oath • relief and amber seal'
m['emissiveFactor']=[.58,.55,.50];m['emissiveTexture']={'index':em}
mrp=m['pbrMetallicRoughness'];mrp['metallicRoughnessTexture']={'index':mr};mrp['metallicFactor']=1.;mrp['roughnessFactor']=1.
src['buffers'][0]['byteLength']=len(blob)
js=json.dumps(src,ensure_ascii=False,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
ns.out.parent.mkdir(exist_ok=True,parents=True);ns.out.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(blob),len(js),0x4e4f534a)+js+struct.pack('<II',len(blob),0x004e4942)+blob)
print(ns.out,len(ns.out.read_bytes()))
