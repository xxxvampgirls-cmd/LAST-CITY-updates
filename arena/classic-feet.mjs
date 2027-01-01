import {soleStyle} from './classic-personality.mjs?v=1';
// Contact solver in bind-mesh space. The torso and arm tracks come from UAL.
// A planted ankle moves backwards by exactly the distance the root travelled.
export function footPath(phase,stride,run,length,duty=.55-.19*run){
 if(phase<duty)return [(duty/2-phase)*stride,0,true];
 const u=(phase-duty)/(1-duty);
 const s=u*u*(3-2*u);
 // Match ground-relative velocity through toe-off and landing.
 return [stride*(s-.5*duty-u*(1-duty)),16*u*u*(1-u)*(1-u)*length*(.21+.15*run),false];
}
// Direction in heading space. Applies to visual feet only, so facing a target
// while retreating no longer plays a forward gait in the opposite direction.
export function strideMotion({dx,dz,angle}){
 const n=Math.hypot(dx,dz);
 if(!Number.isFinite(n)||n<.0001)return {fore:1,side:0};
 const sin=Math.sin(angle),cos=Math.cos(angle);
 return {fore:(dx*cos+dz*sin)/n,side:(dx*sin-dz*cos)/n};
}

// Release the planted ankle in world space only while the foot is lifted.
// Limit the residual on sharp turns instead of snapping back to the rest pose.
export function settleStance(pin,x,z,span,age){
 const dx=pin.x-x,dz=pin.z-z,d=Math.hypot(dx,dz);
 if(!(span>0)||d>span*.8||age>=.15)return null;
 const u=Math.max(0,age/.15),fade=1-u*u*(3-2*u);
 // A reachable stance must stay fixed even when the predicted toe moves.
 const hold=fade;
 return {x:x+dx*hold,z:z+dz*hold,lift:Math.min(d*.28,span*.08)*Math.sin(Math.PI*u)};
}
export function groundCast(B,rig,gait){
 const {sk,bones,legs,rest,unit}=rig,{phase,stride,run,mix,height,x,z,angle}=gait;
 const V=B.Vector3,Q=B.Quaternion;
 const abs=i=>bones[i].getAbsolutePosition();
 sk.computeAbsoluteMatrices(true);
 const pelvis=bones[0],original=pelvis.position.clone();
 let level=rest[0].y+rig.clearance/unit;
 const direction=gait.direction??{fore:1,side:0};
 const [liftScale,offsetStyle]=soleStyle[gait.personalityId]??[1,0];
 const duty=Math.max(.30,Math.min(.65,.55-.19*run+(gait.duty??0)));
 const lateral=gait.stanceLock?(rig.lateralSign??1):1;
 const rootFloor=height(x,z),goals=[];
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const anchors=rig.anchors??=new Map();
 for(const [index,offset] of legs){
  const hip=abs(index),ankle=rest[index+2];
  const a=bones[index+1].position.length(),b=bones[index+2].position.length(),len=a+b;
  const [fore,lift,plant]=footPath((phase+offset+(offset?offsetStyle:0)+1)%1,stride,run,len,duty);
  const target=ankle.clone();target.z+=fore*mix*direction.fore;
  target.x+=fore*mix*direction.side*lateral;target.y+=lift*mix*liftScale;
  const across=(target.x-rest[0].x)*unit*lateral,along=(target.z-rest[0].z)*unit;
  let wx=x+cos*along+sin*across,wz=z+sin*along-cos*across;
  const pin=anchors.get(index);
  if(gait.stanceLock){
   const pinned=plant&&gait.travel;
   const q=pin&&(pinned||!gait.travel)?settleStance(pin,wx,wz,len*unit,pinned?0:gait.stopAge):null;
   if(q){
    const tx=rest[0].x+lateral*((q.x-x)*sin-(q.z-z)*cos)/unit;
    const tz=rest[0].z+((q.x-x)*cos+(q.z-z)*sin)/unit;
    // Leave vertical reach for knee flexion. Never stretch a bone to hold a pin.
    if((tx-hip.x)**2+(tz-hip.z)**2<=(.85*len)**2){
     wx=q.x;wz=q.z;target.y+=q.lift/unit;target.x=tx;target.z=tz;
    }else anchors.delete(index);
   }else if(pinned)anchors.set(index,{x:wx,z:wz});
   else anchors.delete(index);
  }else if(plant&&gait.travel){
   if(pin&&Math.hypot(pin.x-wx,pin.z-wz)<len*unit*.42){
    wx=pin.x;wz=pin.z;
    target.x=rest[0].x+((wx-x)*sin-(wz-z)*cos)/unit;
    target.z=rest[0].z+((wx-x)*cos+(wz-z)*sin)/unit;
   }else anchors.set(index,{x:wx,z:wz});
  }else anchors.delete(index);
  const floor=height(wx,wz);
  const slope=Math.min(3,Math.max(-3,floor-rootFloor))/unit;
  target.y+=slope+rig.clearance/unit;
  const horizontal=(target.x-hip.x)**2+(target.z-hip.z)**2;
  const reach=Math.sqrt(Math.max(.01*len*len,(len*.998)**2-horizontal));
  level=Math.min(level,target.y+reach-(hip.y-original.y));
  goals.push({index,target,a,b,plant,fore,lift});
 }
 const legLength=goals[0].a+goals[0].b;
 // Retain authored compression but keep both hip-to-ankle distances reachable.
 const compression=Math.max(-legLength*.11,Math.min(0,original.y-rest[0].y));
 pelvis.position=new V(original.x,Math.min(level,rest[0].y+rig.clearance/unit+compression*mix),original.z);
 sk.computeAbsoluteMatrices(true);
 for(const {index,target,a,b} of goals){
  const hip=abs(index),v=target.subtract(hip),d=Math.max(.00001,v.length()),dir=v.scale(1/d);
  const along=(a*a-b*b+d*d)/(2*d);
  const bend=new V(index===8?-.055:.055,0,1);
  const knee=hip.add(dir.scale(along)).add(bend.subtract(dir.scale(V.Dot(bend,dir))).normalize().scale(Math.sqrt(Math.max(0,a*a-along*along))));
  for(const [j,end] of [[index,knee],[index+1,target]]){
   const start=abs(j),r=Q.Identity();
   Q.FromUnitVectorsToRef(abs(j+1).subtract(start).normalize(),end.subtract(start).normalize(),r);
   bones[j].setRotationQuaternion(r.multiply(bones[j].getRotationQuaternion(B.Space.WORLD)),B.Space.WORLD);
   sk.computeAbsoluteMatrices(true);
  }
  bones[index+2].setRotationQuaternion(Q.Identity(),B.Space.WORLD);
 }
}

