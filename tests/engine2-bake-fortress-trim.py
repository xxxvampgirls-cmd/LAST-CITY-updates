"""Build neutral atlas from previously MD5-verified CC0 photos (see ENGINE_2_0_ARCHITECTURE.md and ENGINE_2_0_MATERIAL_SOURCES.md)."""
from PIL import Image, ImageFilter
import numpy as np
from pathlib import Path
import sys
p=Path(sys.argv[1] if len(sys.argv)>1 else 'engine2-lab/materials')
N=512;pad=12;D=N-2*pad
atlas=np.ones((1024,1024),np.uint8)*255
def tile(name,dark,contrast,relief=0.0,repeats=(1,1),blur=0):
 f=Image.open(p/(name+'-Diffuse.jpg')).convert('L').resize((D//repeats[0],D//repeats[1]),Image.Resampling.LANCZOS)
 if blur:f=f.filter(ImageFilter.GaussianBlur(blur))
 q=np.asarray(f,dtype=float); lo=np.asarray(f.filter(ImageFilter.GaussianBlur(12)),dtype=float); q=dark+contrast*(q-np.mean(q))+.20*(q-lo)
 if relief:
  normal=np.asarray(Image.open(p/(name+'-nor_gl.jpg')).convert('RGB').resize(f.size,Image.Resampling.LANCZOS),dtype=float)
  q+=relief*(normal[:,:,0]-128)*.35-relief*(normal[:,:,1]-128)*.35
 return np.uint8(np.clip(np.tile(q,(repeats[1],repeats[0]))[:D,:D],120,255))
def place(slot,q):
 y=(slot//2)*N;x=(slot%2)*N
 a=np.pad(q,((pad,N-pad-q.shape[0]),(pad,N-pad-q.shape[1])),mode='edge');atlas[y:y+N,x:x+N]=a
place(0,tile('grey_roof_tiles',226,.92,1.1,(2,2)))
place(1,tile('fine_grained_wood',235,.74,.8,(1,2)))
place(2,tile('stone_pathway',229,.40,0,(2,2)))
place(3,tile('stone_pathway',249,.15,0,(1,1),2.5))
atlas[1000:1024,1000:1024]=255
Image.fromarray(atlas).convert('RGB').save(p/'sakura-fortress-trim-v1.jpg',quality=92,optimize=True)
im=Image.open(p/'sakura-fortress-trim-v1.jpg').convert('RGB');im.paste((255,255,255),(946,991,980,1024));im.save(p/'sakura-fortress-trim.jpg',quality=92,optimize=True)
a=np.zeros((256,256,3),np.uint8);a[248:256,237:245]=[255,165,63];Image.fromarray(a).save(p/'sakura-fortress-emission.png')
