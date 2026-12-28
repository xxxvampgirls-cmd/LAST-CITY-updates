"""Natural rounded rock formations using original smooth geological geometry,
with low foot-stones on near LODs. Exact original envelopes & triangle budgets."""
import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
keys=['crag','limestone','basalt','peak']
models={k:json.loads((p/(k+'-strata-rock.json')).read_text()) for k in keys}
def part(key,level,center,scale,rot=0):
 d=models[key];lo,hi=np.array(d['bounds']);I0=np.array(d['levels'][level]).reshape(-1,3);ids=np.unique(I0);lut={v:i for i,v in enumerate(ids)};I=np.vectorize(lut.get)(I0)
 Z=(np.array(d['positions']).reshape(-1,3)[ids]-lo)/(hi-lo)
 V=Z.copy();V[:,0]-=.5;V[:,2]-=.5;V*=scale
 co,si=np.cos(rot),np.sin(rot);x=V[:,0].copy();z=V[:,2].copy();V[:,0]=co*x-si*z;V[:,2]=si*x+co*z
 V+=np.array(center);C=np.array(d['colors']).reshape(-1,3)[ids];UV=np.array(d['uvs']).reshape(-1,2)[ids]
 return V,I,C,UV
for k in keys:
 orig=models[k];lo,hi=np.array(orig['bounds']);allP=[];allN=[];allC=[];allUV=[];levels=[];parts=[]
 for l in range(4):
  if l==0:config=[(k,1,(-.05,0,-.025),(.82,1,.82),0),('basalt',3,(.29,0,.20),(.37,.26,.40),.23),('crag',3,(-.25,0,-.32),(.32,.19,.32),-.4)]
  elif l==1:config=[(k,2,(-.055,0,-.035),(.82,1,.84),0),('crag',3,(.28,0,.20),(.40,.29,.40),.25)]
  else:config=[(k,l,(0,0,0),(1,1,1),0)]
  if k=='peak' and l<2:config[1]=('crag',3,(.30,0,.16),(.41,.36,.38),.21)
  if k=='basalt' and l<2:config[1]=('basalt',3,(.30,0,.18),(.37,.38,.38),-.13)
  P=[];I=[];C=[];UV=[];partids=[]
  for j,(name,ll,center,scale,rot) in enumerate(config):
   v,ii,c,uv=part(name,ll,center,scale,rot);offset=len(P);P.extend(v);I.extend(ii+offset);C.extend(c);UV.extend(uv);partids.extend([j]*len(v))
  P=np.array(P);P=(P-P.min(0))/(P.max(0)-P.min(0))*(hi-lo)+lo;I=np.array(I);N=np.zeros_like(P);face=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
  for a in range(3):np.add.at(N,I[:,a],face)
  buckets={}
  for n,v in enumerate(P):buckets.setdefault((partids[n],*np.round(v,5)),[]).append(n)
  for ids in buckets.values():
   n=N[ids].sum(0);N[ids]=n/max(1e-9,np.linalg.norm(n))
  off=len(allP)//3;allP+=P.reshape(-1).tolist();allN+=N.reshape(-1).tolist();allC+=np.array(C).reshape(-1).tolist();allUV+=np.array(UV).reshape(-1).tolist();levels.append((I.reshape(-1)+off).tolist());parts.append(len(config))
 out={'positions':allP,'normals':allN,'colors':allC,'uvs':allUV,'levels':levels,'bounds':orig['bounds'],'mossRock':True,'partsPerLOD':parts}
 (p/(k+'-hybrid-rock.json')).write_text(json.dumps(out,separators=(',',':')))
