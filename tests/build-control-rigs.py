"""Run in an isolated Blender process with --background --factory-startup -P ... -- OUT."""
import sys, re
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

arena = Path(__file__).resolve().parents[1] / 'arena'
out = Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True)
source = (arena / 'classic-skin.mjs').read_text(encoding='utf8')
profiles = re.findall(r"'?([\w-]+)'?:\[([.\d,]+)\]", source.split('export const landmarks=')[1].split('};')[0])
assert len(profiles) == 9
for name, values in profiles:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(arena / (name+'.glb')))
    meshes = [m for m in bpy.context.scene.objects if m.type=='MESH']
    def points(m):
        p=np.empty(len(m.data.vertices)*3,np.float32)
        m.data.vertices.foreach_get('co',p)
        mat=np.array(m.matrix_world)
        return p.reshape(-1,3)@mat[:3,:3].T+mat[:3,3]
    samples=np.vstack([points(m) for m in meshes])
    lo,hi=samples.min(axis=0),samples.max(axis=0)
    w,_,h=hi-lo
    center=(lo+hi)/2
    ax,chest,ex,ey,wx,wrist,hx,waist,chin=map(float,values.split(','))
    arm,leg=ax*h/w,hx*h/w
    data=bpy.data.armatures.new(name)
    rig=bpy.data.objects.new('CTRL_'+name,data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.show_in_front=True
    bpy.ops.object.mode_set(mode='EDIT')
    def pt(x,z,y=0):return Vector((center[0]+x*w,center[1]+y*h,lo[2]+z*h))
    segments={}
    def bone(n,a,b,parent=None,deform=True):
        e=data.edit_bones.new(n)
        e.head,e.tail=a,b
        if parent:e.parent=data.edit_bones[parent]
        e.use_deform=deform
        if deform:segments[n]=(np.array(a),np.array(b))
    bone('root',pt(0,0),pt(0,.08),'',False)
    levels=[waist,(waist+chest)/2,chest,chin,chin+.045,.98]
    parent='root'
    for i,n in enumerate(['pelvis','spine','chest','neck','head']):
        bone(n,pt(0,levels[i]),pt(0,levels[i+1]),parent)
        parent=n
    for s,side in [(-1,'.R'),(1,'.L')]:
        for chain,base,coords in [
            (['clavicle','upperarm','forearm','hand'],'chest',[(0,chest),(s*arm,chest),(s*ex*h/w,ey),(s*wx*h/w,wrist),(s*(wx+.045)*h/w,wrist-.03)]),
            (['thigh','shin','foot','toe'],'pelvis',[(s*leg,waist),(s*leg*1.1,waist*.54,-.014),(s*leg*1.18,waist*.16),(s*leg*1.18,.035,-.05),(s*leg*1.18,.035,-.09)])]:
            for i,n in enumerate(chain):
                bone(n+side,pt(*coords[i]),pt(*coords[i+1]),base)
                base=n+side
        for n in ['hand','foot']:
            e=data.edit_bones[n+side]
            bone('IK_'+n+side,e.head.copy(),e.tail.copy(),'root',False)
        bone('socket'+side,pt(s*wx*h/w,wrist),pt(s*wx*h/w,wrist+.1),'hand'+side,False)
    bpy.ops.object.mode_set(mode='POSE')
    for side in ['.L','.R']:
        for effector,segment in [('hand','forearm'),('foot','shin')]:
            c=rig.pose.bones[segment+side].constraints.new('IK')
            c.target=rig
            c.subtarget='IK_'+effector+side
            c.chain_count=2
            c.use_stretch=False
            c.influence=1 if effector=='foot' else 0
    bpy.ops.object.mode_set(mode='OBJECT')
    for m in meshes:
        groups=[m.vertex_groups.new(name=n) for n in segments]
        p=points(m)
        costs=[]
        for n,(a,b) in segments.items():
            v=b-a
            t=np.clip(((p-a)*v).sum(1)/(v@v),0,1)
            d=((p-a-t[:,None]*v)**2).sum(1)
            if n.endswith(('.R','.L')):
                d[(p[:,0]-center[0])*(1 if n.endswith('.L') else -1)<0]+=h*h
            costs.append(d)
        costs=np.stack(costs,axis=1)
        ids=np.argpartition(costs,3,axis=1)[:,:4]
        weights=(np.take_along_axis(costs,ids,axis=1)+.0006*h*h)**-2.5
        weights/=weights.sum(1,keepdims=True)
        for i,row in enumerate(ids):
            for k,j in enumerate(row):groups[j].add([i],float(weights[i,k]),'REPLACE')
        transform=m.matrix_world.copy()
        m.parent=rig
        m.matrix_world=transform
        m.modifiers.new('Classic','ARMATURE').object=rig
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    print('RIG',name,len(data.bones),len(samples),flush=True)
