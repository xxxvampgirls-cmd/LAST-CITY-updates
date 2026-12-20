"""Original LAST CITY white tiger cub. blender -b -t 4 --python classic-tigritsa.py -- render"""
import bpy, sys, math, os
from mathutils import Vector, Euler
from pathlib import Path
from math import pi,sin,cos,sqrt,exp
HERE=Path(__file__).resolve().parent
DEFAULT=HERE.parent/'arena'/'classic'/'companions' if HERE.name=='tools' else HERE
OUT=Path(os.environ.get('TIGRITSA_OUT',DEFAULT))
OUT.mkdir(exist_ok=True,parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
B={'root':((0,0,0),None),'hips':((0,.36,.58),'root'),'chest':((0,-.28,.68),'hips'),
'neck':((0,-.42,.80),'chest'),'head':((0,-.55,.97),'neck'),'jaw':((0,-.71,.77),'head'),
'earL':((-.32,-.59,1.23),'head'),'earR':((.32,-.59,1.23),'head'),
'tailA':((0,.62,.60),'hips'),'tailB':((-.09,.92,.67),'tailA'),'tailC':((-.29,1.15,.92),'tailB'),
'bell':((0,-.66,.69),'neck')}
for side,sgn in [('L',-1),('R',1)]:
 for label,y,parent in [('F',-.37,'chest'),('H',.36,'hips')]:
  x=sgn*(.192 if label=='F' else .224)
  B[label+side+'Upper']=((x,y,.59),parent)
  B[label+side+'Lower']=((x,y+(.035 if label=='F' else -.057),.282),label+side+'Upper')
  B[label+side+'Paw']=((x,y-.065,.098),label+side+'Lower')
arm=bpy.data.armatures.new('Tigritsa skeleton')
rig=bpy.data.objects.new('Tigritsa rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(p,parent) in B.items():
 b=arm.edit_bones.new(name);b.head=p;b.tail=(p[0],p[1],p[2]+.15)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
P={'fur':(.89,.85,.95),'ivory':(.99,.95,1.),'chin':(.97,.91,.97),'shadow':(.69,.62,.80),'ink':(.18,.14,.24),'tip':(.27,.21,.36),'ear':(.86,.50,.68),'rose':(.95,.61,.77),
   'magenta':(.84,.20,.47),'pink':(.98,.44,.70),'pink_hi':(1,.71,.85),'gold':(.92,.58,.19),'gold_lit':(1,.82,.43),'brass':(.54,.27,.10),'red':(.71,.12,.24),
   'deep_red':(.31,.054,.13),'tongue':(.97,.42,.59),'mouth':(.20,.072,.12),'pupil':(.10,.048,.18),'iris_dark':(.37,.11,.60),'iris':(.77,.36,.90),'iris_lit':(.98,.55,.99),
   'whisker':(.69,.59,.77),'catch':(1,.99,1.)}
def lin(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def paint(key,light=1):
 c=P[key] if isinstance(key,str) else key
 return tuple(lin(min(1,max(0,x*light))) for x in c)+(1,)
def blend(a,b,k):return tuple(x*(1-k)+y*k for x,y in zip(P[a],P[b]))
def sm(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
mat=bpy.data.materials.new('Tigritsa • hand-painted lilac fur');mat.use_nodes=True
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
 # Slightly pear-shaped body, with smooth spine weights through the ribcage.
 def coat(d):
  return blend('fur','ivory',.68*sm(.12,.88,-d[2])) if d[2]<-.12 else blend('fur','shadow',.31*sm(.04,1,d[2]))
 def spine(p):
  k=1-sm(-.36,.47,p.y)
  return {'hips':1-k,'chest':k}
 body=ell((0,.035,.60),(.291,.634,.278),coat,spine,38,23,bulge=.16)
 ell((0,-.425,.685),(.24,.248,.27),'ivory','neck',29,19,tilt=(-.20,0,0),bulge=.14)
 for side in (-1,1):
  for j,offset in enumerate((-.65,-.23,.19,.61)):
   angle=offset if side==1 else pi-offset
   stripe(body,lambda t,a=angle,j=j:(a+side*(.105*sin(pi*t)-.085*t),.99-(1.23+.13*(j%2))*t),(.053+.004*j,.009),spine,19)
 # Four separate upper/lower/paw joints. Smooth knee weights, broad cushioned feet.
 for side,sign in [('L',-1),('R',1)]:
  for code,y in [('F',-.37),('H',.36)]:
   x=sign*(.192 if code=='F' else .222);u=code+side+'Upper';l=code+side+'Lower';p=code+side+'Paw'
   ys=1 if code=='F' else -1
   points=[(x*.89,y,.646),(x,y,.55),(x*1.06,y+ys*.025,.435),(x*1.06,y+ys*.05,.325),(x*1.01,y,.22),(x,y-.034,.129),(x,y-.065,.072)]
   rr=[.078,.129 if code=='H' else .110,.111 if code=='H' else .091,.083,.075,.070,.031]
   lp,lr,lw=resample(points,rr,[u,u,{u:.87,l:.13},{u:.28,l:.72},l,{l:.38,p:.62},p],4 if lod=='LOD0' else 2)
   def sleeve(j,phi):
    t=j/(len(lp)-1)
    stripe=max(exp(-((t-center+.019*sin(phi*2+idx))/.033)**2) for idx,center in enumerate((.31,.53)))
    strength=stripe*(.54+.46*cos(phi+.7)**2)
    base=blend('fur','ivory',sm(.53,.98,t)*.85)
    return tuple(x*(1-strength)+y*strength for x,y in zip(base,P['tip']))
   line(lp,lr,sleeve,lw,15)
   ell((x,y-.102,.091),(.111,.157,.086),'ivory',p,23,13,bulge=.14)
   for j in (-1,0,1):
    ell((x+j*.056,y-.206,.055),(.041,.064,.048),'ivory',p,14,9)
   ell((x,y-.125,.017),(.070,.079,.014),'rose',p,12,7)
 # Tail curls behind and over its left flank: arc painted in asymmetric ink bands.
 points=[(0,.596,.596),(-.016,.720,.600),(-.05,.822,.620),(-.090,.916,.67),(-.155,1.009,.747),(-.228,1.094,.840),(-.29,1.15,.92),(-.335,1.168,1.022),(-.326,1.128,1.105),(-.277,1.054,1.146),(-.221,.992,1.133)]
 tp,tr,tw=resample(points,[.106,.116,.115,.11,.105,.099,.092,.085,.070,.047,.008],
      ['tailA','tailA',{'tailA':.72,'tailB':.28},{'tailA':.28,'tailB':.72},'tailB',{'tailB':.73,'tailC':.27},{'tailB':.22,'tailC':.78},'tailC','tailC','tailC','tailC'],3 if lod=='LOD0' else 2)
 def tail_coat(j,phi):
  t=j/(len(tp)-1)
  k=max([exp(-((t-c-.012*cos(phi))/.028)**4) for c in (.17,.34,.52,.70,.85)]+[sm(.91,.99,t)])
  return blend('fur','ink',k)
 line(tp,tr,tail_coat,tw,15)
 # Cheek-rich tiger head; actual spherical surface used by the tapered forehead stripes.
 h=ell((0,-.624,1.025),(.399,.339,.334),coat,'head',46,30,bulge=.24)
 for sign,side in [(-1,'L'),(1,'R')]:
  b='ear'+side
  ell((sign*.326,-.578,1.275),(.139,.103,.143),'ink',b,21,14,tilt=(.15,sign*.21,0),bulge=-.13)
  ell((sign*.337,-.644,1.280),(.109,.066,.110),'fur',b,19,12,tilt=(.15,sign*.21,0))
  ell((sign*.343,-.685,1.284),(.081,.025,.085),'ear',b,18,10,tilt=(.12,sign*.22,0))
  ell((sign*.333,-.708,1.244),(.071,.018,.035),'ivory',b,15,8,tilt=(0,sign*.22,.1))
  # Eye masks taper up at the far side; bright rim, iris color and two reflections.
  x=sign*.161
  ell((x,-.846,1.076),(.158,.100,.149),'shadow','head',25,17,tilt=(.08,sign*.21,sign*.12))
  ell((x,-.887,1.092),(.141,.067,.122),'ink','head',27,17,tilt=(.09,sign*.26,sign*.18))
  ell((x,-.927,1.085),(.109,.051,.100),'ivory','head',25,16,tilt=(.10,sign*.21,sign*.19))
  ell((x-sign*.011,-.966,1.083),(.083,.026,.090),'iris_dark','head',24,16,tilt=(.08,sign*.12,.04))
  ell((x-sign*.014,-.982,1.074),(.071,.019,.073),'iris','head',23,15)
  ell((x-sign*.013,-.995,1.086),(.045,.013,.061),'pupil','head',20,14)
  ell((x-sign*.024-.022,-1.006,1.118),(.023,.009,.025),'catch','head',12,9)
  ell((x-sign*.016+.022,-1.002,1.056),(.011,.007,.010),'pink_hi','head',11,7)
  ell((sign*.275,-.829,.895),(.135,.114,.109),'ivory','head',21,14,tilt=(.12,sign*.35,sign*.17))
  ell((sign*.096,-.929,.847),(.145,.128,.092),'ivory','head',24,15,bulge=.10)
  for j in range(3 if lod=='LOD0' else 0):
   ell((sign*(.105+.032*j),-1.045+.01*j,.862-.013*(j%2)),(.008,.005,.007),'whisker','head',10,6)
  for j in range(2 if lod=='LOD0' else 0):
   line([(sign*.180,-.991,.852-j*.032),(sign*.265,-1.010,.851-j*.039),(sign*.344,-.988,.875-j*.060)],[.004,.004,.0015],'whisker','head',7)
  theta=-pi/2+sign*.56
  for j in range(2):
   stripe(h,lambda t,j=j:(theta+sign*(.85-.68*t),.724+.248*j-.142*sin(t*pi)-.17*t),(.014,.075 if j else .084),'head',20)
  for j in range(3):
   stripe(h,lambda t,j=j:(-pi/2+sign*(1.43-.48*t),.47-.31*j-.14*t),(.013,.072-.006*j),'head',17)
 stripe(h,lambda t:(-pi/2+.08*sin(pi*t),1.29-.67*t),(.057,.005),'head',19)
 ell((0,-.972,.783),(.111,.089,.059),'mouth','jaw',22,13)
 ell((0,-1.031,.773),(.059,.037,.023),'tongue','jaw',17,11)
 ell((0,-.934,.744),(.137,.123,.060),'chin','jaw',23,14,bulge=.14)
 ell((0,-1.039,.875),(.070,.043,.047),'red','head',20,13,bulge=-.18)
 ell((0,-1.062,.867),(.057,.026,.038),'rose','head',19,12,bulge=-.15)
 ell((-.018,-1.083,.884),(.021,.006,.010),'pink_hi','head',12,8)
 # Woven red collar with a swinging gold bell and a dimensional sakura comb.
 pts=[(.218*cos(i*2*pi/36),-.463+.171*sin(i*2*pi/36),.697+.049*sin(i*2*pi/36)) for i in range(37)]
 line(pts,[(.023,.044)]*37,'red','neck',11)
 for add in (-.032,.032):
  line([(x,y,z+add) for x,y,z in pts],[.009]*37,'deep_red','neck',8)
 line([(0,-.662,.709),(0,-.675,.680),(0,-.678,.652)],[.023,.023,.017],'brass','bell',12)
 ell((0,-.679,.617),(.067,.055,.063),'gold','bell',24,14)
 ell((-.026,-.715,.643),(.021,.009,.017),'gold_lit','bell',13,8)
 line([(-.042,-.715,.593),(-.021,-.729,.587),(0,-.735,.585),(.021,-.730,.587),(.042,-.716,.592)],[.006]*5,'brass','bell',8)
 ell((0,-.729,.584),(.014,.008,.014),'ink','bell',10,7)
 flower=Vector((-.316,-.831,1.311))
 for i in range(5):
  a=i*2*pi/5+.33
  for z,key,r in [(0,'magenta',.057),(-.019,'pink',.060)]:
   ell(flower+Vector((r*cos(a),z,r*sin(a))),(.054,.026,.086),key,'head',17,11,tilt=(.29,-a+pi/2,.17),bulge=-.20)
  ell(flower+Vector((.092*cos(a),-.027,.092*sin(a))),(.028,.012,.047),'pink_hi','head',13,8,tilt=(.24,-a+pi/2,.17))
 ell(flower+Vector((0,-.037,0)),(.041,.021,.039),'pink_hi','head',17,10)
 for i in range(5):
  a=i*2*pi/5
  ell(flower+Vector((.023*cos(a),-.055,.021*sin(a))),(.009,.006,.01),'gold_lit','head',9,6)
 mesh=bpy.data.meshes.new('tigritsa_'+lod);mesh.from_pydata(V,[],F);mesh.update()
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
clip_frames={'idle':104,'idle_alt':92,'walk':35,'run':30,'jump':31,'attack':25,'assist':52,'greet':68,'stretch':80,'sit':75,'sleep':110,'sniff':74}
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
 r('bell',.13*s,.10*c,.04*s)
 r('earL',.045*sin(t*2),.07*sin(t*3)*wave);r('earR',-.036*c,-.065*sin(t*3+.4)*wave)
 if name in ('walk','run'):
  run=name=='run'; stride=.30 if run else .20
  phases=([.13,0,.50,.40] if run else [0,.50,.72,.21])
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
  r('bell',.23*c,.16*s)
 elif name=='idle_alt':
  r('head',-.040-.07*wave,.09*s,.32*s*wave);r('earL',.17*sin(3*t)*wave);r('earR',-.15*sin(2*t)*wave)
 elif name=='greet':
  # Alert ears, little head dip, then a two-beat paw wave.
  r('neck',.12*pleat);r('head',-.20*pleat,.053*s,.29*pleat)
  r('FRUpper',-.56*pleat,.31*pleat,-.16*pleat);r('FRLower',.74*pleat);r('FRPaw',-.76*pleat+.16*sin(3*t)*pleat)
  l('FRUpper',.042*pleat);r('chest',-.11*pleat,-.10*pleat)
  r('tailB',.22*pleat,.09*s,.30*sin(t*2)*pleat);r('tailC',.20*s,.11*c,.42*sin(t*2-.5)*pleat)
  r('jaw',-.17*pleat)
 elif name in ('stretch','sniff'):
  depth=pleat*(1 if name=='stretch' else .59)
  r('chest',-.27*depth);r('neck',-.31*depth);r('head',-.34*depth,.05*s,.075*sin(t*3)*depth)
  l('chest',-.05*depth,-.04*depth)
  for label in ['FL','FR']:
   r(label+'Upper',-.31*depth);r(label+'Lower',.32*depth);l(label+'Paw',.05*depth,-.05*depth)
  r('tailA',.39*depth,0,.09*s)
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'tigritsa.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_skins=True,export_yup=True,export_apply=False)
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
 scene.camera=cam;d.type='ORTHO';d.ortho_scale=2.45
 scene.render.engine='CYCLES';scene.cycles.samples=26;scene.cycles.use_denoising=False
 scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.45
 scene.render.film_transparent=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
 for idx,(pos,dim) in enumerate([((-2.6,-5.0,2.55),(448,374)),((0,-5,2.0),(320,320)),((5,0,2.05),(320,320)),((2,5,2.35),(320,320)),((-4.6,1,2.10),(320,320))]):
  cam.location=pos;point(cam,(0,.015,.72));scene.render.resolution_x,scene.render.resolution_y=dim
  scene.render.filepath=str(OUT/('tigritsa-portrait.png' if idx==0 else 'tigritsa-angle-'+str(idx)+'.png'))
  bpy.ops.render.render(write_still=True)
