"""Four distinct branch architectures with compact, ground-contact roots.
No opaque leaf volumes; only true alpha botanical cards and solid woody tubes."""
import json,math,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
charts=json.loads((p/'rounded-foliage-atlas.json').read_text())
def unit(v):return np.array(v)/(np.linalg.norm(v)+1e-9)
def interp(chain,t):
 a=np.array(chain,float);f=t*(len(a)-1);i=min(int(f),len(a)-2);u=f-i;p0=a[max(0,i-1)];p1=a[i];p2=a[i+1];p3=a[min(len(a)-1,i+2)]
 return .5*(2*p1+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u)
def design(key):
 # x,y,z,r trunk curve and explicit crown group centers, spread/vertical depth.
 if key=='sakura-airy':
  trunk=[(-.08,.03,0,.38),(-.08,.28,.02,.34),(.04,.72,.07,.27),(.19,1.25,.08,.23),(.05,1.75,-.08,.18),(-.19,2.23,-.15,.13),(-.35,2.81,-.12,.07),(-.42,3.30,-.17,.02)]
  rings=[(1.84,1.35,3,.52,.32,.20),(2.36,1.54,4,.55,.35,.92),(2.96,.95,4,.51,.37,.12),(3.52,.45,2,.43,.29,.75)]
 elif key=='sakura-rich':
  trunk=[(.05,.04,-.05,.43),(.06,.22,-.06,.36),(-.09,.56,.04,.30),(-.22,1.03,.11,.25),(-.12,1.49,.11,.18),(.21,1.95,.05,.13),(.44,2.55,-.10,.08),(.40,3.14,-.13,.016)]
  # Rounded, genuinely deep crown: low skirt, middle shoulders, upper dome.
  rings=[(1.75,1.03,4,.64,.59,.30),(2.43,1.42,5,.64,.61,1.05),(3.12,.95,4,.66,.58,.52),(3.69,.37,2,.51,.44,.02)]
 elif key=='maple-airy':
  trunk=[(.03,.04,.03,.30),(.04,.24,.02,.26),(.10,.74,-.08,.22),(.17,1.35,-.12,.16),(.05,1.97,-.08,.13),(-.13,2.58,.02,.10),(-.08,3.22,.08,.055),(.06,3.91,.10,.012)]
  # Tall upright leader with alternating smaller tiers, not a Sakura Y split.
  rings=[(1.68,1.18,3,.45,.38,.7),(2.25,1.32,4,.48,.42,.10),(2.87,.87,3,.40,.38,1.23),(3.46,.56,3,.36,.40,.35),(3.92,.11,1,.34,.27,0)]
 else:
  trunk=[(-.26,.03,.04,.36),(-.16,.25,.06,.32),(.06,.65,.12,.28),(.28,1.05,.06,.23),(.49,1.55,-.12,.17),(.39,1.99,-.21,.12),(.13,2.56,-.14,.07),(-.12,3.37,.02,.015)]
  # Slanting spreading maple with asymmetrical stacked lateral lobes.
  rings=[(1.83,1.22,4,.61,.43,1.30),(2.44,1.47,4,.66,.48,.0),(3.08,.93,4,.54,.46,.85),(3.58,.43,2,.47,.36,.20)]
 centers=[]
 for k,(y,R,n,w,h,phase) in enumerate(rings):
  for j in range(n):
   a=2*math.pi*j/n+phase;irr=1+.13*math.sin(j*2.4+k*.8)
   yj=y+.17*math.sin(j*2.17+k*.9);x=R*irr*math.cos(a);z=R*irr*math.sin(a)
   if key=='maple-rich':x+=.24+.17*math.sin(k*1.1);z*=.83
   elif key=='maple-airy':x+=.08*math.sin(k)
   elif key=='sakura-airy':z*=.88;x-=.16*math.sin(k)
   c=np.array([x,yj,z]);rad=np.array([w*(.91+.15*math.sin(j+1)),h,w*(.90+.13*math.cos(j+1))])
   # Main branch originates at alternating trunk heights, then curves to a
   # secondary twig under cluster. Apex is attached directly to leader.
   t=np.clip((yj-.91)/trunk[-1][1],.29,.89);q=interp(trunk,t);root=q[:3]
   if k==0:t=np.clip(t-.10,.16,.45);q=interp(trunk,t);root=q[:3]
   end=c-np.array([0,rad[1]*.40,0]);mid1=root*.62+end*.38;mid1[1]-=.18;mid2=root*.22+end*.78;mid2[1]-=.055;perp=unit(np.cross(end-root,[0,1,0]));mid1+=perp*.12*math.sin(j*1.9+k);mid2-=perp*.09*math.cos(j*1.2+k)
   r0=.091 if key.startswith('maple') else .11;r0*=1-.18*k
   branch=[(*root,r0),(*mid1,r0*.72),(*mid2,r0*.38),(*end,.018)]
   centers.append((c,rad,branch))
 return trunk,centers
