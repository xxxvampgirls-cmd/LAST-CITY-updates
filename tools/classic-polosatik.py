"""Original LAST CITY raccoon companion. blender -b -t 4 --python classic-polosatik.py -- render"""
import bpy, sys, math, os
from mathutils import Vector, Euler
from pathlib import Path
from math import pi,sin,cos,sqrt,exp
HERE=Path(__file__).resolve().parent
DEFAULT=HERE.parent/'arena'/'classic'/'companions' if HERE.name=='tools' else HERE
OUT=Path(os.environ.get('POLOSATIK_OUT',DEFAULT))
OUT.mkdir(exist_ok=True,parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
B={'root':((0,0,0),None),'hips':((0,.33,.53),'root'),'chest':((0,-.28,.59),'hips'),
'neck':((0,-.42,.74),'chest'),'head':((0,-.55,.92),'neck'),'jaw':((0,-.71,.80),'head'),
'earL':((-.32,-.59,1.18),'head'),'earR':((.32,-.59,1.18),'head'),
'tailA':((0,.58,.526),'hips'),'tailB':((-.23,.941,.668),'tailA'),'tailC':((-.624,1.022,.832),'tailB'),
'collar':((-.113,-.60,.65),'neck')}
for side,sgn in [('L',-1),('R',1)]:
 for label,y,parent in [('F',-.37,'chest'),('H',.36,'hips')]:
  x=sgn*(.174 if label=='F' else .223)
  B[label+side+'Upper']=((x,y,.59),parent)
  B[label+side+'Lower']=((x,y+(.035 if label=='F' else -.057),.282),label+side+'Upper')
  B[label+side+'Paw']=((x,y-.065,.098),label+side+'Lower')
arm=bpy.data.armatures.new('Polosatik skeleton')
rig=bpy.data.objects.new('Polosatik rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(p,parent) in B.items():
 b=arm.edit_bones.new(name);b.head=p;b.tail=(p[0],p[1],p[2]+.15)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
P={'fur':(.49,.46,.55),'ivory':(.95,.90,.84),'chin':(.87,.82,.79),'shadow':(.34,.32,.41),'ink':(.14,.121,.19),'tip':(.25,.21,.30),'ear':(.66,.46,.55),'rose':(.82,.53,.56),
   'pink_hi':(.98,.77,.71),'amber':(.95,.52,.15),'iris':(.63,.28,.13),'pupil':(.105,.060,.085),'catch':(1,.98,.94),
   'deep_red':(.39,.05,.12),'red':(.82,.17,.24),'redlight':(.98,.27,.30),'gold':(.94,.63,.26),
   'leaf':(.42,.65,.19),'leafside':(.22,.385,.143),'leaf_hi':(.65,.79,.32),
   'whisker':(.72,.66,.68),'tongue':(.92,.43,.57),'mouth':(.166,.061,.109)}
def lin(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def paint(key,light=1):
 c=P[key] if isinstance(key,str) else key
 return tuple(lin(min(1,max(0,x*light))) for x in c)+(1,)
def blend(a,b,k):return tuple(x*(1-k)+y*k for x,y in zip(P[a],P[b]))
def sm(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
mat=bpy.data.materials.new('Polosatik • hand-painted ash fur');mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.67
vcol=mat.node_tree.nodes.new('ShaderNodeVertexColor');vcol.layer_name='Paint';mat.node_tree.links.new(vcol.outputs['Color'],bs.inputs['Base Color'])
def make(lod,q):
 V=[];F=[];C=[];W=[]
 def vertex(p,c,w):
  i=len(V);V.append(tuple(p));C.append(c);W.append({w:1} if isinstance(w,str) else w);return i
 def surface(center,dims,tilt=(0,0,0),bulge=0):
  m=Euler(tilt).to_matrix();c=Vector(center)
  def pt(theta,phi,lift=0):
   x,y,z=cos(theta)*cos(phi),sin(theta)*cos(phi),sin(phi)
   squish=1+bulge*(.23-z*z-.41*z)
   sk=Vector((x*(dims[0]*squish+lift),y*(dims[1]*squish+lift),z*(dims[2]+lift)))
   return c+m@sk,(x,y,z)
  return pt
 def ell(center,dims,key,bone,n=22,r=14,tilt=(0,0,0),bulge=0):
  n=max(6 if lod=='LOD1' else 7,round(n*q));r=max(4 if lod=='LOD1' else 5,round(r*q))
  pt=surface(center,dims,tilt,bulge);idx=len(V)
  def add(a,b):
   p,d=pt(a,b); shade=.93+.100*d[2]-.048*d[1]+.014*cos(27*d[0]+21*d[2])*cos(38*d[1])
   vertex(p,paint(key(d) if callable(key) else key,shade),bone(p) if callable(bone) else bone)
  add(0,pi/2)
  for j in range(1,r):
   for k in range(n):add(2*pi*k/n,pi/2-pi*j/r)
  end=len(V);add(0,-pi/2)
  for k in range(n):
   h=(k+1)%n;F.append((idx,idx+1+k,idx+1+h))
   for j in range(r-2):
    x=idx+1+j*n;F.append((x+k,x+n+k,x+n+h,x+h))
   F.append((end,end-n+h,end-n+k))
  return pt
 def line(points,radii,colors,weights,n=11):
  n=max(6,round(n*q));idx=len(V)
  for j,(p,radius) in enumerate(zip(points,radii)):
   p=Vector(p); w=weights[j] if isinstance(weights,list) else weights;k=colors[j] if isinstance(colors,list) else colors
   t=(Vector(points[min(j+1,len(points)-1)])-Vector(points[max(j-1,0)])).normalized()
   a=t.cross(Vector((1,0,0)))
   if a.length<.08:a=t.cross(Vector((0,1,0)))
   a.normalize();d=t.cross(a).normalized()
   dx,dy=radius if isinstance(radius,tuple) else (radius,radius)
   for h in range(n):
    z=2*pi*h/n
    tone=k(j,z) if callable(k) else k
    vertex(p+a*dx*cos(z)+d*dy*sin(z),paint(tone,.94+.083*cos(z)),w)
  for j in range(len(points)-1):
   for h in range(n):
    i=idx+j*n+h;k=idx+j*n+(h+1)%n;F.append((i,k,k+n,i+n))
  F.append(tuple(range(idx+n-1,idx-1,-1)));F.append(tuple(range(idx+(len(points)-1)*n,idx+len(points)*n)))
 def resample(points,radii,weights,res):
  # Continuous Catmull–Rom centerline and smooth skin across ring boundaries.
  def smooth(a,b,c,d,t):return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
  P=[Vector(x) for x in points];pos=[];rad=[];ws=[]
  mix=lambda a,b,t:{n:a.get(n,0)*(1-t)+b.get(n,0)*t for n in a.keys()|b.keys()}
  W=[{x:1.} if isinstance(x,str) else x for x in weights]
  for j in range(len(P)-1):
   for h in range(res):
    t=h/res;l=max(0,j-1);r=min(len(P)-1,j+2)
    pos.append(smooth(P[l],P[j],P[j+1],P[r],t));rad.append(max(.003,smooth(radii[l],radii[j],radii[j+1],radii[r],t)));ws.append(mix(W[j],W[j+1],t))
  return pos+[P[-1]],rad+[radii[-1]],ws+[W[-1]]
 def stripe(fn,curve,width,bone,steps=15):
  i=len(V);steps=max(10,round(steps*q))
  for n in range(steps+1):
   t=n/steps;(theta,phi)=curve(t);fade=sin(pi*(.03+.94*t))**.78
   da,dp=width
   for side in (-1,0,1):
    p,_=fn(theta+side*fade*da,phi+side*fade*dp,.0043)
    vertex(p,paint('ink' if side==0 else 'tip'),bone(p) if callable(bone) else bone)
  for z in range(steps):
   a=i+z*3
   for x in (0,1):F.append((a+x,a+3+x,a+4+x,a+1+x))
 # Low, rounded shoulder line and larger rear haunches: the raccoon has
 # its own silhouette and weight transfer, not a recoloured tiger.
 def coat(d):
  dorsal=sm(.05,.93,d[2])*.44
  return blend('fur','shadow',dorsal) if d[2]>0 else blend('fur','chin',.78*sm(.02,.84,-d[2]))
 def spine(p):
  k=1-sm(-.38,.48,p.y)
  return {'hips':1-k,'chest':k}
 ell((0,.108,.518),(.336,.571,.286),coat,spine,39,24,bulge=.24)
 ell((0,-.353,.594),(.265,.246,.298),'chin','neck',30,20,tilt=(-.18,0,0),bulge=.29)
 # Fur scallops echo the white cheeks and cut the rigid outline at the neck.
 for sg in (-1,1):
  for j in range(3):
   ell((sg*(.18+.035*j),-.383+.013*j,.666-.056*j),(.094,.106,.092),'ivory','neck',15,9,tilt=(0,sg*.40,sg*.25),bulge=.35)
 for side,sign in [('L',-1),('R',1)]:
  for code,y in [('F',-.37),('H',.36)]:
   x=sign*(.174 if code=='F' else .223);u=code+side+'Upper';l=code+side+'Lower';p=code+side+'Paw'
   po=[(x*.91,y,.611),(x,y,.52),(x*1.07,y-.01,.42),(x*1.06,y-.03,.31),(x*1.01,y-.054,.19),(x,y-.069,.10),(x,y-.076,.060)]
   rr=[.080,.145 if code=='H' else .097,.131 if code=='H' else .092,.077,.063,.056,.029]
   lp,lr,lw=resample(po,rr,[u,u,{u:.87,l:.13},{u:.40,l:.60},l,{l:.38,p:.62},p],4 if lod=='LOD0' else 2)
   def boot(j,phi):
    t=j/(len(lp)-1)
    return blend('fur','ink',sm(.40,.83,t)*(.93+.07*cos(phi)))
   line(lp,lr,boot,lw,15)
   ell((x,y-.112,.083),(.098,.143,.078),'ink',p,23,13,bulge=.22)
   for j in range(5):
    ell((x+(j-2)*.032,y-.202-.014*(1-abs(j-2)*.4),.049),(.025,.046,.032),'tip',p,13,8)
   ell((x,y-.131,.015),(.058,.072,.013),'ear',p,12,7)
 # Broad, brush-like ringed tail laid sideways; staggered alternating stripes
 # are continuous vertex paint on smoothly blended tail sections.
 po=[(0,.581,.526),(-.057,.71,.545),(-.123,.827,.598),(-.230,.941,.668),(-.366,1.023,.740),(-.50,1.045,.795),(-.624,1.022,.832),(-.731,.965,.858),(-.818,.895,.858),(-.874,.827,.840)]
 tr=[.130,.186,.201,.200,.194,.180,.150,.109,.066,.012]
 tp,rr,tw=resample(po,tr,['tailA','tailA',{'tailA':.70,'tailB':.30},{'tailA':.18,'tailB':.82},'tailB',{'tailB':.61,'tailC':.39},{'tailB':.19,'tailC':.81},'tailC','tailC','tailC'],4 if lod=='LOD0' else 3)
 def bands(j,a):
  t=j/(len(tp)-1);v=t+.012*cos(a*2+.36)+.007*cos(a*4+12*t)
  level=(1+cos((v-.08)*2*pi*4.8))*.5
  return blend('chin','ink',max(sm(.23,.72,level),sm(.91,1,t)))
 line(tp,rr,bands,tw,18)
 # Plump reverse-teardrop head with a cheek ruff and a continuous black eye mask.
 cap=ell((0,-.598,.974),(.393,.347,.326),coat,'head',46,28,bulge=.43)
 ell((0,-.758,1.054),(.268,.211,.208),'fur','head',31,19,bulge=.13)
 for sg,side in [(-1,'L'),(1,'R')]:
  b='ear'+side
  ell((sg*.333,-.567,1.204),(.137,.091,.147),'ink',b,23,15,tilt=(.10,sg*.34,0),bulge=.26)
  ell((sg*.347,-.633,1.208),(.105,.042,.113),'chin',b,20,13,tilt=(.10,sg*.34,0),bulge=.19)
  ell((sg*.358,-.662,1.207),(.063,.020,.073),'ear',b,17,10,tilt=(.12,sg*.34,0))
  for k in range(3):
   ell((sg*(.249+.047*k),-.789+.030*k,.894-.037*k),(.144-.017*k,.136-.015*k,.108-.013*k),'ivory','head',22,13,tilt=(.13,sg*.24,sg*.25),bulge=.25)
  x=sg*.151
  ell((sg*.166,-.838,1.072),(.176,.101,.139),'ivory','head',29,18,tilt=(.15,-sg*.23,sg*.09),bulge=.21)
  ell((sg*.175,-.897,1.001),(.202,.089,.115),'ink','head',33,20,tilt=(.16,sg*.27,sg*.31),bulge=.24)
  ell((x,-.946,1.024),(.108,.044,.098),'tip','head',24,16,tilt=(.13,sg*.27,sg*.13))
  ell((x,-.972,1.023),(.094,.038,.087),'ivory','head',24,16,tilt=(.10,sg*.22,.10))
  ell((x-sg*.012,-.996,1.022),(.074,.030,.074),'iris','head',22,14)
  ell((x-sg*.012,-1.019,1.013),(.058,.012,.055),'amber','head',22,13)
  ell((x-sg*.014,-1.027,1.025),(.046,.013,.057),'pupil','head',21,13)
  ell((x-sg*.014-.018,-1.037,1.047),(.021,.007,.021),'catch','head',11,8)
  ell((x-sg*.012+.020,-1.035,1.004),(.008,.005,.009),'pink_hi','head',10,6)
  if lod=='LOD0':
   for j in range(3):ell((sg*(.132+.027*j),-.981+.014*j,.879-.010*(j%2)),(.005,.005,.006),'whisker','head',10,6)
   for j in range(2):line([(sg*.167,-.965,.868-j*.025),(sg*.257,-.986,.869-j*.03),(sg*.325,-.963,.878-j*.048)],[.0032,.0031,.0009],'whisker','head',7)
 # A short tapered muzzle and upturned mouth. Nose apex and jaw are separate.
 ell((0,-.874,.868),(.194,.174,.109),'ivory','head',31,20,bulge=.30)
 ell((0,-.988,.876),(.068,.049,.043),'ink','head',23,15,bulge=-.35)
 ell((-.018,-1.026,.897),(.022,.006,.009),'pink_hi','head',12,8)
 ell((0,-.955,.803),(.084,.058,.038),'mouth','jaw',22,12)
 ell((0,-.993,.798),(.038,.017,.015),'tongue','jaw',16,9)
 ell((0,-.905,.774),(.122,.116,.052),'chin','jaw',22,13)
 # A red knotted bandana with stitched piping and a mark of warm brass.
 path=[(.224*cos(i*2*pi/36),-.446+.170*sin(i*2*pi/36),.666+.038*sin(i*2*pi/36)) for i in range(37)]
 line(path,[(.023,.045)]*37,'red','neck',11)
 line([(x,y,z-.027) for x,y,z in path],[.008]*37,'deep_red','neck',9)
 ell((-.112,-.620,.628),(.061,.034,.056),'redlight','neck',20,12,tilt=(-.04,.12,.11))
 ell((-.071,-.609,.562),(.047,.028,.081),'red','neck',18,11,tilt=(.20,-.42,-.11),bulge=.24)
 ell((-.163,-.602,.554),(.048,.026,.078),'deep_red','neck',18,11,tilt=(.15,.47,.14),bulge=.29)
 ell((-.111,-.647,.624),(.018,.010,.019),'gold','neck',12,8)
 # Fresh leaf sprig at the brow; shaped leaves, asymmetric stroke and veins.
 branch=[(.155,-.771,1.248),(.206,-.749,1.286),(.255,-.723,1.310)]
 line(branch,[.012,.009,.005],'leafside','head',9)
 for j,(sx,sz,angle) in enumerate([(.174,1.313,-.44),(.236,1.322,.68),(.269,1.283,1.18)]):
  ell((sx,-.756+.015*j,sz),(.035,.022,.075),'leaf','head',20,13,tilt=(.45,angle,.26),bulge=-.24)
  ell((sx+.010,-.776+.015*j,sz+.016),(.012,.008,.048),'leaf_hi','head',13,9,tilt=(.45,angle,.26),bulge=-.29)
 mesh=bpy.data.meshes.new('polosatik_'+lod);mesh.from_pydata(V,[],F);mesh.update()
 ob=bpy.data.objects.new(mesh.name,mesh);scene.collection.objects.link(ob);ob.parent=rig;mesh.materials.append(mat)
 # Normalize weights explicitly so transitioning geometry stays correctly bound.
 for name in B: ob.vertex_groups.new(name=name)
 assignments={name:[] for name in B}
 color=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT');mesh.color_attributes.active_color=color
 for i,col in enumerate(C):
  color.data[i].color=col
  for name,weight in W[i].items():
   if weight>0:assignments[name].append((i,weight))
 for name,items in assignments.items():
  group=ob.vertex_groups[name]
  rigid=[i for i,w in items if w==1.]
  if rigid:group.add(rigid,1,'REPLACE')
  for i,w in items:
   if w<1.:group.add([i],w,'REPLACE')
 for f in mesh.polygons:f.use_smooth=True
 m=ob.modifiers.new('Skin','ARMATURE');m.object=rig
 return ob
high=make('LOD0',.57);low=make('LOD1',.27)

rig.animation_data_create()
bones={p.name:p for p in rig.pose.bones}
for p in bones.values():p.rotation_mode='QUATERNION'
rests={n:b.bone.matrix_local.to_quaternion() for n,b in bones.items()}
soles=[(next(iter(v.groups)).group,v.co.copy()) for v in low.data.vertices if v.co.z<.065 and len(v.groups)==1]
assert soles
clip_frames={'idle':104,'idle_alt':92,'walk':35,'run':30,'jump':31,'attack':25,'assist':52,'greet':68,'wash':94,'sit':75,'sleep':110,'sniff':74}
limbs=['FL','FR','HL','HR']
def pose(name,u):
 t=2*pi*u;s=sin(t);c=cos(t);wave=sin(pi*u);pleat=sm(0,.18,u)*(1-sm(.75,1,u))
 R={};L={}
 def r(n,x=0,y=0,z=0):R[n]=(x,y,z)
 def l(n,z=0,y=0,x=0):L[n]=(x,y,z)
 def paws(span=1, bend=.10):
  for label in limbs:
   sign=-1 if label.endswith('L') else 1
   r(label+'Upper',(-.11 if label[0]=='F' else .14)*span,sign*.05*span)
   r(label+'Lower',bend*span)
   r(label+'Paw',-.12*span)
 r('tailA',.055*s,0,.086*c);r('tailB',.08*sin(t-.47),.055*s,.16*cos(t-.61));r('tailC',.124*sin(t-.80),.073*s,.20*cos(t-.95))
 r('head',.030*s,.025*c,.046*s)
 r('neck',.024*c,0,-.022*s);r('chest',.016*s,.024*c)
 r('collar',.13*s,.10*c,.04*s)
 r('earL',.045*sin(t*2),.07*sin(t*3)*wave);r('earR',-.036*c,-.065*sin(t*3+.4)*wave)
 if name in ('walk','run'):
  run=name=='run'; stride=.28 if run else .16
  phases=([.16,0,.53,.39] if run else [0,.49,.75,.24])
  l('root',(.018 if run else .005)*(1+cos(t*2)))
  r('hips',.064*cos(t) if run else .03*c,-.036*s,.05*c)
  r('chest',-.092*cos(t) if run else -.016*c,.041*s,-.05*c)
  r('head',.052*cos(t+.8),-.021*s,.022*s)
  for label,offset in zip(limbs,phases):
   w=(u+offset)%1;side=-1 if label.endswith('L') else 1
   stance=.53 if run else .67;on=w<=stance
   if on:
    p=w/stance; excursion=1-2*p;lift=0
   else:
    p=(w-stance)/(1-stance);excursion=-cos(pi*p);lift=sin(pi*p)
   r(label+'Upper',-stride*excursion,side*.025*lift)
   r(label+'Lower',(.30 if label[0]=='F' else -.33)*lift)
   l(label+'Lower',(.033 if run else .024)*lift)
   r(label+'Paw',.19*excursion-.09*lift)
   l(label+'Paw',(.090 if run else .051)*lift)
  r('collar',.23*c,.16*s)
 elif name=='idle_alt':
  r('head',-.040-.07*wave,.09*s,.32*s*wave);r('earL',.17*sin(3*t)*wave);r('earR',-.15*sin(2*t)*wave)
 elif name=='greet':
  # Raccoon nose-bow, ears perk up, short in-place tail rattle.
  r('head',-.23*pleat,.035*s,.21*pleat);r('neck',.095*pleat)
  r('earL',.14*pleat,.21*pleat);r('earR',.15*pleat,-.21*pleat)
  r('tailA',.12*pleat,0,.12*sin(3*t)*pleat);r('tailB',.14*pleat,.05*s,.29*sin(3*t)*pleat)
  r('tailC',.16*s,.10*c,.43*sin(3*t-.5)*pleat)
  r('jaw',-.14*pleat)
 elif name=='wash':
  # Both forepaws rub in alternating half-circles in front of the muzzle.
  f=pleat;l('hips',-.11*f);r('hips',.14*f);r('chest',-.06*f)
  for label,side in [('FL',-1),('FR',1)]:
   r(label+'Upper',-.39*f,side*(.30+.08*sin(3*t))*f,-side*.12*f)
   r(label+'Lower',(.73+.16*cos(3*t+side))*f);r(label+'Paw',(-.57+.20*sin(3*t))*f)
   l(label+'Upper',.04*f);r('HLUpper',.38*f);r('HRUpper',.38*f)
   r('HLLower',-.30*f);r('HRLower',-.30*f)
  r('head',-.28*f,.04*s,.09*sin(2*t)*f);r('tailB',.12*f,.10*c,.19*s)
 elif name=='sniff':
  depth=.72*pleat
  r('chest',-.27*depth);r('neck',-.31*depth);r('head',-.34*depth,.05*s,.075*sin(t*3)*depth)
  l('chest',-.05*depth,-.04*depth)
  for label in ['FL','FR']:
   r(label+'Upper',-.31*depth);r(label+'Lower',.32*depth);l(label+'Paw',.05*depth,-.05*depth)
  r('tailA',.19*depth,0,.09*s)
 elif name in ('sit','sleep'):
  f=pleat
  l('hips',(-.14 if name=='sit' else -.20)*f)
  r('hips',.16*f);r('chest',-.26*f if name=='sleep' else .06*f)
  r('neck',-.16*f if name=='sleep' else .04*f);r('head',-.34*f if name=='sleep' else .07*f)
  for label in ['HL','HR']:
   r(label+'Upper',.52*f);r(label+'Lower',-.51*f);l(label+'Paw',.055*f,-.12*f)
  for label in ['FL','FR']:
   r(label+'Upper',-.32*f if name=='sleep' else .13*f)
   r(label+'Lower',.31*f if name=='sleep' else -.18*f)
  r('tailB',-.15*f,0,.32*f);r('tailC',-.24*f,0,.36*f)
 elif name in ('jump','attack'):
  f=pleat
  arc=max(0,sin(pi*(u-.16)/.84)) if u>.16 else -.05*sin(pi*u/.16)
  l('root',(.25 if name=='jump' else .11)*arc)
  paws(f,.32);r('hips',.21*sin(t)*f);r('chest',-.28*sin(t)*f);r('head',.24*sin(t)*f)
  if name=='attack':
   r('FLUpper',-.77*f,.13*f);r('FLLower',.47*f);r('FLPaw',-.62*f);r('jaw',-.33*f)
  else:
   r('FLUpper',-.48*f);r('FRUpper',-.42*f);r('HLUpper',.58*f);r('HRUpper',.48*f)
 elif name=='assist':
  r('chest',-.06*pleat,-.07*s);r('neck',-.16*pleat);r('head',.07*c,.10*s,.29*s*wave)
  r('earL',.18*pleat,0,.19*pleat);r('earR',.17*pleat,0,-.19*pleat)
 return R,L
audit={}
for name,frames in clip_frames.items():
 action=bpy.data.actions.new(name);rig.animation_data.action=action
 min_z=100;max_z=-100
 for f in range(1,frames+1):
  R,L=pose(name,(f-1)/(frames-1))
  for n,b in bones.items():
   quat=rests[n];b.rotation_quaternion=quat.inverted()@Euler(R.get(n,(0,0,0))).to_quaternion()@quat
   b.location=quat.inverted()@Vector(L.get(n,(0,0,0)))
  bpy.context.view_layer.update()
  tf={n:b.matrix@b.bone.matrix_local.inverted() for n,b in bones.items()}
  floor=min((tf[low.vertex_groups[i].name]@p).z for i,p in soles);delta=max(0,.005-floor)
  bones['root'].location+=rests['root'].inverted()@Vector((0,0,delta))
  min_z=min(min_z,floor+delta);max_z=max(max_z,floor+delta)
  for b in bones.values():
   b.keyframe_insert(data_path='rotation_quaternion',frame=f,group=b.name);b.keyframe_insert(data_path='location',frame=f,group=b.name)
 audit[name]=(round(min_z,4),round(max_z,4))
 rig.animation_data.action=None
 t=rig.animation_data.nla_tracks.new();t.name=name;t.strips.new(name,1,action);t.mute=True
for b in bones.values():b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
for t in rig.animation_data.nla_tracks:t.mute=False
scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for ob in (rig,high,low):ob.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(OUT/'polosatik.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_skins=True,export_yup=True,export_apply=False)
print('PAW FLOOR',audit)
if 'audit' in sys.argv:
 import json
 for t in rig.animation_data.nla_tracks:t.mute=True
 results={}
 for name,frames in clip_frames.items():
  rig.animation_data.action=bpy.data.actions[name]
  lowest=10.; highest=0.; sampling=list(range(1,frames+1,3))
  if sampling[-1]!=frames:sampling.append(frames)
  for f in sampling:
   scene.frame_set(f)
   deps=bpy.context.evaluated_depsgraph_get()
   ob=low.evaluated_get(deps);me=ob.to_mesh()
   zs=[(ob.matrix_world@v.co).z for v in me.vertices]
   assert all(math.isfinite(z) for z in zs),(name,f)
   lowest=min(lowest,min(zs));highest=max(highest,max(zs));ob.to_mesh_clear()
  assert lowest>-.012,(name,lowest)
  results[name]={'samples':len(sampling),'ground':round(lowest,5),'height':round(highest,5)}
 print('EVALUATED_SKIN',json.dumps(results))
if 'render' in sys.argv:
 for t in rig.animation_data.nla_tracks:t.mute=True
 rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1);low.hide_render=True
 def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
 def lamp(name,loc,power,size,color):
  d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
  o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,(0,0,.74))
 lamp('Apricot key',(2,-4,5),240,3,(1,.90,.83));lamp('Lilac fill',(-3,-2,2.8),150,3,(.81,.86,1));lamp('Rose rim',(2.3,3,3.9),310,2.6,(1,.64,.76))
 d=bpy.data.cameras.new('Portrait');cam=bpy.data.objects.new('Portrait',d);scene.collection.objects.link(cam)
 scene.camera=cam;d.type='ORTHO';d.ortho_scale=2.48
 scene.render.engine='CYCLES';scene.cycles.samples=26;scene.cycles.use_denoising=False
 scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.45
 scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
 for idx,(pos,dim) in enumerate([((-2.8,-5.75,2.15),(448,374)),((0,-5,2.0),(320,320)),((5,0,2.05),(320,320)),((2,5,2.35),(320,320)),((-4.6,1,2.10),(320,320))]):
  cam.location=pos;point(cam,(0,.015,.72));scene.render.resolution_x,scene.render.resolution_y=dim
  scene.render.filepath=str(OUT/('polosatik-portrait.png' if idx==0 else 'polosatik-angle-'+str(idx)+'.png'))
  bpy.ops.render.render(write_still=True)
