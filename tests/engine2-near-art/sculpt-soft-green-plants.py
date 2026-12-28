"""Rounded stems and roots; visible bamboo nodes, needle fans and low grouped plants; no source GLB redistribution."""
import pathlib,json,struct,numpy as np,math
p=pathlib.Path(__file__).resolve().parent
atlas=json.loads((p/'green-foliage-atlas.json').read_text())
def unit(v):return np.array(v)/(np.linalg.norm(v)+1e-9)
def env(key):
 b=(p/(key.title()+'1.glb')).read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);a=j['accessors'][j['meshes'][0]['primitives'][0]['attributes']['POSITION']]
 return np.array([a['min'],a['max']],float)
def create(key):
 lo,hi=env(key);Pall=[];Nall=[];Call=[];UVall=[];levels=[]
 for level in range(4):
  P=[];N=[];C=[];UV=[];I=[];rng=np.random.default_rng(4181+['pine','bamboo','bush','grass','flower'].index(key))
  def add(pos,n,c,uv):
   i=len(P);P.append(np.asarray(pos));N.append(unit(n));C.append(np.clip(c,0,1));UV.append(uv);return i
  def tube(chain,segments,shade,chart='bark'):
   a,b,c,d=atlas[chart]['uv'] if chart!='white' else [.76,.015,.99,.485];rows=[]
   for j,q in enumerate(chain):
    q=np.asarray(q);f=j/(len(chain)-1);d0=np.asarray(chain[max(0,j-1)])[:3];d1=np.asarray(chain[min(len(chain)-1,j+1)])[:3];t=unit(d1-d0)
    u=unit(np.cross(t,[0,0,1]));u=unit(np.cross(t,[1,0,0])) if np.linalg.norm(u)<.2 else u;v=unit(np.cross(t,u));row=[]
    for k in range(segments+1):
     ang=2*math.pi*k/segments;normal=u*math.cos(ang)+v*math.sin(ang);r=q[3]*(1+.065*math.cos(3*ang+j*.4))
     pt=q[:3]+r*normal;tone=.72+.25*(normal[1]+1)/2+.06*math.cos(ang*3)
     col=np.array(shade)*tone
     if chart=='white':col*=.75 if j%2==0 and j>0 else 1.15
     row.append(add(pt,normal,col,(a+(b*0+c-a)*k/segments,b+(d-b)*f)))
    rows.append(row)
   for j in range(len(rows)-1):
    for k in range(segments):
     A,B=rows[j][k:k+2];C0,D=rows[j+1][k:k+2];I.extend([A,B,C0,B,D,C0])
  def card(center,normal,width,angle,chart,color,ground=False):
   center=np.asarray(center,float);normal=unit(normal);u=unit(np.cross(normal,[0,1,0]));u=unit(np.cross(normal,[1,0,0])) if np.linalg.norm(u)<.2 else u;v=unit(np.cross(normal,u))
   if v[1]<0:u=-u;v=-v
   u1=u*math.cos(angle)+v*math.sin(angle);v1=-u*math.sin(angle)+v*math.cos(angle)
   h=width/atlas[chart]['aspect']
   if ground:center[1]+=h*.48
   a,b,c,d=atlas[chart]['uv'];corners=[center-u1*width*.5-v1*h*.5,center+u1*width*.5-v1*h*.5,center+u1*width*.5+v1*h*.5,center-u1*width*.5+v1*h*.5]
   ids=[add(q,normal,color,uv) for q,uv in zip(corners,[(a,b),(c,b),(c,d),(a,d)])];A,B,C0,D=ids;I.extend([A,B,C0,A,C0,D])
  if key=='pine':
   trunk=[(-.18,0,0,.33),(-.14,.22,.02,.28),(.01,.7,.08,.23),(.16,1.25,.02,.18),(.02,1.9,-.13,.13),(-.13,2.55,-.15,.08),(.08,3.2,-.02,.045),(.15,3.58,.05,.012)]
   tube(trunk[::1 if level<2 else 2]+([trunk[-1]] if level>=2 else []),[7,6,5,4][level],[.44,.31,.19])
   for j in range([5,4,3,3][level]):
    ang=j*2.399;dr=np.array([math.cos(ang),0,math.sin(ang)]);a=np.array(trunk[0][:3]);q=a+dr*.23;q[1]=.13;r=a+dr*(.42+.08*math.sin(j*2.4));r[1]=.015
    tube([(*a,.19),(*q,.13),(*r,.034)],[5,4,4,3][level],[.4,.28,.16])
   for j in range(9):
    t=j/8;y=.92+t*2.37;ang=j*2.39996+.38;R=1.48*(1-t*.70);root=np.array([.11*math.sin(j),y,0]);dr=np.array([math.cos(ang),0,math.sin(ang)]);end=root+dr*R+np.array([0,.22+.17*math.sin(j),0])
    q=root*.48+end*.52-np.array([0,.05,0]);tube([(*root,.125*(1-t*.60)),(*q,.065),(*end,.014)],[5,4,3,3][level],[.45,.31,.19])
    # Nest genuine needle-and-twig cutouts into tiered, irregular fans.
    for k in range([34,24,14,7][level]):
     theta=k*2.39996;z=(k+.5)/[34,24,14,7][level]
     base=end-dr*(.18+.4*z)+np.array([math.cos(theta)*.40,.10+.24*math.sin(theta),math.sin(theta)*.40])*(1-t*.32)
     nor=unit([math.cos(theta)*.40,.73+.16*abs(math.sin(theta)),math.sin(theta)*.40])
     w=rng.uniform(.54,.78)*(1-t*.30)*[1,1.08,1.20,1.38][level]
     card(base,nor,w,rng.uniform(-1.3,1.3),'pine',np.array([.92,.94,.90])*(.76+.21*z))
  elif key=='bamboo':
   stems=[(-.49,0,-.18,3.55),(.16,0,.10,3.96),(.53,0,-.04,3.08),(-.08,0,-.39,2.88),(.36,0,.40,3.48)]
   for j,(x,y,z,h) in enumerate(stems[:[5,5,4,3][level]]):
    lean=np.array([-.16+.09*j,0,.10*math.sin(j)])
    rings=[8,7,5,4][level];chain=[]
    # Distinct thin raised collars at irregular internodes. Keep top LOD light.
    ticks=[(0,1)]
    for n in range(1,rings):
     t=n/rings+.013*math.sin(n*1.9+j)
     if level<=1:ticks.extend([(t-.015,1),(t,1.18),(t+.017,1)])
     else:ticks.append((t,1.10))
    ticks.append((1,1))
    for t,bulge in ticks:
     base=np.array([x,h*t,z])+lean*t*t
     chain.append((*base,.088*(1-.45*t)*bulge))
    tube(chain,[6,5,5,4][level],[.34,.56,.19],'white')
    for k,t in enumerate([.35,.51,.68,.84,.96][:5 if level<3 else 4]):
     root=np.array([x,h*t,z])+lean*t*t;ang=j*2.399+k*2.11;dr=np.array([math.cos(ang),.13,math.sin(ang)]);tip=root+dr*(.35+.12*math.sin(k))
     tube([(*root,.035),(*tip,.009)],[4,3,3,3][level],[.28,.48,.17],'white')
     for m in range([8,6,3,2][level]):
      a=m*2.399;pos=tip+np.array([math.cos(a)*.22,.13*math.sin(a*1.6),math.sin(a)*.22])
      nor=unit([math.cos(a)*.7,.30+.42*abs(math.sin(a)),math.sin(a)*.7])
      card(pos,nor,rng.uniform(.68,.91)*[1,1.12,1.3,1.4][level],rng.uniform(-.8,.8),'bamboo',[.86,.91,.83])
  elif key=='bush':
   # Low dense live cover: no sphere; foliage remains broad in the top-down silhouette.
   for j in range([30,23,15,9][level]):
    theta=j*2.39996;z=(j+.5)/[30,23,15,9][level];r=.5*math.sqrt(z)
    offset=.14*math.sin(j*2.399+1.6);pos=[math.cos(theta)*r+offset,.18+.29*(1-z)+.06*math.sin(j*1.6),math.sin(theta)*r]
    nor=unit([math.cos(theta)*.65,.45+.4*z,math.sin(theta)*.65])
    card(pos,nor,rng.uniform(.62,.86)*[1,1.04,1.15,1.25][level],rng.uniform(-1,1),'bush',np.array([.90,.94,.86])*(.78+.22*z))
  elif key in ('grass','flower'):
   n=({'grass':[8,6,4,3],'flower':[13,10,7,4]})[key][level]
   for j in range(n):
    a=j*2.39996;rad=.05+.16*math.sqrt(j/max(1,n-1));pos=[math.cos(a)*rad,0,math.sin(a)*rad];chart=key
    if key=='flower' and j%8==1:chart='fern'
    nor=unit([math.cos(a),.12 if key=='grass' else .45,math.sin(a)])
    card(pos,nor,rng.uniform(.69,1.12)*[1,1.07,1.14,1.23][level],rng.uniform(-.22,.22),chart,(np.array([1.,1.,.98]) if key=='flower' else np.array([.93,.98,.90]))*(.83+.17*j/n),True)
  P=np.array(P);om=P.min(0);ox=P.max(0);scale=(hi-lo)/(ox-om);P=(P-om)*scale+lo;N=np.array([unit(q/scale) for q in N]);tri=np.array(I).reshape(-1,3)
  face=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]]);flip=np.sum(face*N[tri].mean(1),axis=1)<0;tri[flip]=tri[flip][:,[0,2,1]]
  off=len(Pall)//3;Pall+=P.reshape(-1).tolist();Nall+=N.reshape(-1).tolist();Call+=np.array(C).reshape(-1).tolist();UVall+=np.array(UV).reshape(-1).tolist();levels.append((tri.reshape(-1)+off).tolist())
 d={'positions':Pall,'normals':Nall,'colors':Call,'uvs':UVall,'levels':levels,'bounds':[lo.tolist(),hi.tolist()],'greenPlant':'soft'}
 (p/(key+'-soft-green-plant.json')).write_text(json.dumps(d,separators=(',',':')))
for key in ['pine','bamboo','bush','grass','flower']:create(key)
