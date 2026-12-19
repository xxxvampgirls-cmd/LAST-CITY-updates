// Original animation authored for the existing 24-joint Ore Beetle.
// This replaces one render clip, not the asset or any camp/gameplay data.
export const isOreBeetle=z=>z?.kind==='camp'&&z.name==='Рудный жук';
export const ORE_DEATH_JOINTS=['Root','Shell','Neck','Head','Tail','TailTip'];
for(const side of ['L','R'])for(let leg=0;leg<3;leg++)for(const joint of ['Hip','Knee','Foot'])ORE_DEATH_JOINTS.push(`${side}_Leg${leg}_${joint}`);
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
export function oreDeathPose(t){
 t=Math.min(1,Math.max(0,t));
 const recoil=Math.sin(Math.PI*Math.min(1,t/.30));
 const drop=smooth((t-.19)/.64);
 const settle=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.66)/.27)));
 const joints={
  Root:[.16*drop-.067*recoil,0,.085*drop-.06*recoil],
  Shell:[.115*drop,.11*recoil,-.07*drop+.08*recoil],
  Neck:[.29*drop-.17*recoil,0,.095*drop],
  Head:[.18*drop-.09*recoil,0,-.12*drop],
  Tail:[-.12*drop+.19*recoil,.14*drop,0],
  TailTip:[-.20*drop+.12*recoil,0,.18*drop]
 };
 for(const side of ['L','R'])for(let i=0;i<3;i++){
  const s=side==='L'?-1:1;
  const fold=smooth((t-.19-.045*i-(s>0?.03:0))/.52);
  joints[`${side}_Leg${i}_Hip`]=[(i-1)*.24*fold,.15*s*fold,s*(.52*fold+.11*recoil)];
  joints[`${side}_Leg${i}_Knee`]=[(1-i)*.17*fold,0,s*(.38*fold-.10*recoil)];
  joints[`${side}_Leg${i}_Foot`]=[.19*fold,0,-s*.64*fold];
 }
 return {joints,y:.045*recoil-.54*drop-.025*settle};
}
export function makeOreBeetleDeath(B,scene,skeleton){
 const nodes=new Map(skeleton?.bones.flatMap(b=>{const n=b.getTransformNode?.();return n?[[n.name.replace(/^jungle-/,'').split(' (')[0],n]]:[]})||[]);
 if(!ORE_DEATH_JOINTS.every(name=>nodes.has(name)&&nodes.get(name).rotationQuaternion))return null;
 const group=new B.AnimationGroup('jungle-Death_Collapse',scene), fps=30,frames=45;
 const samples=Array.from({length:frames+1},(_,i)=>oreDeathPose(i/frames));
 const add=(name,property,dataType,values)=>{
  const track=new B.Animation(name+'_'+property,property,fps,dataType,B.Animation.ANIMATIONLOOPMODE_CONSTANT);
  track.setKeys(values.map((value,frame)=>({frame,value})));
  group.addTargetedAnimation(track,nodes.get(name));
 };
 for(const name of ORE_DEATH_JOINTS){
  const rest=nodes.get(name).rotationQuaternion.clone();
  add(name,'rotationQuaternion',B.Animation.ANIMATIONTYPE_QUATERNION,samples.map(({joints})=>rest.multiply(B.Quaternion.RotationYawPitchRoll(joints[name][1],joints[name][0],joints[name][2]))));
 }
 const start=nodes.get('Root').position.clone();
 add('Root','position',B.Animation.ANIMATIONTYPE_VECTOR3,samples.map(({y})=>new B.Vector3(start.x,start.y+y,start.z)));
 return group;
}
