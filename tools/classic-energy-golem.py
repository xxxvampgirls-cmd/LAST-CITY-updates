"""Original Classic Energy Golem; Blender 4.3+, no external assets.
blender -b -t 4 --python tools/classic-energy-golem.py -- arena/classic-monsters/energygolem.glb.gz
"""
import bpy, math, sys, gzip, tempfile, random
from mathutils import Vector
from pathlib import Path
from math import pi,sin,cos

bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
arm=bpy.data.armatures.new('Energy Golem armature')
rig=bpy.data.objects.new('Energy Golem • jade conduit',arm)
scene.collection.objects.link(rig);rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
joints={'root':((0,0,0),None),'hips':((0,0,1.03),'root'),'spine':((0,0,1.43),'hips'),'head':((0,-.035,2.28),'spine'),'core':((0,-.47,1.96),'spine'),'crown':((0,.19,2.64),'head')}
for s,sign in [('L',-1),('R',1)]:
 for n,p,par in [('thigh',(sign*.36,0,1.13),'hips'),('shin',(sign*.41,.035,.59),'thigh.'+s),('foot',(sign*.42,.05,.18),'shin.'+s),('shoulder',(sign*.64,0,2.17),'spine'),('arm',(sign*.84,0,1.79),'shoulder.'+s),('hand',(sign*.97,-.07,1.39),'arm.'+s),('satellite',(sign*.95,.10,2.29),'spine')]:
  joints[n+'.'+s]=(p,par)
for n,(p,par) in joints.items():
 b=arm.edit_bones.new(n);b.head=p;b.tail=(p[0],p[1],p[2]+.18)
 if par:b.parent=arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
materials=[]
for label,col,metal,rough,glow in [
 ('Basalt • deep petrol',(.041,.105,.13),.10,.75,None),
 ('Jade granite • cut face',(.12,.32,.30),.18,.60,None),
 ('Labradorite • edge',(.22,.46,.39),.21,.52,None),
 ('Warm brass inlay',(.70,.42,.13),.48,.39,None),
 ('Conduit blue-green',(.054,.59,.42),.18,.36,(.05,.54,.33,1)),
 ('Active mint-white',(.29,.95,.68),.23,.26,(.20,.88,.52,1)),
 ('Deep cuts',(.021,.044,.064),.19,.65,None),
 ('Jade glass',(.035,.36,.38),.28,.29,(.022,.18,.14,1))
]:
 m=bpy.data.materials.new(label);m.use_nodes=True;m.diffuse_color=(*col,1);bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 if glow:bs.inputs['Emission Color'].default_value=glow;bs.inputs['Emission Strength'].default_value=.65
 materials.append(m)
rnd=random.Random(921845)
V=[];F=[];M=[];J=[]
def vert(p,b):
 V.append(tuple(p));J.append(b);return len(V)-1
def face(idx,m):
 F.append(idx);M.append(m)
def rock(p,w,d,h,b,m=0,n=8,angle=0,style=.12,facets=True):
 # Stacked asymmetric beveled rings. Top and bottom chamfers are sculpted,
 # tilted cut faces, not transformed cubes.
 ridges=[(1+rnd.uniform(-style,style),rnd.uniform(-style,style),rnd.uniform(-.15,.15)) for _ in range(n)]
 rings=[]
 for row,(z,r,ox,oy) in enumerate([(-.5,.74,.03,-.035),(-.33,1,0,0),(.27,.99,-.04,.025),(.5,.68,-.075,.01)]):
  ring=[]
  for i,(rad,off,dz) in enumerate(ridges):
   t=(i+.5)*2*pi/n+angle+off
   ring.append(vert((p[0]+w*(r*rad*cos(t)/2+ox),p[1]+d*(r*rad*sin(t)/2+oy),p[2]+h*(z+dz*.45)),b))
  rings.append(ring)
 face(tuple(reversed(rings[0])),6 if m<3 else m);face(tuple(rings[-1]),min(2,m+1) if facets and m<3 else m)
 for j in range(len(rings)-1):
  for i in range(n):
   k=(i+1)%n;q=(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i])
   mat=(m+(1 if (i+2*j)%5==1 else 0)) if facets and m<2 else m
   if j==1 and i%3==0 and facets and m<3:face(q[:3],mat);face((q[0],q[2],q[3]),min(2,mat+1))
   else:face(q,mat)