// Imported glTF animations write TransformNodes. Solve on these nodes after
// clip sampling, before Babylon prepares the skin palette for rendering.
export function bindFeet(B,scene,root,sk,type){
 if(!sk)return;
 const V=B.Vector3,Q=B.Quaternion;
 const nodes=new Map(sk.bones.map(b=>[b.name.replace(/^jungle-/,''),b.getTransformNode()]));
 const legs=[],fox=type==='fox',boss=type==='lord'||type==='lord2';
 function world(n){n.computeWorldMatrix(true);return n.getAbsolutePosition().clone()}
 const inv=root.computeWorldMatrix(true).clone().invert();
 function leg(hi,kn,an,phase,sign){
  const a=nodes.get(hi),b=nodes.get(kn),c=nodes.get(an);
  if(!a||!b||(!c&&!fox))return;
  const start=world(a),middle=world(b),end=c?world(c):new V(middle.x,root.position.y,middle.z);
  const heel=V.TransformCoordinates(end,inv);
  const len=V.Distance(start,middle)+V.Distance(middle,end);
  const neutral=c?c.absoluteRotationQuaternion.clone():null;
  legs.push({a,b,c,heel,len,phase,sign,neutral,tip:c?null:V.TransformCoordinates(end,b.getWorldMatrix().clone().invert())})
 }
 for(const s of ['L','R']){
  const offset=s==='L'?0:.5;
  if(fox){
   leg('FrontUpperLeg_'+s,'FrontLowerLeg_'+s,null,offset,-1);
   leg('BackUpperLeg_'+s,'BackLowerLeg_'+s,null,offset+.5,1)
  }else if(boss)leg(s+'_Hip',s+'_Knee',s+'_Ankle',offset,1);
  else for(let j=0;j<(type==='juk'?3:2);j++){
   const n=s+'_Leg'+j+'_';leg(n+'Hip',n+'Knee',n+'Foot',offset+j*.5,s==='L'?-1:1)
  }
 }
 if(!legs.length)return;
 const m=root.getChildMeshes().find(m=>m.skeleton===sk&&!/LOD1/i.test(m.name));
 const plant=m&&floorContact(m,root,(x,z)=>state.height(x,z),boss?7:fox?1:4);
 const state={on:false,phase:0,run:false,stride:0,height:null};
 function aim(node,childVector,target){
  const dest=V.TransformCoordinates(target,node.getWorldMatrix().clone().invert()).normalize();
  const q=Q.Identity();Q.FromUnitVectorsToRef(childVector.normalizeToNew(),dest,q);
  const rot=node.rotationQuaternion||Q.FromEulerVector(node.rotation);
  node.rotationQuaternion=rot.multiply(q).normalize();
  node.computeWorldMatrix(true)
 }
 const obs=scene.onBeforeRenderObservable.add(()=>{
  if(!state.on||!root.isEnabled())return;
  const matrix=root.computeWorldMatrix(true);
  const f=new V(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
  const across=new V(f.z,0,-f.x);
  for(const {a,b,c,heel,phase,sign,neutral,tip} of legs){
   const h=world(a),mid=world(b),end=c?world(c):V.TransformCoordinates(tip,b.getWorldMatrix());
   const l1=V.Distance(h,mid),l2=V.Distance(mid,end),len=l1+l2;
   const [forward,lift]=footPath((state.phase+phase)%1,state.stride,state.run,len,fox&&state.run?.20:undefined);
   const goal=V.TransformCoordinates(heel,matrix).addInPlace(f.scale(forward));
   const terrain=state.height?state.height(goal.x,goal.z):root.position.y;
   goal.y+=lift+terrain-root.position.y;
   const line=goal.subtract(h),d=Math.max(.0001,line.length()),dir=line.scale(1/d);
   const pole=(boss||fox?f:across).scale(sign);
   const bend=pole.subtract(dir.scale(V.Dot(pole,dir))).normalize();
   const along=(l1*l1-l2*l2+d*d)/(2*d);
   const joint=h.add(dir.scale(along)).add(bend.scale(Math.sqrt(Math.max(0,l1*l1-along*along))));
   aim(a,b.position,joint);world(b);aim(b,c?c.position:tip,goal);
   if(c){
    const parent=b.absoluteRotationQuaternion.clone().invert();
    c.rotationQuaternion=parent.multiply(root.absoluteRotationQuaternion).multiply(neutral);
    c.computeWorldMatrix(true)
   }
  }
  if(state.height)plant?.();
 });
 root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
 return state;
}

// Cache the lowest bind vertices in a small sole grid. Evaluate only these
// vertices against the current skin palette; never read back the GPU mesh.
export function floorContact(mesh,root,height,limit){
 const p=mesh.getVerticesData('position'),idx=mesh.getVerticesData('matricesIndices'),weights=mesh.getVerticesData('matricesWeights');
 if(!p||!idx||!weights)return ()=>{};
 const bounds=mesh.getBoundingInfo().boundingBox,lo=bounds.minimum,hi=bounds.maximum;
 const grid=new Map();
 for(let i=0;i<p.length;i+=3){
  if(p[i+1]>lo.y+(hi.y-lo.y)*.045)continue;
  const key=Math.floor(10*(p[i]-lo.x)/(hi.x-lo.x))*32+Math.floor(8*(p[i+2]-lo.z)/(hi.z-lo.z));
  if(!grid.has(key)||p[i+1]<p[grid.get(key)+1])grid.set(key,i);
 }
 // Cache nonzero skin influences at bind time; support the GPU's extra four slots.
 const extra=mesh.numBoneInfluencers>4,ix2=extra?mesh.getVerticesData('matricesIndicesExtra'):null,w2=extra?mesh.getVerticesData('matricesWeightsExtra'):null;
 if(extra&&(!ix2||!w2||ix2.length!==idx.length||w2.length!==weights.length))return ()=>{};
 const count=Math.max(0,Math.min(8,mesh.numBoneInfluencers??4));
 const probes=Array.from(grid.values(),i=>{
  const offsets=[],factors=[],j=i/3*4;
  for(let k=0;k<count;k++){
   const q=j+k%4,f=(k<4?weights:w2)[q];if(!f)continue;
   offsets.push((k<4?idx:ix2)[q]*16);factors.push(f);
  }
  return {i,offsets,factors};
 });
 return ()=>{
  if(!probes.length)return;
  const sk=mesh.skeleton;
  sk.prepare(true);
  const matrices=sk.getTransformMatrices(mesh),w=mesh.computeWorldMatrix(true).m;
  let gap=Infinity;
  for(const {i,offsets,factors} of probes){
   let x=0,y=0,z=0;
   for(let j=0;j<offsets.length;j++){
    const f=factors[j],n=offsets[j];
    x+=f*(p[i]*matrices[n]+p[i+1]*matrices[n+4]+p[i+2]*matrices[n+8]+matrices[n+12]);
    y+=f*(p[i]*matrices[n+1]+p[i+1]*matrices[n+5]+p[i+2]*matrices[n+9]+matrices[n+13]);
    z+=f*(p[i]*matrices[n+2]+p[i+1]*matrices[n+6]+p[i+2]*matrices[n+10]+matrices[n+14]);
   }
   const X=x*w[0]+y*w[4]+z*w[8]+w[12],Y=x*w[1]+y*w[5]+z*w[9]+w[13],Z=x*w[2]+y*w[6]+z*w[10]+w[14];
   gap=Math.min(gap,Y-height(X,Z));
  }
  if(Number.isFinite(gap))root.position.y-=Math.max(-limit,Math.min(limit,gap));
 }
}
