import {makeCorpseContact} from './classic-hero-death.mjs?v=1';
/* Quaternius CC0 skinned wolf, one asset container and a bounded cloned rig pool. */
const CLIPS=['Attack','Death','Eating','Gallop','Gallop_Jump','Idle_HitReact_Left','Idle_HitReact_Right','Jump_ToIdle','Walk','Idle_2_HeadLow','Idle_2','Idle'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createNightHuntView(B,scene,ground,shadow=()=>null){
 const slots=new Map(),palettes=new Map();let source=null,pending=null,error=null,disposed=false,worldId=null,lastTime=0;
 const color=(r,g,b)=>new B.Color3(r,g,b),rootDir=new URL('./',import.meta.url).href;
 async function prepare(){
  if(disposed||source||pending||error)return pending;
  pending=B.SceneLoader.LoadAssetContainerAsync(rootDir,'classic-night-wolf.glb',scene).then(a=>{
   if(disposed){a.dispose();return}
   for(const g of a.animationGroups)g.stop();
   if(!a.skeletons.length||!CLIPS.every(n=>a.animationGroups.some(g=>g.name===n)))throw new Error('Night wolf missing authored skin/clips');
   source=a
  }).catch(e=>{error=String(e);console.warn('Night Hunt wolf asset:',e)}).finally(()=>{pending=null});
  return pending;
 }
 function palette(m,leader){
  if(!m)return m;const id=m.uniqueId+':'+Number(leader);if(palettes.has(id))return palettes.get(id);
  const out=m.clone('night-'+(leader?'leader-':'hunter-')+m.name),name=m.name.toLowerCase();
  out.metallic=0;out.roughness=.87;
  if(name.includes('eyes')){out.albedoColor=leader?color(.95,.35,.07):color(.13,.75,.95);out.emissiveColor=leader?color(.9,.27,.035):color(.06,.62,.96);out.emissiveIntensity=1.30;out.roughness=.47;}
  else if(name.includes('nose'))out.albedoColor=color(.025,.022,.022);
  else if(name.includes('light'))out.albedoColor=leader?color(.34,.24,.19):color(.25,.32,.39);
  else out.albedoColor=leader?color(.14,.105,.09):color(.085,.115,.165);
  palettes.set(id,out);return out
 }
 function shapeLeader(m,materialName){
  if(!/main/i.test(materialName)||/eye|nose/i.test(materialName))return;
  // Mesh coordinates are source-local: long axis Y, upright Z. Preserve skin weights and topology.
  m.makeGeometryUnique();
  const p=m.getVerticesData(B.VertexBuffer.PositionKind),idx=m.getIndices();
  if(!p||!idx)return;
  const pos=Float32Array.from(p),colors=new Float32Array(p.length/3*4);colors.fill(1);
  for(let i=0,j=0;i<pos.length;i+=3,j+=4){const x=pos[i],y=pos[i+1],z=pos[i+2];
   const neck=Math.exp(-(((y+.009)/.006)**2))*clamp((z-.010)/.012,0,1);
   const paw=Math.exp(-(((z-.002)/.004)**2));
   pos[i]=x*(1+.28*neck+.16*paw);pos[i+2]=z+.0021*neck;
   // A narrow red-brown healed cheek mark on the left fur, not an added primitive.
   if(x<-.0017&&y<-.015&&y>-.0215&&z>.016&&z<.024&&Math.abs(z-(.020+(y+.018)*.65))<.0007){
    colors[j]=1;colors[j+1]=.48;colors[j+2]=.39;
   }
  }
  const normals=new Float32Array(pos.length);B.VertexData.ComputeNormals(pos,idx,normals);
  m.setVerticesData(B.VertexBuffer.PositionKind,pos,true);m.setVerticesData(B.VertexBuffer.NormalKind,normals,true);m.setVerticesData(B.VertexBuffer.ColorKind,colors,true);
 }
 function spawn(w){
  if(!source||slots.size>=10)return null;
  const root=new B.TransformNode('night-wolf-'+w.id,scene),offset=new B.TransformNode('night-wolf-offset-'+w.id,scene);offset.parent=root;
  const inst=source.instantiateModelsToScene(n=>'night-'+w.id+'-'+n,false,{doNotInstantiate:true});
  let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity),tri=0,meshes=[];
  for(const n of inst.rootNodes){n.parent=offset;for(const m of n.getChildMeshes(false)){
   if(!m.getTotalVertices())continue;m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,b.minimumWorld);max=B.Vector3.Maximize(max,b.maximumWorld);
   tri+=m.getTotalIndices()/3;meshes.push(m);m.isPickable=false;m.receiveShadows=true;const matName=m.material?.name||'';
   if(w.leader)shapeLeader(m,matName);m.material=palette(m.material,w.leader);
  }}
  if(!Number.isFinite(min.y)||max.y-min.y<.01){root.dispose();inst.animationGroups.forEach(g=>g.dispose());inst.skeletons.forEach(s=>s.dispose());throw new Error('Invalid wolf model bounds')}
  offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);
  const k=25*(w.leader?1.35:1)/(max.y-min.y);root.scaling.setAll(k);
  const clips=new Map(CLIPS.map(n=>[n,inst.animationGroups.find(g=>g.name.endsWith('-'+n))||inst.animationGroups.find(g=>g.name===n)]));
  if(!clips.get('Walk')||!clips.get('Attack'))throw new Error('Wolf animation clone missing');
  inst.animationGroups.forEach(g=>g.stop());root.setEnabled(false);
  const neckNodes=[...new Set(inst.animationGroups.flatMap(g=>g.targetedAnimations.map(a=>a.target)))].filter(n=>n.rotationQuaternion&&/(?:neck[123]|-head)$/i.test(n.name));
  const u={root,offset,fit:[max.x-min.x,max.y-min.y,max.z-min.z],groups:inst.animationGroups,skeletons:inst.skeletons,clips,meshes,tri,k,neckNodes,active:null,clip:null,serial:-1,phase:0,travel:w.travel||0,lastPose:-Infinity,visible:false,shadowed:false,blend:1,prior:[],yaw:null};
  // Cache the existing bone-weighted surface probes (valid for Z-up fur).
  // Unlike the humanoid sole sampler, this also follows a rolling body.
  u.contact=makeCorpseContact(meshes.filter(m=>m.skeleton&&m.getTotalVertices()>100),root,ground);
  u.lift=0;
  slots.set(w.id,u);return u
 }
 // Compile the real rig/material variants once without retaining a dummy wolf.
 // The source container stays cached for the ordinary night spawn.
 async function preflight(){
  await prepare();if(!source||disposed)return false;
  for(const leader of [false,true]){
   const id='shader-preflight-'+Number(leader);let u=null;
   try{
    u=spawn({id,leader,travel:0});if(!u)continue;
    const s=shadow();if(s&&scene.shadowsEnabled)for(const m of u.meshes)s.addShadowCaster(m,false);
    for(const m of u.meshes){
     if(!m.material)continue;
     const old=m.visibility;try{
      m.visibility=1;await m.material.forceCompilationAsync(m,{useInstances:false});
      m.visibility=.5;await m.material.forceCompilationAsync(m,{useInstances:false});
     }finally{m.visibility=old;}
    }
   }finally{if(u){disposeSlot(u);slots.delete(id);}}
  }
  return true;
 }
 function hide(u){u.root.setEnabled(false);u.visible=false;u.active?.stop();u.active=null;u.clip=null;u.serial=-1;u.shadowed=false;const s=shadow();if(s)for(const m of u.meshes)s.removeShadowCaster(m,false);}
 function disposeSlot(u){hide(u);u.groups.forEach(g=>g.dispose());u.skeletons.forEach(s=>s.dispose());u.root.dispose()}
 function sync(world,v){
  if(disposed)return;
  if(worldId!==world.id){for(const u of slots.values())disposeSlot(u);slots.clear();worldId=world.id;}
  const wolves=v.nightWolves||[],t=v.heroTime??v.time;
  if(world.index!==0||!v.nightLairs?.length){for(const u of slots.values())if(u.visible)hide(u);return}
  if(wolves.length||v.time%480>=320)void prepare();
  if(!source)return;
  const dt=clamp(t-lastTime,0,.10);lastTime=t;const visible=new Set();
  for(const w of wolves){
   if(!w.exposed)continue;const d=Math.hypot(w.x-v.cam.x,w.y-v.cam.y);
   if(d>650)continue;
   let u=slots.get(w.id);
   try{u??=spawn(w)}catch(e){error=String(e);console.warn('Night Hunt clone:',e);continue}
   if(!u)continue;visible.add(w.id);u.root.setEnabled(true);u.visible=true;
   const floor=ground(w.x,w.y);u.root.position.set(w.x,floor+u.lift,w.y);
   const yaw=Math.PI/2-(w.angle||0);u.yaw??=yaw;u.yaw+=Math.atan2(Math.sin(yaw-u.yaw),Math.cos(yaw-u.yaw))*(1-Math.exp(-Math.max(.014,dt)*16));u.root.rotation.y=u.yaw;
   if(!u.shadowed){const s=shadow();if(s&&scene.shadowsEnabled){for(const m of u.meshes)s.addShadowCaster(m,false);u.shadowed=true}}
   const age=Math.max(0,v.time-w.actionAt),travel=w.travel||0,delta=Math.max(0,Math.min(35,travel-u.travel));u.travel=travel;
   let action=w.hp<=0?'Death':w.action;
   if(action==='Howl')action='Idle_2';if(w.hp>0&&w.flash>v.time&&!w.windup&&w.action!=='Howl')action=w.i%2?'Idle_HitReact_Left':'Idle_HitReact_Right';
   const moving=action==='Walk'||action==='Gallop';if(moving)u.phase=(u.phase+delta/((action==='Gallop'?62:34)*(w.leader?1.35:1)))%1;
   const g=u.clips.get(action)||u.clips.get('Idle'),changed=g!==u.active||u.serial!==w.serial;
   if(changed){
    u.prior=u.active?[...new Set(g.targetedAnimations.map(a=>a.target))].filter(n=>n.rotationQuaternion&&n.position).map(n=>({n,r:n.rotationQuaternion.clone(),p:n.position.clone()})):[];
    u.active?.stop();g.start(false,1,g.from,g.to);g.pause();u.active=g;u.clip=action;u.serial=w.serial;u.blend=u.prior.length?0:1;
   }
   // Keep movement at 18Hz outside the main combat camera; transforms remain per frame.
   if(!changed&&d>260&&t-u.lastPose<1/18)continue;u.lastPose=t;
   let f=0;
   if(moving)f=u.phase;
   else if(action==='Attack')f=clamp(age/(w.windup?.kind==='heavy'?1.1:1.04),0,1);
   else if(action==='Gallop_Jump')f=clamp(age/.83,0,1);
   else if(action==='Death')f=clamp(age/1.04,0,1);
   else if(action.includes('HitReact'))f=clamp(1-(w.flash-v.time)/.16,0,1);
   else f=(age/(action==='Idle_2_HeadLow'?4:3.33)+w.i*.11)%1;
   g.goToFrame(g.from+(g.to-g.from)*f);
   if(w.action==='Howl'&&w.hp>0){const weight=Math.sin(Math.PI*clamp(age/.72,0,1));for(const n of u.neckNodes){const rotation=B.Quaternion.RotationAxis(B.Axis.X,-.14*weight);n.rotationQuaternion.multiplyInPlace(rotation);}}
   if(u.blend<1){u.blend=Math.min(1,u.blend+Math.max(.016,dt)/.13);const m=u.blend*u.blend*(3-2*u.blend);for(const a of u.prior){B.Quaternion.SlerpToRef(a.r,a.n.rotationQuaternion,m,a.n.rotationQuaternion);B.Vector3.LerpToRef(a.p,a.n.position,m,a.n.position)}if(u.blend===1)u.prior=[];}
   // The correction is sampled with the animation, including the far-distance
   // 18Hz pose budget. Never lower an airborne pose or accumulate correction.
   u.root.position.y=floor;u.contact(0);
   u.lift=clamp(u.root.position.y-floor,0,3.5);u.root.position.y=floor+u.lift;
   const alpha=w.hp<=0?Math.max(0,1-Math.max(0,age-1.04)/.41):1;for(const m of u.meshes)m.visibility=alpha;
  }
  for(const [id,u] of slots)if(!visible.has(id)&&u.visible)hide(u);
 }
 return {sync,prepare,preflight,info(){const vis=[...slots.values()].filter(u=>u.visible);return {loaded:!!source,sourceBones:source?.skeletons[0]?.bones.length||0,visible:vis.length,pool:slots.size,triangles:vis.reduce((n,u)=>n+u.tri,0),skeletons:vis.map(u=>u.skeletons[0]?.bones.length||0),actions:vis.map(u=>u.clip),rigFits:vis.map(u=>u.fit),fallback:!!error,error}},dispose(){disposed=true;for(const u of slots.values())disposeSlot(u);slots.clear();for(const m of palettes.values())m.dispose();palettes.clear();source?.dispose();source=null}};
}