def tube(a,b,r,weight,m,n=6):
 A,B=Vector(a),Vector(b);vec=B-A
 if vec.length<.0001:return
 q=vec.to_track_quat('Z','Y');r0=[];r1=[]
 for i in range(n):
  d=q@Vector((r*cos(i*2*pi/n),r*sin(i*2*pi/n),0))
  r0.append(vert(A+d,weight));r1.append(vert(B+d,weight))
 face(tuple(reversed(r0)),m);face(tuple(r1),m)
 for i in range(n):k=(i+1)%n;face((r0[i],r0[k],r1[k],r1[i]),m)
def gem(p,r,h,b,n=6,tilt=.0,m=4):
 rings=[];xx,yy,zz=p
 for k in range(n):
  t=2*pi*k/n+pi/n
  rings.append(vert((xx+r*cos(t),yy+r*sin(t),zz+.06*h*sin(2*t)),b))
 tip=vert((xx+h*tilt,yy+.04*h,zz+h*.57),b)
 bottom=vert((xx-h*tilt,yy-.04*h,zz-h*.43),b)
 for k in range(n):
  j=(k+1)%n;face((rings[k],rings[j],tip),m if k%3 else 5);face((rings[j],rings[k],bottom),7 if k%3 else m)
def chain(points,r,b,m):
 for a,c in zip(points,points[1:]):tube(a,c,r,b,m)

# Low, heavy hips; octagonal breastplate with recessed, faceted jade prism.
rock((0,.06,1.18),.99,.62,.47,'hips',0,10)
rock((0,.048,1.68),1.32,.82,.72,'spine',0,10)
rock((0,.04,2.03),1.51,.82,.47,'spine',1,10,style=.06)
rock((0,.36,1.82),.69,.37,.92,'spine',0,7)
for i in range(10):
 a=pi/5*i;t=a+pi/5*.82
 chain([(.38*cos(a),-.391,1.95+.42*sin(a)),(.38*cos(t),-.391,1.95+.42*sin(t))],.031,'spine',3)
# Anchors stretch outward and leave the hollow centre readable at lane zoom.
for s in (-1,1):
 chain([(s*.24,-.405,1.59),(s*.43,-.411,1.65),(s*.58,-.32,1.87),(s*.63,-.268,2.03)],.025,'spine',4)
 chain([(s*.15,-.408,1.52),(s*.30,-.415,1.48),(s*.43,-.345,1.58)],.018,'spine',7)
gem((0,-.455,1.96),.278,.68,'core',8,tilt=.08)
gem((0,-.682,1.965),.10,.33,'core',5,tilt=-.05)
rock((0,-.067,2.47),.68,.55,.47,'head',0,9,style=.055)
rock((0,-.295,2.439),.574,.21,.135,'head',6,8)
for s in (-1,1):
 chain([(s*.065,-.417,2.466),(s*.209,-.389,2.503)],.031,'head',5)
 rock((s*.232,-.085,2.552),.17,.34,.232,'head',1,6,angle=.1*s)
 chain([(s*.16,-.30,2.59),(s*.27,-.218,2.62)],.02,'head',3)
