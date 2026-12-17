import {groundCast} from './classic-feet.mjs?v=172b';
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
export function bindCast(B,scene,a,min,max,{clips,data},file){
 const rigs=autoHeroSkin(a,min,max,B,scene,file);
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
 1:['Sword_Attack_Standing','Sword_Heavy_A','Sword_Heavy_C','Sword_Heavy_D'],
 2:['Punch_Cross','Punch_Jab','OverhandThrow','Kick'],
 3:['Bow_Shoot','Bow_Shoot','Bow_Shoot','OverhandThrow'],
 4:['Spell_Simple_Shoot','Spell_Double_Shoot_Loop','OverhandThrow','Spell_Double_Enter'],
 5:['Sword_Heavy_A','Sword_Attack_Standing','OverhandThrow','Sword_Heavy_A'],
 6:['Sword_Attack_Standing','Punch_Jab','Kick','Sword_Heavy_A'],
 7:['Punch_Jab','Punch_Cross','Kick','Spell_Double_Enter'],
 8:['Pistol_Shoot','Pistol_Shoot','Pistol_Shoot','OverhandThrow'],
 9:['Spell_Double_Shoot_Loop','Spell_Simple_Shoot','OverhandThrow','Spell_Double_Enter']
};
// Normalized peak reach from tests/contact.py. Ranged releases keep gameplay timing.
const reach={Punch_Cross:.30,Punch_Jab:.231,Kick:.485,Sword_Attack_Standing:.283,Sword_Heavy_A:.773,OverhandThrow:.8};
export function impactDelay(a){
 const clip=profiles[a.team*5+a.i]?.[(a.sequence-1)%3];
 return reach[clip]*a.period||null;
}
export function playCast(u,h,t,height){
 const heavy=[2,5,7,9].includes(h.id),profile=profiles[h.id];
 const dt=Math.max(0,Math.min(.1,t-(u.time??t)));
 const d=Math.hypot(h.x-(u.x??h.x),h.y-(u.y??h.y));
 u.x=h.x;u.y=h.y;u.time=t;
 const angle=Math.PI/2-h.angle,delta=angle-u.root.rotation.y;
 u.root.rotation.y+=u.active?Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*(h.attack?32:16))):delta;
 if(dt)u.speed=(u.speed||0)+(Math.min(240,d/dt)-(u.speed||0))*(1-Math.exp(-dt*14));
 const moving=!!h.walk&&(u.speed>4||d>.15)&&d<45;
 if(moving)u.running=u.speed>(u.running?49:59);
 const strike=h.strike>0;
 const burst=moving&&u.speed>135&&!heavy;
 const command=h.id===1&&({Attack01:profile[0],Attack02:profile[1],Attack03:profile[2],
   JumpAttack:'Sword_GroundPound_RM',SpinAttack:profile[3],Block:'Sword_Block',Roll:'Roll',
   DodgeLeft:'Dodge_Left',DodgeRight:'Dodge_Right',DodgeBackward:'Dodge_Left'})[h.motion];
 const clip=h.dead?(heavy?'Death02':'Death01'):h.spawn?'Crouch_Exit':command|| (h.cast?profile[3]:
  strike?profile[(h.sequence-1)%3]:h.hit?(heavy?'Hit_Stomach':'Hit_Chest'):
  h.dash||burst?'Sprint_Loop':moving?(!u.running?'Walk_Fwd_Loop':'Jog_Fwd_Loop'):h.id===8?'Pistol_Idle_Loop':h.id===1?'Sword_Idle':'Idle_Loop');
 const g=u.a.animationGroups.find(x=>x.name===clip);
 if(!g)return;
 const loop=!command&&!h.dead&&!h.spawn&&!h.cast&&!strike&&!h.hit;
 const rate=loop?(moving?Math.min(1.65,Math.max(.55,u.speed*(g.to-g.from)/30/(clip==='Walk_Fwd_Loop'?34:55))):heavy?.8:1):
  (g.to-g.from)/30/(h.dead?1.5:h.spawn?1:command?h.duration:h.cast?.5:strike?h.period:.25);
 if(u.active!==g||(command&&h.motionId!==u.motionId)||u.loop!==loop||(strike&&u.serial!==h.sequence)){
  u.previous?.stop();u.previous=u.active===g?null:u.active;
  if(!u.previous)g.stop();
  g.start(loop,rate);u.motionId=h.motionId;u.active=g;u.loop=loop;u.serial=h.sequence;u.fade=u.previous?0:1;
 }
 g.speedRatio=rate;
 // Match the pose to the simulation even when the renderer misses frames.
 if(!loop&&(command||strike&&!h.cast&&!h.dead&&!h.spawn)){
  const remaining=command?h.left:h.strike,period=command?h.duration:h.period;
  const phase=1-Math.max(0,Math.min(1,remaining/period));
  g.pause();g.goToFrame(g.from+phase*(g.to-g.from));
 }
 const travel=moving&&loop&&!h.dash;
 const step=dt/(heavy?.155:.115);
 u.mix=Math.min(1,Math.max(0,(u.mix||0)+(travel?step:-step)));
 const old=u.runWeight??0;
 u.runWeight=travel?old+Math.max(-step,Math.min(step,Number(u.running)-old)):old;
 const weight=u.runWeight;
 const ref=u.rigs[0];
 if(ref){
  const length=ref.bones[9].position.length()+ref.bones[10].position.length();
  const cycle=length*(1.45+.99*weight)*ref.unit;
  if(travel){
   // One clock for every mesh, including both clips during gait transitions.
   u.phase=((u.phase||0)+d/cycle)%1;
   for(const track of [g,u.previous]){
    if(!track||!/(Walk_Fwd|Jog_Fwd|Sprint)_Loop/.test(track.name))continue;
    track.pause();track.goToFrame(track.from+u.phase*(track.to-track.from));
   }
  }
  for(const rig of u.rigs){
   if(!loop||h.dash||d>=45||!u.mix)rig.anchors=null;
   rig.gait=loop&&!h.dash?{phase:u.phase||0,stride:cycle/rig.unit,run:weight,mix:u.mix,
    height,x:h.x,z:h.y,angle:Math.PI/2-u.root.rotation.y,travel}:null;
  }
 }
 if(u.previous){
  u.fade=Math.min(1,u.fade+dt/(loop?.16:.08));
  u.previous.setWeightForAllAnimatables(1-u.fade*u.fade*(3-2*u.fade));
  if(u.fade===1){u.previous.stop();u.previous=null}
 }
 g.setWeightForAllAnimatables(u.fade*u.fade*(3-2*u.fade));
}
 function autoHeroSkin(a,min,max,B,scene,file){const H=max.y-min.y,W=max.x-min.x,cx=(min.x+max.x)/2,cz=(min.z+max.z)/2;const V=(x,y,z=0)=>new B.Vector3(cx+x*W,min.y+y*H,cz+z*H);// Normalized joint landmarks measured on the individual character silhouettes.
 const [waist,shoulder,chin,arm,wrist,leg]=({
  mayk:[.31,.51,.57,.20,.30,.12],voron:[.39,.64,.70,.22,.36,.12],
  iskra:[.37,.58,.64,.23,.35,.13],oni:[.45,.69,.75,.20,.44,.12],
  zhbec:[.39,.61,.69,.19,.36,.10],nexia:[.36,.58,.66,.18,.33,.11],
  krayn:[.41,.71,.81,.24,.32,.14],
  'magnific_image-to-3d_lJQ0Xsfgv9':[.43,.69,.79,.24,.35,.14],
  'magnific_image-to-3d_WD4HkERcXe':[.39,.64,.76,.24,.30,.13]
 })[file]||[.44,.71,.82,.2,.42,.12];
 const defs=[['pelvis',-1,V(0,waist)],['spine',0,V(0,(waist+shoulder)/2)],
 ['chest',1,V(0,shoulder)],['neck',2,V(0,chin)],['head',3,V(0,chin+.045)]];
 for(const side of [-1,1]){
  const n=defs.length;
  defs.push(['shoulder'+side,2,V(side*arm,shoulder)],['elbow'+side,n,V(side*.32,(shoulder+wrist)/2)],
   ['hand'+side,n+1,V(side*.40,wrist)],['hip'+side,0,V(side*leg,waist)],
   ['knee'+side,n+3,V(side*leg*1.1,waist*.54)],['foot'+side,n+4,V(side*leg*1.18,waist*.16)]);
 }
 // Estimate lateral limb centers from actual mesh cross sections, separately per side.
 const samples=[];for(const m of a.meshes){if(!m.getTotalVertices())continue;const p=m.getVerticesData(B.VertexBuffer.PositionKind);if(!p)continue;m.computeWorldMatrix(true);const mat=m.getWorldMatrix();for(let j=0;j<p.length;j+=3){const q=B.Vector3.TransformCoordinates(B.Vector3.FromArray(p,j),mat);samples.push(q)}}
 for(const side of [-1,1]){const base=side<0?5:11;for(const [k,y,lo,hi] of [[0,shoulder,.13,.32],[1,(shoulder+wrist)/2,.21,.43],[2,wrist,.24,.49]]){const pts=samples.filter(q=>Math.abs((q.y-min.y)/H-y)<.045&&side*(q.x-cx)/W>lo&&side*(q.x-cx)/W<hi);if(pts.length>12){const median=key=>{const v=pts.map(q=>q[key]).sort((a,b)=>a-b);return v[Math.floor(v.length/2)]};defs[base+k][2]=new B.Vector3(median('x'),median('y'),median('z'))}}}
 const rigs=[];for(const m of a.meshes){if(m.skeleton||!m.getTotalVertices())continue;const p=m.getVerticesData(B.VertexBuffer.PositionKind);if(!p)continue;m.computeWorldMatrix(true);const inv=m.getWorldMatrix().clone().invert(),pts=defs.map(d=>B.Vector3.TransformCoordinates(d[2],inv)),sk=new B.Skeleton('auto-'+m.name,'auto-'+m.uniqueId,scene),bones=[];for(let i=0;i<defs.length;i++){const par=defs[i][1],v=par<0?pts[i]:pts[i].subtract(pts[par]);bones.push(new B.Bone(defs[i][0],sk,par<0?null:bones[par],B.Matrix.Translation(v.x,v.y,v.z)));}const ids=new Float32Array(p.length/3*4),weights=new Float32Array(ids.length);const world=m.getWorldMatrix();for(let j=0;j<p.length;j+=3){const q=B.Vector3.TransformCoordinates(B.Vector3.FromArray(p,j),world),y=(q.y-min.y)/H,x=(q.x-cx)/W,side=x<0?-1:1;const limb=side<0?5:11;
 let candidates=y>chin+.035?[4]:[0,1,2,3,4];
 if(y<waist+.06)candidates.push(limb+3,limb+4,limb+5);
 if(y>wrist-.075&&y<shoulder+.055&&Math.abs(x)>.12)candidates.push(limb,limb+1,limb+2);
 if(y<waist*.43)candidates=[limb+4,limb+5];
 if(y<waist*.255)candidates=[limb+5];
 let scores=candidates.map(i=>{let start=defs[i][2],d=[4,7,10,13,16].includes(i)?start:defs[i+1][2],v=d.subtract(start),f=Math.max(0,Math.min(1,B.Vector3.Dot(q.subtract(start),v)/Math.max(1e-8,v.lengthSquared()))),dist=B.Vector3.DistanceSquared(q,start.add(v.scale(f)));return [i,1/Math.pow(dist+H*H*.0008,2.25)]}).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=scores.reduce((a,b)=>a+b[1],0);for(let k=0;k<scores.length;k++){ids[j/3*4+k]=scores[k][0];weights[j/3*4+k]=scores[k][1]/sum}}m.setVerticesData(B.VertexBuffer.MatricesIndicesKind,ids,false,4);m.setVerticesData(B.VertexBuffer.MatricesWeightsKind,weights,false,4);m.numBoneInfluencers=4;m.skeleton=sk;const clearance=({krayn:.39,voron:.14,'magnific_image-to-3d_WD4HkERcXe':.49,'magnific_image-to-3d_lJQ0Xsfgv9':.42})[file]||0;
 const rig={bones,sk,clearance,rest:pts,legs:[[8,.5],[14,0]],unit:48/H};
 rigs.push(rig);
 const observer=scene.onBeforeRenderObservable.add(()=>{
  if(rig.gait&&m.isEnabled())groundCast(B,rig,rig.gait)
 });
 m.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(observer));if(file==="mayk")equipNinja(B,scene,m,sk,H);}return rigs}

