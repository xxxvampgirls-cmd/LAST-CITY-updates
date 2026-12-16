// Quaternius Universal Animation Library, CC0. See tests/export-ual.py.
// Source armature is Z-up, facing -Y. Store parent-relative deltas in +Z forward.
let library;
export function loadLibrary(){
 return library??=fetch(new URL('./classic-ual.bin',import.meta.url)).then(async r=>{
  if(!r.ok)throw Error('UAL '+r.status);
  const data=await r.arrayBuffer(),n=new DataView(data).getUint32(0,true);
  return {clips:JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n))),data:new Int16Array(data,4+n)};
 }).catch(e=>{library=null;throw e});
}
// Normalize authored -Z assets before sampling joint centres and weights.
export function faceForward(B,a,file){
 if(!['voron','syndicate','krayn'].includes(file))return;
 for(const m of a.meshes)if(m.getTotalVertices()){
  m.bakeTransformIntoVertices(B.Matrix.RotationY(Math.PI));
  m.refreshBoundingInfo();
 }
}
export function bindCast(B,scene,a,min,max,{clips,data}){
 const rigs=autoHeroSkin(a,min,max,B,scene);
 for(const {sk} of rigs)a.skeletons.push(sk);
 for(const [name,[offset,start,end]] of Object.entries(clips)){
  const group=new B.AnimationGroup(name,scene);
  for(const {bones} of rigs){
   for(let j=-1;j<bones.length;j++){
    const bone=bones[Math.max(0,j)],keys=[];
    const anim=new B.Animation(name,j<0?'position':'rotationQuaternion',30,
     j<0?B.Animation.ANIMATIONTYPE_VECTOR3:B.Animation.ANIMATIONTYPE_QUATERNION,B.Animation.ANIMATIONLOOPMODE_CYCLE);
    for(let k=0;k<=Math.ceil((end-start)/2);k++){
     const i=offset+k*69,p=i+1+j*4;
     const value=j<0?bone.position.add(new B.Vector3(0,data[i]*(max.y-min.y)/32767,0)):
      new B.Quaternion(data[p],data[p+1],data[p+2],data[p+3]).normalize();
     keys.push({frame:Math.min(end-start,k*2),value});
    }
    anim.setKeys(keys);group.addTargetedAnimation(anim,bone);
   }
  }
  a.animationGroups.push(group);
 }
 return rigs;
}
const profiles={
 2:['Punch_Cross','Punch_Jab','OverhandThrow','Kick'],
 3:['Sword_Attack_Standing','Punch_Jab','Sword_Heavy_A','Kick'],
 4:['Spell_Simple_Shoot','Spell_Double_Shoot_Loop','OverhandThrow','Spell_Double_Enter'],
 5:['Sword_Heavy_A','Sword_Attack_Standing','OverhandThrow','Sword_Heavy_A'],
 6:['Sword_Attack_Standing','Punch_Jab','Kick','Sword_Heavy_A'],
 7:['Spell_Double_Shoot_Loop','Spell_Simple_Shoot','OverhandThrow','Spell_Double_Enter'],
 8:['Pistol_Shoot','Pistol_Shoot','Pistol_Shoot','OverhandThrow'],
 9:['Punch_Cross','OverhandThrow','Punch_Jab','Punch_Cross']
};
// Normalized peak reach from tests/contact.py. Ranged releases keep gameplay timing.
const reach={Punch_Cross:.30,Punch_Jab:.231,Kick:.485,Sword_Attack_Standing:.283,Sword_Heavy_A:.773,OverhandThrow:.8};
export function impactDelay(a){
 const clip=profiles[a.team*5+a.i]?.[(a.sequence-1)%3];
 return reach[clip]*a.period||null;
}
export function playCast(u,h,t){
 const heavy=[2,5,9].includes(h.id),profile=profiles[h.id];
 const dt=Math.max(0,Math.min(.1,t-(u.time??t)));
 const d=Math.hypot(h.x-(u.x??h.x),h.y-(u.y??h.y));
 u.x=h.x;u.y=h.y;u.time=t;
 const angle=Math.PI/2-h.angle,delta=angle-u.root.rotation.y;
 u.root.rotation.y+=u.active?Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*(h.attack?32:16))):delta;
 if(dt)u.speed=(u.speed||0)*.8+.2*Math.min(240,d/dt);
 const moving=h.walk&&u.speed>5;
 const strike=h.strike>0;
 const clip=h.dead?(heavy?'Death02':'Death01'):h.spawn?'Crouch_Exit':h.cast?profile[3]:
  strike?profile[(h.sequence-1)%3]:h.hit?(heavy?'Hit_Stomach':'Hit_Chest'):
  h.dash?'Sprint_Loop':moving?(u.speed<55?'Walk_Fwd_Loop':'Jog_Fwd_Loop'):h.id===8?'Pistol_Idle_Loop':'Idle_Loop';
 const g=u.a.animationGroups.find(x=>x.name===clip);
 if(!g)return;
 const loop=!h.dead&&!h.spawn&&!h.cast&&!strike&&!h.hit;
 const rate=loop?(moving?Math.min(1.65,Math.max(.55,u.speed*(g.to-g.from)/30/(clip==='Walk_Fwd_Loop'?34:55))):heavy?.8:1):
  (g.to-g.from)/30/(h.dead?1.5:h.spawn?1:h.cast?.5:strike?h.period:.25);
 if(u.active!==g||u.loop!==loop||(strike&&u.serial!==h.sequence)){
  u.previous?.stop();u.previous=u.active===g?null:u.active;
  if(!u.previous)g.stop();
  g.start(loop,rate);u.active=g;u.loop=loop;u.serial=h.sequence;u.fade=u.previous?0:1;
 }
 g.speedRatio=rate;
 if(u.previous){
  u.fade=Math.min(1,u.fade+dt/(loop?.16:.08));
  u.previous.setWeightForAllAnimatables(1-u.fade);
  if(u.fade===1){u.previous.stop();u.previous=null}
 }
 g.setWeightForAllAnimatables(u.fade);
}
 function autoHeroSkin(a,min,max,B,scene){const H=max.y-min.y,W=max.x-min.x,cx=(min.x+max.x)/2,cz=(min.z+max.z)/2;const V=(x,y,z=0)=>new B.Vector3(cx+x*W,min.y+y*H,cz+z*H);const defs=[['pelvis',-1,V(0,.48)],['spine',0,V(0,.61)],['chest',1,V(0,.75)],['neck',2,V(0,.85)],['head',3,V(0,.92)]];for(const side of [-1,1]){let n=defs.length;defs.push(['shoulder'+side,2,V(side*.20,.77)],['elbow'+side,n,V(side*.32,.60)],['hand'+side,n+1,V(side*.39,.44)],['hip'+side,0,V(side*.12,.47)],['knee'+side,n+3,V(side*.13,.25)],['foot'+side,n+4,V(side*.14,.07)]);}
 // Estimate lateral limb centers from actual mesh cross sections, separately per side.
 const samples=[];for(const m of a.meshes){if(!m.getTotalVertices())continue;const p=m.getVerticesData(B.VertexBuffer.PositionKind);if(!p)continue;m.computeWorldMatrix(true);const mat=m.getWorldMatrix();for(let j=0;j<p.length;j+=3){const q=B.Vector3.TransformCoordinates(B.Vector3.FromArray(p,j),mat);samples.push(q)}}
 for(const side of [-1,1]){const base=side<0?5:11;for(const [k,y,lo,hi] of [[0,.77,.13,.32],[1,.60,.21,.43],[2,.44,.24,.49]]){const pts=samples.filter(q=>Math.abs((q.y-min.y)/H-y)<.045&&side*(q.x-cx)/W>lo&&side*(q.x-cx)/W<hi);if(pts.length>12){const median=key=>{const v=pts.map(q=>q[key]).sort((a,b)=>a-b);return v[Math.floor(v.length/2)]};defs[base+k][2]=new B.Vector3(median('x'),median('y'),median('z'))}}}
 const rigs=[];for(const m of a.meshes){if(m.skeleton||!m.getTotalVertices())continue;const p=m.getVerticesData(B.VertexBuffer.PositionKind);if(!p)continue;m.computeWorldMatrix(true);const inv=m.getWorldMatrix().clone().invert(),pts=defs.map(d=>B.Vector3.TransformCoordinates(d[2],inv)),sk=new B.Skeleton('auto-'+m.name,'auto-'+m.uniqueId,scene),bones=[];for(let i=0;i<defs.length;i++){const par=defs[i][1],v=par<0?pts[i]:pts[i].subtract(pts[par]);bones.push(new B.Bone(defs[i][0],sk,par<0?null:bones[par],B.Matrix.Translation(v.x,v.y,v.z)));}const ids=new Float32Array(p.length/3*4),weights=new Float32Array(ids.length);const world=m.getWorldMatrix();for(let j=0;j<p.length;j+=3){const q=B.Vector3.TransformCoordinates(B.Vector3.FromArray(p,j),world),y=(q.y-min.y)/H,x=(q.x-cx)/W,side=x<0?-1:1;let candidates=y<.47&&Math.abs(x)<.25?[side<0?8:14,side<0?9:15,side<0?10:16,0]:Math.abs(x)>.24&&y<.82&&y>.40?[side<0?5:11,side<0?6:12,side<0?7:13,2]:[0,1,2,3,4];let scores=candidates.map(i=>{let start=defs[i][2],d=[4,7,10,13,16].includes(i)?start:defs[i+1][2],v=d.subtract(start),f=Math.max(0,Math.min(1,B.Vector3.Dot(q.subtract(start),v)/Math.max(1e-8,v.lengthSquared()))),dist=B.Vector3.DistanceSquared(q,start.add(v.scale(f)));return [i,1/Math.pow(dist+H*H*.0005,1.5)]}).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=scores.reduce((a,b)=>a+b[1],0);for(let k=0;k<scores.length;k++){ids[j/3*4+k]=scores[k][0];weights[j/3*4+k]=scores[k][1]/sum}}m.setVerticesData(B.VertexBuffer.MatricesIndicesKind,ids,false,4);m.setVerticesData(B.VertexBuffer.MatricesWeightsKind,weights,false,4);m.numBoneInfluencers=4;m.skeleton=sk;rigs.push({bones,sk});}return rigs}