def sculpt(key):
 species=key.split('-')[0];chart=charts[key];lo,hi=np.array(json.loads((p/(species+'-tiered.json')).read_text())['bounds'])
 trunk,groups=design(key);allP=[];allN=[];allC=[];allUV=[];levels=[];rich=key.endswith('rich')
 for l,(radial,rings,brad,brings,ncards) in enumerate([(8,12,5,4,25),(7,9,5,3,20),(6,7,4,2,14),(5,5,3,1,8)]):
  P=[];N=[];C=[];UV=[];I=[];rng=np.random.default_rng(628+['sakura-airy','sakura-rich','maple-airy','maple-rich'].index(key))
  def add(pos,n,col,uv):
   i=len(P);P.append(np.asarray(pos));N.append(unit(n));C.append(np.clip(col,0,1));UV.append(uv);return i
  def tube(chain,nr,nseg,phase=0,isroot=False):
   rows=[]
   for j in range(nr+1):
    t=j/nr;q=interp(chain,t);a=interp(chain,max(0,t-.008));b=interp(chain,min(1,t+.008));tan=unit(b[:3]-a[:3]);u=unit(np.cross(tan,[0,0,1]));u=unit(np.cross(tan,[1,0,0])) if np.linalg.norm(u)<.4 else u;v=unit(np.cross(tan,u));row=[]
    for k in range(nseg+1):
     ang=2*math.pi*k/nseg+phase+.08*t;n=unit(u*math.cos(ang)+v*math.sin(ang));r=max(.008,q[3])*(1+.05*math.sin(ang*4+2*t));pos=q[:3]+r*n;pos[1]=max(0,pos[1]);tone=.77+.18*max(0,n[1])+.035*math.cos(ang*3)
     bark=np.array([.46,.30,.19] if species=='sakura' else [.43,.29,.20])*tone
     row.append(add(pos,n,bark,(.02+.46*k/nseg,.015+.47*t)))
    rows.append(row)
   for j in range(nr):
    for k in range(nseg):
     a,b=rows[j][k:k+2];c,d=rows[j+1][k:k+2];I.extend([a,b,c,b,d,c])
   # Rounded, closed terminal rings, root endings face ground and are short.
   if isroot:
    end=np.mean([P[i] for i in rows[-1][:-1]],axis=0);c0=add(end,[0,-1,0],[.30,.19,.12],(.25,.48))
    for k in range(nseg):I.extend([rows[-1][k],rows[-1][k+1],c0])
  base=np.array(trunk[0][:3])
  for j in range([5,4,4,3][l]):
   a=j*2.399+.36;dr=np.array([math.cos(a),0,math.sin(a)]);dr2=np.array([math.cos(a+.23),0,math.sin(a+.23)]);length=.44+.14*math.sin(j*2.5)
   q=base+dr*.20;q[1]=.16;v=base+dr2*length*.68;v[1]=.085;end=base+dr2*length;end[1]=.009;start=base.copy();start[1]=.23
   tube([(*start,.22),(*q,.19),(*v,.11),(*end,.035)],max(2,brings-1),max(3,brad-1),j*.37,True)
  tube(trunk,rings,radial,.42)
  for qi,(center,rad,branch) in enumerate(groups):
   # Draw a woody branch under each foliage group, except tiny top clusters.
   tube(branch,brings,brad,qi*.54)
   if l<=1:
    # Subordinate forks emerge near terminal tips, never sky-floating.
    root=np.array(branch[-2][:3]);end=np.array(branch[-1][:3]);axis=unit(end-root);side=unit(np.cross(axis,[0,1,0]))
    for m in (-1,1):
     # Retain two woody sprays but elongate/asymmetrically turn their tips.
     dest=end+side*m*rad[0]*(.73+.10*math.sin(qi+m))+np.array([0,rad[1]*(.35+.12*m),0])+axis*.08;mid=.43*root+.57*dest
     tube([(*root,.04),(*mid,.023),(*dest,.008)],1,3,qi*.4+m)
   for n in range(ncards+(2 if rich and l<2 else 0)):
    nn=ncards+(2 if rich and l<2 else 0);y=1-2*((n+.5)/nn);theta=n*2.399963+qi*1.37;rr=math.sqrt(max(0,1-y*y));D=np.array([rr*math.cos(theta),y,rr*math.sin(theta)])
    # Three irregular sprays, linked by foliage along terminal branch instead
    # of uniform enclosing cushion. No new cards, atlas or batches.
    r0=np.array(branch[-2][:3]);end=np.array(branch[-1][:3]);axis=unit(end-r0);side=unit(np.cross(axis,[0,1,0]))
    q=n%5
    if q==0:
     t=.45+.50*rng.random()
     anchor=(1-t)*r0+t*end+np.array([0,rad[1]*.45,0])
     pos=anchor+D*rad*(.26+.20*rng.random())
    else:
     off=side*rad[0]*([-0.68,.55,.12,-.39][q-1]) + axis*rad[0]*([.03,.29,.39,-.17][q-1]) + np.array([0,rad[1]*([.24,.31,.51,-.13][q-1]),0])
     if species=='maple':off*=.92
     pos=center+off+D*rad*(.40+.34*rng.random())
    pos[1]+=rad[1]*.06*math.sin(qi*3+n*.91)
    norm=unit([D[0]*(.77+.12*math.sin(n)),.16+.66*abs(D[1])*((n%3+1)/3),D[2]*.79]);norm=unit(norm+rng.normal(0,.17,3));u=unit(np.cross(norm,[0,1,0]));u=unit(np.cross(norm,[1,0,0])) if np.linalg.norm(u)<.4 else u;v=unit(np.cross(norm,u));ang=rng.uniform(-math.pi,math.pi);u2=u*math.cos(ang)+v*math.sin(ang);v2=-u*math.sin(ang)+v*math.cos(ang)
    w=rng.uniform(.41,.65)*(1.06 if rich else .98)*[1.,1.10,1.34,1.65][l]*(.78 if q==0 else 1.);h=w/chart['aspect'];a,b,c,d=chart['uv']
    shade=.80+.20*max(0,(D[1]+1)/2)
    col=(np.array([1.,.94,.96]) if species=='sakura' else np.array([.99,.86,.76]))*shade*(.93+.07*rng.random())
    q=[pos-u2*w*.5-v2*h*.5,pos+u2*w*.5-v2*h*.5,pos+u2*w*.5+v2*h*.5,pos-u2*w*.5+v2*h*.5];uv=[(a,b),(c,b),(c,d),(a,d)]
    if n%2:uv=[uv[1],uv[0],uv[3],uv[2]]
    ids=[add(pt,norm,col,t) for pt,t in zip(q,uv)];A,B,C0,D0=ids;I.extend([A,B,C0,A,C0,D0])
  P=np.array(P);mn=P.min(0);mx=P.max(0);scale=(hi-lo)/(mx-mn);P=(P-mn)*scale+lo;N=np.array([unit(q/scale) for q in N])
  tri=np.array(I).reshape(-1,3);face=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]]);area=np.linalg.norm(face,axis=1);tri=tri[area>1e-10];face=face[area>1e-10]
  flip=(face*N[tri].mean(1)).sum(1)<0;tri[flip]=tri[flip][:,[0,2,1]];off=len(allP)//3;allP+=P.reshape(-1).tolist();allN+=N.reshape(-1).tolist();allC+=np.array(C).reshape(-1).tolist();allUV+=np.array(UV).reshape(-1).tolist();levels.append((tri.reshape(-1)+off).tolist())
 d={'positions':allP,'normals':allN,'colors':allC,'uvs':allUV,'levels':levels,'bounds':[lo.tolist(),hi.tolist()],'fringeCards':'spray-canopy-'+key}
 (p/(key+'-spray-canopy.json')).write_text(json.dumps(d,separators=(',',':')))
for key in ['sakura-rich','maple-airy']:sculpt(key)