gem((0,.15,2.75),.18,.37,'crown',6,tilt=.21,m=4)
gem((-.22,.20,2.64),.096,.26,'crown',5,tilt=-.15,m=7)
gem((.235,.21,2.65),.095,.28,'crown',5,tilt=.2,m=7)
for key,s in [('L',-1),('R',1)]:
 B=lambda x:x+'.'+key
 rock((s*.39,0,.92),.42,.49,.51,B('thigh'),0,8)
 rock((s*.421,.06,.498),.4,.48,.58,B('shin'),1,8,style=.09)
 rock((s*.43,-.125,.158),.48,.67,.299,B('foot'),0,8,style=.075)
 rock((s*.441,-.355,.135),.39,.26,.222,B('foot'),1,8,style=.065)
 gem((s*.42,-.208,.62),.09,.25,B('shin'),5,m=7)
 chain([(s*.31,-.257,.45),(s*.394,-.252,.54),(s*.484,-.196,.43)],.021,B('shin'),3)
 rock((s*.765,.012,2.136),.77,.74,.60,B('shoulder'),1,9)
 rock((s*.961,.035,2.238),.39,.56,.35,B('shoulder'),0,7)
 chain([(s*.55,-.31,2.12),(s*.70,-.333,2.24),(s*.86,-.292,2.20),(s*.973,-.25,2.07)],.027,B('shoulder'),3)
 rock((s*.942,.01,1.706),.45,.49,.59,B('arm'),0,8)
 rock((s*1.014,-.073,1.359),.56,.59,.48,B('hand'),1,8)
 for i in range(3):
  rock((s*(.86+.131*i),-.292,1.278),.15,.208,.257,B('hand'),0,6,style=.04)
 chain([(s*.87,-.347,1.42),(s*1.02,-.347,1.47),(s*1.16,-.289,1.40)],.027,B('hand'),4)
 gem((s*1.20,.03,2.35),.145,.54,B('satellite'),6,tilt=s*.27)
 gem((s*1.33,.18,2.14),.106,.26,B('satellite'),5,tilt=s*.40,m=7)
 gem((s*.951,.281,2.50),.12,.29,B('satellite'),5,tilt=-s*.28,m=7)

mesh=bpy.data.meshes.new('energy-golem sculpt');mesh.from_pydata(V,[],F);mesh.update()
obj=bpy.data.objects.new('energy-golem',mesh);scene.collection.objects.link(obj);obj.parent=rig
for m in materials:mesh.materials.append(m)
for f,i in zip(mesh.polygons,M):f.material_index=i
for name in joints:
 vg=obj.vertex_groups.new(name=name)
 indices=[i for i,k in enumerate(J) if k==name]
 if indices:vg.add(indices,1,'REPLACE')
