"""Four geological silhouettes with one exact native footprint per LOD.
Local moss color weights only on shaded foot/upper ledges."""
import pathlib,json,numpy as np
p=pathlib.Path(__file__).resolve().parent
def sm(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
for key in ['crag','limestone','basalt','peak']:
 d=json.loads((p/((key if key=='peak' else 'crag')+'-sculpt.json')).read_text());B=np.array(d['bounds']);lo,hi=B
 O=np.array(d['positions']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2)
 allP=[];allN=[];allC=[];allUV=[];levels=[]
 for l,q in enumerate(d['levels']):
  I0=np.array(q).reshape(-1,3);ids=np.unique(I0);lut={v:i for i,v in enumerate(ids)};I=np.vectorize(lut.get)(I0);V=O[ids];Z=(V-lo)/(hi-lo);x=Z[:,0]-.5;y=Z[:,1];z=Z[:,2]-.5
  if key=='limestone':
   # Bulging rounded shelf silhouette, sedimentary offset and softened upper dome.
   x=x*(1.07+.13*np.sin(y*3.5))+.057*np.sin(y*6.2);z=z*(1.06+.09*np.cos(y*3.7))-.04*np.sin(y*5.1)
   y=y+.033*np.sin(20*y+2.4*x)*(np.sin(np.pi*y)**1.2)+.06*x
  elif key=='basalt':
   # Straighter weathered column with off-axis fractured bevels and broader base.
   x=x*(1.11-.23*y)+.12*y*y-.04*np.sin(y*8);z=z*(1.10-.24*y)-.085*y+.025*np.cos(12*y)
   y=y+.07*x-.026*np.sin(15*y+3*z)
  elif key=='peak':
   # Slanted metamorphic high ridge and lower buttress.
   x=x*(1+.15*np.sin(4*y))-.16*y*y;z=z*(1.06-.11*y)+.08*y+.045*np.sin(y*7+3*x);y=y+.12*x+.04*z*np.sin(y*9)
  else:
   # Fractured slate ledges, irregular side offsets along geological bedding.
   x=x*(1+.12*np.sin(y*8.5))+.065*np.sin(17*y)*np.sin(np.pi*y);z=z*(1+.09*np.cos(y*9))+.045*np.sin(y*12+2*x)*np.sin(np.pi*y)
   y=y+.055*x+.025*np.sin(23*y+3*x-2*z)*np.sin(np.pi*y)
  Z=np.column_stack([x,y,z]);Z=(Z-Z.min(0))/(Z.max(0)-Z.min(0));P=Z*(hi-lo)+lo
  # Smooth seam-duplicated vertices consistently; retain original native triangle count.
  face=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N=np.zeros_like(P)
  for k in range(3):np.add.at(N,I[:,k],face)
  buckets={}
  for n,v in enumerate(P):buckets.setdefault(tuple(np.round(v,5)),[]).append(n)
  for group in buckets.values():
   nn=N[group].sum(0);norm=np.linalg.norm(nn);N[group]=nn/max(norm,1e-9)
  # Material weight clusters based on local height, orientation, and patch noise.
  x,y,z=Z.T;patch=.50+.24*np.sin(x*13+z*7+1.6)+.18*np.sin(z*18-y*9+1.3)+.08*np.cos(y*21+x*11)
  foot=(1-sm(.09,.31,y))*sm(.23,.72,patch);ledge=sm(.19,.67,N[:,1])*sm(.34,.80,patch)*sm(.25,.55,y)*(1-.52*sm(.8,1,y))
  amount=np.clip(foot*.84+ledge*.72,0,.94)
  if key=='basalt':amount*=.65
  if key=='limestone':amount*=1.12
  C=np.column_stack([1-.47*amount,1-.07*amount,1-.63*amount]);C=np.clip(C,0,1)
  off=len(allP)//3;allP+=P.reshape(-1).tolist();allN+=N.reshape(-1).tolist();allC+=C.reshape(-1).tolist();allUV+=UV[ids].reshape(-1).tolist();levels.append((I.reshape(-1)+off).tolist())
 out={'positions':allP,'normals':allN,'colors':allC,'uvs':allUV,'levels':levels,'bounds':B.tolist(),'mossRock':True}
 (p/(key+'-moss-rock.json')).write_text(json.dumps(out,separators=(',',':')))