function equipNinja(B,scene,m,sk,H){
 const V=B.Vector3,Q=B.Quaternion;
 const prop=new B.TransformNode('Kitsune • crescent',scene);
 prop.parent=m;prop.scaling.setAll(H);prop.rotationQuaternion=Q.Identity();
 function finish(mesh,color,glow=0){
  mesh.parent=prop;mesh.isPickable=false;
  const mat=mesh.material=new B.StandardMaterial(mesh.name,scene);
  mat.diffuseColor=B.Color3.FromHexString(color);mat.emissiveColor=mat.diffuseColor.scale(glow);
  mesh.onDisposeObservable.addOnce(()=>mat.dispose());
 }
 const band=(y,h,d,col)=>{const part=B.MeshBuilder.CreateCylinder('binding',{diameter:d,height:h,tessellation:10},scene);finish(part,col);part.position.y=y};
 band(.075,.68,.033,'#472744');
 for(const y of [-.256,-.115,.115,.31,.402])band(y,.024,.046,'#f6b344');
 function facet(points,color,depth,glow){
  const mesh=new B.Mesh('moon',scene),v=new B.VertexData(),pos=[],idx=[],norm=[];
  const n=points.length;
  for(const x of [-depth,depth])for(const [z,y] of points)pos.push(x,y,z);
  for(let i=1;i<n-1;i++)idx.push(0,i,i+1,n,n+i+1,n+i);
  for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(i,j,j+n,i,j+n,i+n)}
  B.VertexData.ComputeNormals(pos,idx,norm);v.positions=pos;v.indices=idx;v.normals=norm;v.applyToMesh(mesh);
  finish(mesh,color,glow);mesh.material.backFaceCulling=false;
 }
 facet([[-.095,.39],[.038,.405],[.15,.475],[.193,.356],[.158,.235],[.047,.302],[-.095,.32]],'#283556',.023);
 facet([[.15,.475],[.214,.368],[.158,.235],[.17,.35]],'#76eaff',.024,.55);
 facet([[0,.432],[.083,.36],[0,.288],[-.055,.36]],'#ffb446',.026);
 facet([[0,.401],[.044,.36],[0,.319],[-.029,.36]],'#ed4166',.028,.3);
 const bones=sk.bones,at=i=>bones[i].getAbsolutePosition();
 const obs=scene.onBeforeRenderObservable.add(()=>{
  if(!m.isEnabled())return;
  sk.computeAbsoluteMatrices(true);
  const r=at(7),l=at(13),shoulder=at(5),other=at(11);
  const center=V.Lerp(r,l,.32);
  center.z=Math.max(center.z,(shoulder.z+other.z)*.5+.13*H);
  const axis=r.subtract(l).scale(.5).add(new V(-.05,.21,.09).scale(H)).normalize();
  // Leave room between the head of the axe and the face during a close guard.
  const head=at(4);
  if(Math.abs(center.x-head.x)<.18*H&&center.y>head.y-.36*H)
   center.z=Math.max(center.z,head.z+.19*H);
  const a=center.add(axis.scale(.076*H)),b=center.subtract(axis.scale(.076*H));
  // Keep both grip points inside the two arm reach spheres.
  for(let k=0;k<4;k++)for(const [base,goal] of [[5,a],[11,b]]){
   const origin=at(base),diff=goal.subtract(origin),len=diff.length();
   const reach=(bones[base+1].position.length()+bones[base+2].position.length())*.995;
   if(len>reach){const shift=diff.scale((reach-len)/len);a.addInPlace(shift);b.addInPlace(shift)}
  }
  for(const [i,end,side] of [[5,a,-1],[11,b,1]]){
   const start=at(i),v=end.subtract(start),d=Math.max(1e-6,v.length()),dir=v.scale(1/d);
   const upper=bones[i+1].position.length(),lower=bones[i+2].position.length();
   const along=(upper*upper-lower*lower+d*d)/(2*d);
   const pole=new V(side,-1,-.45),bend=pole.subtract(dir.scale(V.Dot(dir,pole))).normalize();
   const elbow=start.add(dir.scale(along)).add(bend.scale(Math.sqrt(Math.max(0,upper*upper-along*along))));
   for(const [j,goal] of [[i,elbow],[i+1,end]]){
    const origin=at(j),before=at(j+1).subtract(origin).normalize(),after=goal.subtract(origin).normalize();
    const q=Q.Identity();Q.FromUnitVectorsToRef(before,after,q);
    bones[j].setRotationQuaternion(q.multiply(bones[j].getRotationQuaternion(B.Space.WORLD)),B.Space.WORLD);
    sk.computeAbsoluteMatrices(true);
   }
  }
  prop.position.copyFrom(V.Center(a,b));
  const right=V.Cross(axis,Math.abs(axis.z)>.985?V.Right():V.Forward()).normalize();
  // Align each mitten to the shaft without inheriting the source sword wrist twist.
  for(const i of [7,13]){
   const side=i===7?-1:1;
   const palm=at(i).subtract(at(i-1)).normalize();
   const across=V.Cross(axis,palm);
   if(across.lengthSquared()<.001)continue;
   across.normalize();
   const normal=V.Cross(across,axis).normalize();
   const grip=Q.RotationQuaternionFromAxis(axis.scale(side),normal.scale(-1),across.scale(side));
   const old=bones[i].getRotationQuaternion(B.Space.WORLD);
   bones[i].setRotationQuaternion(Q.Slerp(old,grip,.52),B.Space.WORLD);
  }
  prop.rotationQuaternion.copyFrom(Q.RotationQuaternionFromAxis(right,axis,V.Cross(right,axis)));
  prop.metadata={gap:Math.max(V.Distance(at(7),a),V.Distance(at(13),b))/H};
 });
 m.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
}