md=obj.modifiers.new('Articulated basalt','ARMATURE');md.object=rig
rig.animation_data_create()
for b in rig.pose.bones:b.rotation_mode='XYZ'
def ease(x):x=max(0,min(1,x));return x*x*(3-2*x)
def pose(name,t):
 a=2*pi*t;wave=sin(a);pulse=max(0,sin(pi*t));R={};L={};S={}
 def r(n,x=0,y=0,z=0):R[n]=(x,y,z)
 def move(n,x=0,y=0,z=0):L[n]=(x,y,z)
 def scale(n,v):S[n]=(v,v,v)
 for k,s in [('L',-1),('R',1)]:
  move('satellite.'+k,.03*s*cos(a),.025*wave,.075*sin(a+s*.8));r('satellite.'+k,.19*wave,0,s*.22*cos(a))
 r('core',0,0,.15*wave);move('core',0,0,.018*cos(a))
 if name=='Idle':
  r('spine',.025*wave,.035*cos(a),0);r('head',-.036*wave,.037*sin(a*2),.072*wave)
  r('crown',.14*cos(a),.08*wave)
 elif name in ('Walk','Run'):
  quick=name=='Run';scope=.52 if quick else .34
  for k,offset,s in [('L',0,-1),('R',.5,1)]:
   u=(t+offset)%1
   swing=scope*(1-4*u) if u<.5 else -scope*cos(2*pi*(u-.5))
   lifting=sin(2*pi*(u-.5)) if u>=.5 else 0
   r('thigh.'+k,swing,.05*s,0);r('shin.'+k,-.42*lifting)
   r('foot.'+k,-swing+.42*lifting);move('thigh.'+k,0,0,lifting*(.10 if quick else .063))
   r('shoulder.'+k,-.50*swing);r('arm.'+k,.19*lifting)
  move('root',0,0,(.084 if quick else .035)*wave**2)
  r('spine',.08 if quick else .025,.095*wave,.06*cos(a));r('head',-.07 if quick else -.022,-.10*wave,-.05*cos(a))
 elif name in ('Warning','Attack'):
  wind=ease(t/.31) if t<.31 else 1-ease((t-.31)/.16)
  snap=0 if t<.31 else ease((t-.31)/.16)*(1-ease((t-.53)/.47))
  if name=='Warning':wind=pulse;snap=0
  move('root',0,0,-.115*wind+.04*snap)
  r('spine',-.18*wind+.34*snap,.20*wind-.17*snap,.31*wind-.37*snap)
  r('head',.18*wind-.22*snap,-.16*wind,.13*wind)
  r('shoulder.R',2.1*wind-.89*snap,.45*wind,.33*wind);r('arm.R',-.41*wind-.54*snap)
  r('shoulder.L',.78*wind-.36*snap,-.42*wind);r('arm.L',.35*wind-.67*snap)
  scale('core',1+.16*wind+.10*snap);move('core',0,-.08*wind,.04*wind)
 elif name=='HitReaction':
  v=sin(pi*t)*math.exp(-1.8*t)
  r('spine',-.36*v,.16*v,.25*v);r('head',-.42*v,.18*v,-.25*v)
  r('shoulder.L',-.41*v,.32*v);r('shoulder.R',-.27*v,-.31*v)
 elif name=='Death':
  k=ease((t-.12)/.83);react=sin(pi*min(1,t/.30))
  move('root',0,0,-.66*k);r('hips',.68*k,.16*k,.12*k);r('spine',.37*k-.21*react,.28*k);r('head',.41*k-.41*react,.31*k)
  for name,sgn in [('L',-1),('R',1)]:
   r('thigh.'+name,-.58*k,sgn*.39*k);r('shin.'+name,.71*k);r('shoulder.'+name,-.58*k,sgn*.42*k);r('arm.'+name,.38*k)
   move('satellite.'+name,sgn*.25*k,.12*k,-.28*k);r('satellite.'+name,1.7*k,0,sgn*1.41*k)
  scale('core',max(.22,1-.78*k));move('core',0,-.16*k,-.24*k)
 elif name=='Respawn':
  k=1-ease(t/.86)
  move('root',0,0,-.46*k);r('hips',.46*k);r('spine',.34*k);r('head',.38*k)
  for side,sign in [('L',-1),('R',1)]:
   r('thigh.'+side,-.45*k);r('shin.'+side,.59*k);r('shoulder.'+side,-.41*k,sign*.28*k)
   move('satellite.'+side,sign*.3*k,.1*k,-.27*k)
  scale('core',.44+.56*(1-k)+.20*pulse)
 return R,L,S
for label,n in {'Idle':79,'Walk':34,'Run':24,'Warning':21,'Attack':26,'HitReaction':13,'Death':46,'Respawn':34}.items():
 a=bpy.data.actions.new(label);rig.animation_data.action=a
 for f in sorted(set(range(1,n,2))|{n}):
  R,L,S=pose(label,(f-1)/(n-1))
  for b in rig.pose.bones:
   b.rotation_euler=R.get(b.name,(0,0,0));b.location=L.get(b.name,(0,0,0));b.scale=S.get(b.name,(1,1,1))
   for prop in ('rotation_euler','location','scale'):b.keyframe_insert(data_path=prop,frame=f,group=b.name)
 rig.animation_data.action=None
 track=rig.animation_data.nla_tracks.new();track.name=label;track.strips.new(label,1,a)
scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for o in (rig,obj):o.select_set(True)
bpy.context.view_layer.objects.active=rig
out=Path(sys.argv[sys.argv.index('--')+1]);out.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as temp:
 file=Path(temp)/'golem.glb'
 bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_skins=True,export_yup=True,export_apply=False)
 out.write_bytes(gzip.compress(file.read_bytes(),compresslevel=9,mtime=0))
print('asset',out,len(out.read_bytes()),'bones',len(joints),'triangles',sum(len(f)-2 for f in F),'materials',len(materials))
