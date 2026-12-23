import {makeCorpseContact} from './classic-hero-death.mjs?v=1';
import {floorContact} from './classic-feet.mjs?v=monster1';
const sat=x=>Math.max(0,Math.min(1,x)),smooth=t=>t*t*(3-2*t);
const GAIT={Walk:42,Return:45,Run:62,Circle:44,Stalk:45};
const LOOPS=new Set(['Idle','IdleRelax','IdleAlert',...Object.keys(GAIT)]);
const TIME={Warning:.57,Lunge:.32,Bite:.64,Recover:.55,Hit:.22,Stagger:.35,Death:1.5,Respawn:.9};
const SCARAB_GAIT={Walk:24,Return:29,Run:36},LORD_GAIT={Walk:63,Return:63,Run:80},PLASMA_GAIT={Walk:36,Return:39,Run:57,Backstep:38};
const FALLBACK={Listen:'Scan',IdleRelax:'Idle',IdleAlert:'Idle',Scan:'Listen',Stretch:'Idle',Yawn:'Stretch',Stalk:'Walk',Circle:'Walk',Return:'Walk',Recover:'IdleAlert',Stagger:'Hit',Respawn:'Idle',Bite:'Lunge',Bask:'IdleRelax',FlickTongue:'Sniff',TailCurl:'Stretch',Breathe:'Idle',Backstep:'Walk',Antenna:'Scan',CleanMandibles:'Scan',Rattle:'Alert',Sleep:'Idle'};
const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
export function selectWolfClip(name,names){return names.has(name)?name:names.has(FALLBACK[name])?FALLBACK[name]:names.has('Idle')?'Idle':names.keys().next().value;}
export function createCyberwolfView(B,scene,height,species='cyberwolf'){
 const scarab=species==='scarab',lord=species==='lord',drone=species==='hunterdrone',plasma=species==='plasmabeast',gait=drone?{Walk:43,Run:50,Return:45}:plasma?PLASMA_GAIT:lord?LORD_GAIT:scarab?SCARAB_GAIT:GAIT,
 timing=drone?{...TIME,Warning:.70,Discharge:.60,Recover:.53,Hit:.24,Death:1.63,Respawn:.97}:plasma?{...TIME,Warning:.81,Discharge:.68,Recover:.49,Hit:.23,Death:1.73,Respawn:1.1}:lord?{...TIME,Slam:1.04,Sweep:1.08,Pulse:1.10,Stomp:.9,Enrage:.96,Recover:.70,Death:2.35,Respawn:1.35}:scarab?{...TIME,Warning:.78,Charge:.36,Bite:.61,Shell:.92,Recover:.65,Hit:.27,Death:1.71,Respawn:1}:TIME,
 model=drone?'Дрон-охотник · оригинальная GLB':plasma?'Плазмозверь · оригинальная GLB':lord?'Механический Лорд · оригинальная GLB':scarab?'Скарабей · оригинальная GLB':'Киберволк · оригинальная GLB',
 file=new URL('./classic-monsters/'+species+'.glb.gz?v=4',import.meta.url);
 let bank,pending,disposed=false,worldId;
 const wolves=new Map();
 async function readWolf(){
   const res=await fetch(file);
   if(!res.ok)throw new Error(species+' '+res.status);
   const bytes=new Uint8Array(await res.arrayBuffer());
   const decoded=bytes[0]===0x1f&&bytes[1]===0x8b?
    await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
   const src=URL.createObjectURL(new Blob([decoded],{type:'model/gltf-binary'}));
   try{return await B.SceneLoader.LoadAssetContainerAsync('',src,scene,undefined,'.glb');}
   finally{URL.revokeObjectURL(src);}
 }
 function prepare(){
  return pending??=readWolf()
   .then(a=>{if(disposed){a.dispose();return false}for(const m of a.materials){
    if(/graphite|underframe/i.test(m.name)&&m.emissiveColor)m.emissiveColor=new B.Color3(.055,.083,.094);
    if(/Moonlit/i.test(m.name)&&m.emissiveColor)m.emissiveColor=new B.Color3(.042,.076,.080);
    if(plasma&&/iridescent|quartz/i.test(m.name)&&m.emissiveColor)m.emissiveColor=new B.Color3(.14,.044,.12);
   }bank=a;return true})
   .catch(e=>{console.warn('Classic '+species+' asset fallback:',String(e?.message||e));return false});
 }
 const alertMat=new B.StandardMaterial('wolf warning lacquer',scene);
 alertMat.disableLighting=true;alertMat.emissiveColor=new B.Color3(1,plasma?.31:lord?.52:scarab?.61:.36,plasma?.79:lord?.46:scarab?.12:.16);alertMat.alpha=.65;alertMat.backFaceCulling=false;alertMat.disableDepthWrite=true;
 const sparks=B.MeshBuilder.CreatePolyhedron('wolf pooled sparks',{type:1,size:1},scene),smat=new B.StandardMaterial('wolf jade sparks',scene);
 smat.emissiveColor=new B.Color3(.32,.42,.40);sparks.material=smat;sparks.isPickable=false;sparks.alwaysSelectAsActiveMesh=true;
 const matrices=new Float32Array(80*16),colors=new Float32Array(80*4);
 sparks.thinInstanceSetBuffer('matrix',matrices,16,false);sparks.thinInstanceSetBuffer('color',colors,4,false);sparks.thinInstanceCount=0;sparks.setEnabled(false);
 function instance(z){
  const r=new B.TransformNode('classic-'+species+'-'+z.owner,scene);
  const a=bank.instantiateModelsToScene(n=>n,false,{doNotInstantiate:true}),meshes=[];
  let lo=Infinity,hi=-Infinity;
  for(const n of a.rootNodes){n.parent=r;for(const m of n.getChildMeshes(false)){
   if(!m.getTotalVertices())continue;meshes.push(m);m.isPickable=false;
   m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;lo=Math.min(lo,b.minimumWorld.y);hi=Math.max(hi,b.maximumWorld.y);
  }}
  if(!Number.isFinite(lo)||hi-lo<.001){a.animationGroups.forEach(g=>g.dispose());a.skeletons.forEach(s=>s.dispose());r.dispose();return null}
  const scale=(drone?39:plasma?34:lord?(z.siegeLord?82:108):scarab?34:44)/(hi-lo);r.scaling.setAll(scale);
  const names=new Map(a.animationGroups.map(g=>[g.name,g])),targets=new Map();
  for(const g of names.values()){
   g.stop();for(const {target} of g.targetedAnimations)
    if(target?.position&&target.rotationQuaternion&&!targets.has(target))targets.set(target,{target,p:new B.Vector3(),q:new B.Quaternion()});
  }
  const skin=meshes.filter(m=>m.skeleton).sort((a,b)=>b.getTotalVertices()-a.getTotalVertices())[0];
  const foot=skin?floorContact(skin,r,height,2.2):null;
  const warning=new B.Mesh('cyberwolf pounce warning',scene);warning.material=alertMat;warning.isPickable=false;warning.setEnabled(false);
  const u={r,warning,a,names,targets,meshes,lo,scale,phase:0,travel:z.travel||0,serial:-1,active:null};
  u.obs=scene.onBeforeRenderObservable.add(()=>{
   if(!u.r.isEnabled()||!u.plant)return;
   if(u.sakuraLord){
    // The native Lord's broad armored feet exceed the single-mesh sole probe.
    u.groundContact??=makeCorpseContact(meshes.filter(m=>m.skeleton&&m.getTotalVertices()),r,height);
    const y=r.position.y;u.groundContact(0);r.position.y=y+Math.max(0,Math.min(5,r.position.y-y));
   }else foot?.();
  });
  return u;
 }
 function discard(u){
   scene.onBeforeRenderObservable.remove(u.obs);u.warning.dispose();u.a.animationGroups.forEach(g=>g.dispose());
   u.a.skeletons.forEach(s=>s.dispose());u.r.dispose();
 }
 function clear(){
  for(const u of wolves.values())discard(u);
  wolves.clear();
 }
 function warn(u,z,t){
  const q=z.attackTelegraph;
  if(!q||t>=q.until||!z.hp){u.warning.setEnabled(false);return;}
  const p=[],i=[],co=Math.cos(q.angle),si=Math.sin(q.angle),len=q.reach;
  function vertex(x,y){const a=q.x+x*co-y*si,b=q.y+x*si+y*co;return[a,height(a,b)+.72,b];}
  function tri(a,b,c){const k=p.length/3;p.push(...vertex(...a),...vertex(...b),...vertex(...c));i.push(k,k+2,k+1);}
  if(q.kind){
   const start=q.arc?-q.arc:-Math.PI,end=q.arc?q.arc:Math.PI,outer=q.radius,inner=q.inner||0,partials=q.arc?18:40;
   const pt=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
   const band=(r,w,a,b)=>{tri(pt(r-w,a),pt(r,a),pt(r,b));tri(pt(r-w,a),pt(r,b),pt(r-w,b));};
   for(let j=0;j<partials;j++){
    const a=start+(end-start)*j/partials,b=start+(end-start)*(j+1)/partials;
    band(outer,3.4,a,b);
    if(inner)band(inner+3,3,a,b);
    if(j%3===0)band(outer-7,4,a,b);
   }
   if(q.arc)for(const d of [-1,1]){
    tri([0,0],pt(outer,q.arc*d),pt(outer,(q.arc-.035)*d));
   }
  }else for(const s of [-1,1]){
   const w=q.halfWidth*s;tri([6,w*.48],[len-7,w],[len-4,w*.92]);tri([6,w*.48],[len-4,w*.92],[6,w*.36]);
   for(let j=1;j<=3;j++){const x=len*(.20+j*.18);tri([x-9,s*10],[x,s],[x+5,s]);tri([x-9,s*10],[x+5,s],[x-6,s*13]);}
  }
  if(u.warning.getTotalVertices()!==p.length/3){
   const d=new B.VertexData();d.positions=p;d.indices=i;d.normals=p.map((_,k)=>k%3===1?1:0);d.applyToMesh(u.warning,true);
  }else u.warning.updateVerticesData('position',p,true);
  alertMat.alpha=.39+.37*sat((t-q.started)/(q.until-q.started));u.warning.setEnabled(true);
 }
 function motes(zs,t,v){
  const cap=v.fxBudget==='Low'?25:v.fxBudget==='Medium'?43:66;
  let n=0;
  for(const z of zs){
   if(Math.hypot(z.x-v.cam.x,z.y-v.cam.y)>480)continue;
   for(const e of z.wolfEffects||[]){
    const age=t-e.at,span=e.kind==='death'?1.1:e.kind==='respawn'?.85:.48;
    if(age<0||age>=span||e.kind==='warning')continue;
    const count=lord?(e.kind==='death'?28:e.kind==='impact'?26:e.kind==='respawn'?20:8):e.kind==='death'?18:e.kind==='respawn'?12:e.kind==='attack'?10:e.kind==='shell'?8:4;
    for(let j=0;j<count&&n<cap;j++,n++){
     const a=j*2.39996+e.angle,rad=(e.kind==='step'?7:18)+j%4*4,rr=age*(lord?rad+63:e.kind==='death'?rad+32:rad+17);
     const [x,y]=polar(e.x,e.y,rr,a),h=(e.kind==='respawn'?49:26)*Math.sin(age/span*Math.PI);
     const s=(1-age/span)*(lord?2.8:e.kind==='death'?2.1:e.kind==='step'?1.2:1.5)*(1+j%3*.22),k=n*16,j4=n*4;
     matrices.fill(0,k,k+16);matrices[k]=s;matrices[k+5]=s;matrices[k+10]=s;matrices[k+12]=x;matrices[k+13]=height(x,y)+2+h;matrices[k+14]=y;matrices[k+15]=1;
     const cyan=!scarab&&j%3!==0&&e.kind!=='step';
     colors[j4]=drone?(cyan?.36:1):plasma?(cyan?.58:1):cyan?.17:.95;colors[j4+1]=drone?(cyan?.82:.56):plasma?(cyan?.84:.31):cyan?.76:.56;colors[j4+2]=drone?(cyan?1:.19):plasma?1:cyan?.67:.26;colors[j4+3]=1;
    }
   }
  }
  sparks.setEnabled(n>0);sparks.thinInstanceCount=n;
  if(n){sparks.thinInstanceBufferUpdated('matrix');sparks.thinInstanceBufferUpdated('color');}
 }
 function sync(w,v){
  if(worldId!==w.id){clear();worldId=w.id;}
  if(!bank)return;
  const zs=(lord?v.bosses||[]:v.camps||[]).filter(z=>z.species===species);
  if(lord)for(const [z,u] of wolves)if(z.siegeLord&&!zs.includes(z)){discard(u);wolves.delete(z);}
  for(const z of zs){
   let u=wolves.get(z);
   if(!u&&!(u=instance(z)))continue;
   wolves.set(z,u);
   const mind=z[drone?'drone':plasma?'plasma':lord?'lordState':scarab?'scarab':'wolf'],mode=z.devMonsterClip||(!z.hp?'Death':z.monsterAction||'Idle'),age=Math.max(0,v.time-(mind?.since??mind?.at??v.time));
   const gone=!z.hp&&(!mind||mind.mode==='Dormant'||age>(drone?2.30:lord?3.08:scarab?2.37:2.18))&&!z.devMonsterClip,far=Math.hypot(z.x-v.cam.x,z.y-v.cam.y)>Math.max(650,1150/(v.zoom||.85));
   const serial=z.devMonsterClip?z.devMonsterSerial:mind?.serial;
   u.r.setEnabled(!gone&&!far);
   if(gone||far){u.warning.setEnabled(false);u.active?.stop();u.active=null;continue;}
   u.r.position.set(z.x,height(z.x,z.y)-u.lo*u.scale,z.y);
   u.r.rotation.y=Math.PI/2-(z.angle||0);
   for(const m of u.meshes)m.visibility=z.hp||z.devMonsterClip?1:1-smooth(sat((age-(drone?1.63:lord?2.33:scarab?1.69:1.47))/.67));
   const flight=drone&&!z.devMonsterClip&&((mode==='Walk'&&mind?.focus&&u.names.has('Fly_Orbit'))?'Fly_Orbit':
    (mode==='Scan'&&!mind?.focus&&mind?.patrolIndex%2&&u.names.has('Hover'))?'Hover':null);
   const clip=selectWolfClip(flight||(lord&&mode==='Guard'&&!u.names.has('Guard')?'Idle':mode),u.names),g=u.names.get(clip);
   if(!g)continue;
   if(g!==u.active||serial!==u.serial){
    u.blend=!!u.active;u.begin=v.time;
    if(u.blend)for(const k of u.targets.values()){k.p.copyFrom(k.target.position);k.q.copyFrom(k.target.rotationQuaternion);}
    u.active?.stop();u.active=g;u.serial=serial;g.start(LOOPS.has(mode)||drone&&['Hover','Fly_Orbit','Scan'].includes(clip));g.pause();
   }
   const src=(g.to-g.from)/(g.targetedAnimations[0]?.animation.framePerSecond||30)||1;
   let phase=(z.devMonsterClip?Math.max(0,v.time-u.begin):age)/(lord&&mode==='Warning'&&mind?.pattern?mind.pattern.wind:timing[mode]||src);
   if(!z.devMonsterClip&&!flight&&gait[mode])phase=u.phase=(u.phase+Math.max(0,Math.min(18,(z.visualTravel??z.travel??0)-u.travel))/gait[mode])%1;
   else if(LOOPS.has(mode)||drone&&['Hover','Fly_Orbit','Scan'].includes(clip))phase%=1;
   u.travel=z.visualTravel??z.travel??0;g.goToFrame(g.from+(g.to-g.from)*sat(phase));
   const alpha=sat((v.time-u.begin)/.13);
   if(u.blend&&alpha<1)for(const k of u.targets.values()){
    const p=k.target.position,q=k.target.rotationQuaternion;
    B.Vector3.LerpToRef(k.p,p,smooth(alpha),p);B.Quaternion.SlerpToRef(k.q,q,smooth(alpha),q);
   }else u.blend=false;
   u.sakuraLord=lord&&w.index===0;u.clip=clip;u.plant=!drone&&!['Lunge','Charge','Death','Respawn'].includes(mode);warn(u,z,v.time);
  }
  motes(zs,v.time,v);
 }
 function info(z){
  const u=wolves.get(z),w=z?.[drone?'drone':plasma?'plasma':lord?'lordState':scarab?'scarab':'wolf'],foe=plasma||drone?w?.focus:scarab||lord?w?.target:w?.foe;
  return {model:bank?model:'Резервная модель',clip:u?.clip||null,clips:u?[...u.names.keys()]:[],
   behavior:plasma?(w?.mode||'Idle')+' · заряд '+Math.round((w?.charge||0)*100)+'%':lord?(w?.mode||'Idle')+' · фаза '+((w?.phase||0)+1)+'/3':w?.mode||z?.monsterAction||'Idle',threat:foe?Math.round(Math.hypot(foe.x-z.x,foe.y-z.y))+' ед.':'нет цели',
   bones:u?.a.skeletons[0]?.bones.length||0,triangles:u?u.meshes.reduce((s,m)=>s+m.getTotalIndices()/3,0):0};
 }
 return {prepare,sync,info,has:z=>wolves.has(z),
  dispose(){disposed=true;clear();bank?.dispose();sparks.dispose();smat.dispose();alertMat.dispose();}};
}
