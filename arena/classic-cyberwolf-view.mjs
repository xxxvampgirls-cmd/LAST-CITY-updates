import {floorContact} from './classic-feet.mjs?v=monster1';
const sat=x=>Math.max(0,Math.min(1,x)),smooth=t=>t*t*(3-2*t);
const GAIT={Walk:42,Return:45,Run:62,Circle:44,Stalk:45};
const LOOPS=new Set(['Idle','IdleRelax','IdleAlert',...Object.keys(GAIT)]);
const TIME={Warning:.57,Lunge:.32,Bite:.64,Recover:.55,Hit:.22,Stagger:.35,Death:1.5,Respawn:.9};
const SCARAB_GAIT={Walk:24,Return:29,Run:36};
const FALLBACK={Listen:'Scan',IdleRelax:'Idle',IdleAlert:'Idle',Scan:'Listen',Stretch:'Idle',Yawn:'Stretch',Stalk:'Walk',Circle:'Walk',Return:'Walk',Recover:'IdleAlert',Stagger:'Hit',Respawn:'Idle',Bite:'Lunge',Antenna:'Scan',CleanMandibles:'Scan',Rattle:'Alert',Sleep:'Idle'};
const COLORS=[[.12,.20,.23],[.16,.24,.25],[.19,.29,.29],[.25,.34,.33],[.55,.41,.22],[.27,.68,.62],[.30,.43,.41]];
const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
export function selectWolfClip(name,names){return names.has(name)?name:names.has(FALLBACK[name])?FALLBACK[name]:names.has('Idle')?'Idle':names.keys().next().value;}
export function createCyberwolfView(B,scene,height,species='cyberwolf'){
 const scarab=species==='scarab',gait=scarab?SCARAB_GAIT:GAIT,
 timing=scarab?{...TIME,Warning:.78,Charge:.36,Bite:.61,Shell:.92,Recover:.65,Hit:.27,Death:1.71,Respawn:1}:TIME,
 tones=scarab?[[.19,.11,.065],[.33,.21,.12],[.47,.31,.18],[.54,.37,.22],[.83,.58,.28],[.82,.30,.16],[.36,.26,.16]]:COLORS,
 model=scarab?'Скарабей · оригинальная GLB':'Киберволк · оригинальная GLB',
 file=new URL('./classic-monsters/'+species+'.glb.gz?v=2',import.meta.url);
 let bank,pending,disposed=false,worldId;
 const wolves=new Map(),lairs=[];
 const stone=new B.ShaderMaterial('forest seal pigment '+species,scene,{
   vertexSource:'precision highp float;attribute vec3 position;attribute vec4 color;uniform mat4 worldViewProjection;varying vec4 pigment;void main(){pigment=color;gl_Position=worldViewProjection*vec4(position,1.0);}',
   fragmentSource:'precision highp float;varying vec4 pigment;void main(){gl_FragColor=vec4(pigment.rgb,1.0);}'
  },{attributes:['position','color'],uniforms:['worldViewProjection']});
 stone.backFaceCulling=false;
 function lair(z){
  const p=[],i=[],c=[],[x,y]=[z.home?.x??z.x,z.home?.y??z.y],dir=z.owner?Math.PI:0;
  const tri=(points,pal,h)=>{const k=p.length/3;for(const [a,b] of points){p.push(a,height(a,b)+h,b);c.push(...tones[pal],1);}i.push(k,k+2,k+1);};
  const quad=(a,b,c,d,pal,h)=>{tri([a,b,c],pal,h);tri([a,c,d],pal,h);};
  const arc=(a,b,r,R,pal,h)=>quad(polar(x,y,r,a),polar(x,y,R,a),polar(x,y,R,b),polar(x,y,r,b),pal,h);
  for(let j=0;j<32;j++){
   const a=dir+j*Math.PI/16,b=a+Math.PI/16,amp=1+.058*Math.sin(j*2.39+x*.03),amp2=1+.058*Math.sin(((j+1)%32)*2.39+x*.03);
   tri([[x,y],polar(x,y,31*amp,a),polar(x,y,31*amp2,b)],j%5===0?3:1,1.23);
   quad(polar(x,y,31*amp,a),polar(x,y,51*amp,a),polar(x,y,51*amp2,b),polar(x,y,31*amp2,b),j%7===0?6:j%3,1.23);
   arc(a+.022,b-.023,44,48,j%4===0?4:3,1.37);
   if(j%3===0){arc(a+.039,b-.057,39,41,5,1.45);arc(a+.09,b-.07,48,49.6,4,1.45);}
   if(j%6===1)arc(a+.03,b-.035,83,85,4,.21);
   if(scarab&&j%4===0){
    const [lx,ly]=polar(x,y,33,a+.06);
    tri([polar(lx,ly,5,a),polar(lx,ly,5,a+2.1),polar(lx,ly,5,a+4.2)],5,1.51);
   }
   if(j%6===2)arc(a+.024,a+.079,86,94,6,.22);
  }
  for(let j=0;j<7;j++){
   const a=dir+1.35+j*.19,[cx,cy]=polar(x,y,47+j%2*5,a);
   const rim=Array.from({length:6},(_,k)=>polar(cx,cy,4+j%3,k*Math.PI/3+a));
   for(let k=0;k<6;k++)tri([rim[k],rim[(k+1)%6],[cx,cy]],k%3===0?4:0,1.6+j%3*.15);
  }
  const m=new B.Mesh(scarab?'Scarab den · ochre vault':'Cyberwolf den · broken jade seal',scene),data=new B.VertexData(),n=new Float32Array(p.length);
  B.VertexData.ComputeNormals(p,i,n);data.positions=p;data.indices=i;data.colors=c;data.normals=n;data.applyToMesh(m);
  m.material=stone;m.isPickable=false;m.freezeWorldMatrix();return m;
 }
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
   }bank=a;return true})
   .catch(e=>{console.warn('Classic '+species+' asset fallback:',String(e?.message||e));return false});
 }
 const alertMat=new B.StandardMaterial('wolf warning lacquer',scene);
 alertMat.disableLighting=true;alertMat.emissiveColor=new B.Color3(1,scarab?.61:.36,scarab?.12:.16);alertMat.alpha=.65;alertMat.backFaceCulling=false;alertMat.disableDepthWrite=true;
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
  const scale=(scarab?34:44)/(hi-lo);r.scaling.setAll(scale);
  const names=new Map(a.animationGroups.map(g=>[g.name,g])),targets=new Map();
  for(const g of names.values()){
   g.stop();for(const {target} of g.targetedAnimations)
    if(target?.position&&target.rotationQuaternion&&!targets.has(target))targets.set(target,{target,p:new B.Vector3(),q:new B.Quaternion()});
  }
  const skin=meshes.filter(m=>m.skeleton).sort((a,b)=>b.getTotalVertices()-a.getTotalVertices())[0];
  const foot=skin?floorContact(skin,r,height,2.2):null;
  const warning=new B.Mesh('cyberwolf pounce warning',scene);warning.material=alertMat;warning.isPickable=false;warning.setEnabled(false);
  const u={r,warning,a,names,targets,meshes,lo,scale,phase:0,travel:z.travel||0,serial:-1,active:null};
  u.obs=scene.onBeforeRenderObservable.add(()=>{if(u.r.isEnabled()&&u.plant)foot?.();});
  return u;
 }
 function clear(){
  for(const u of wolves.values()){
   scene.onBeforeRenderObservable.remove(u.obs);u.warning.dispose();u.a.animationGroups.forEach(g=>g.dispose());
   u.a.skeletons.forEach(s=>s.dispose());u.r.dispose();
  }
  wolves.clear();while(lairs.length)lairs.pop().dispose();
 }
 function warn(u,z,t){
  const q=z.attackTelegraph;
  if(!q||t>=q.until||!z.hp){u.warning.setEnabled(false);return;}
  const p=[],i=[],co=Math.cos(q.angle),si=Math.sin(q.angle),len=q.reach;
  function vertex(x,y){const a=q.x+x*co-y*si,b=q.y+x*si+y*co;return[a,height(a,b)+.39,b];}
  function tri(a,b,c){const k=p.length/3;p.push(...vertex(...a),...vertex(...b),...vertex(...c));i.push(k,k+2,k+1);}
  for(const s of [-1,1]){
   const w=q.halfWidth*s;tri([6,w*.48],[len-7,w],[len-4,w*.92]);tri([6,w*.48],[len-4,w*.92],[6,w*.36]);
   for(let j=1;j<=3;j++){const x=len*(.20+j*.18);tri([x-9,s*10],[x,s],[x+5,s]);tri([x-9,s*10],[x+5,s],[x-6,s*13]);}
  }
  if(!u.warning.getTotalVertices()){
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
    const count=e.kind==='death'?18:e.kind==='respawn'?12:e.kind==='attack'?10:e.kind==='shell'?8:4;
    for(let j=0;j<count&&n<cap;j++,n++){
     const a=j*2.39996+e.angle,rad=(e.kind==='step'?7:18)+j%4*4,rr=age*(e.kind==='death'?rad+32:rad+17);
     const [x,y]=polar(e.x,e.y,rr,a),h=(e.kind==='respawn'?49:26)*Math.sin(age/span*Math.PI);
     const s=(1-age/span)*(e.kind==='death'?2.1:e.kind==='step'?1.2:1.5)*(1+j%3*.22),k=n*16,j4=n*4;
     matrices.fill(0,k,k+16);matrices[k]=s;matrices[k+5]=s;matrices[k+10]=s;matrices[k+12]=x;matrices[k+13]=height(x,y)+2+h;matrices[k+14]=y;matrices[k+15]=1;
     const cyan=!scarab&&j%3!==0&&e.kind!=='step';
     colors[j4]=cyan?.17:.95;colors[j4+1]=cyan?.76:.56;colors[j4+2]=cyan?.67:.26;colors[j4+3]=1;
    }
   }
  }
  sparks.setEnabled(n>0);sparks.thinInstanceCount=n;
  if(n){sparks.thinInstanceBufferUpdated('matrix');sparks.thinInstanceBufferUpdated('color');}
 }
 function sync(w,v){
  if(worldId!==w.id){clear();worldId=w.id;}
  if(!bank)return;
  const zs=(v.camps||[]).filter(z=>z.species===species);
  if(!lairs.length)for(const z of zs)lairs.push(lair(z));
  for(const z of zs){
   let u=wolves.get(z);
   if(!u&&!(u=instance(z)))continue;
   wolves.set(z,u);
   const mind=z[scarab?'scarab':'wolf'],mode=z.devMonsterClip||(!z.hp?'Death':z.monsterAction||'Idle'),age=Math.max(0,v.time-(mind?.since??v.time));
   const gone=!z.hp&&age>(scarab?2.37:2.18)&&!z.devMonsterClip,far=Math.hypot(z.x-v.cam.x,z.y-v.cam.y)>Math.max(650,1150/(v.zoom||.85));
   const serial=z.devMonsterClip?z.devMonsterSerial:mind?.serial;
   u.r.setEnabled(!gone&&!far);
   if(gone||far){u.warning.setEnabled(false);u.active?.stop();u.active=null;continue;}
   u.r.position.set(z.x,height(z.x,z.y)-u.lo*u.scale,z.y);
   u.r.rotation.y=Math.PI/2-(z.angle||0);
   for(const m of u.meshes)m.visibility=z.hp||z.devMonsterClip?1:1-smooth(sat((age-(scarab?1.69:1.47))/.67));
   const clip=selectWolfClip(mode,u.names),g=u.names.get(clip);
   if(!g)continue;
   if(g!==u.active||serial!==u.serial){
    u.blend=!!u.active;u.begin=v.time;
    if(u.blend)for(const k of u.targets.values()){k.p.copyFrom(k.target.position);k.q.copyFrom(k.target.rotationQuaternion);}
    u.active?.stop();u.active=g;u.serial=serial;g.start(LOOPS.has(mode));g.pause();
   }
   const src=(g.to-g.from)/(g.targetedAnimations[0]?.animation.framePerSecond||30)||1;
   let phase=(z.devMonsterClip?Math.max(0,v.time-u.begin):age)/(timing[mode]||src);
   if(!z.devMonsterClip&&gait[mode])phase=u.phase=(u.phase+Math.max(0,Math.min(18,(z.visualTravel??z.travel??0)-u.travel))/gait[mode])%1;
   else if(LOOPS.has(mode))phase%=1;
   u.travel=z.visualTravel??z.travel??0;g.goToFrame(g.from+(g.to-g.from)*sat(phase));
   const alpha=sat((v.time-u.begin)/.13);
   if(u.blend&&alpha<1)for(const k of u.targets.values()){
    const p=k.target.position,q=k.target.rotationQuaternion;
    B.Vector3.LerpToRef(k.p,p,smooth(alpha),p);B.Quaternion.SlerpToRef(k.q,q,smooth(alpha),q);
   }else u.blend=false;
   u.clip=clip;u.plant=!['Lunge','Charge','Death','Respawn'].includes(mode);warn(u,z,v.time);
  }
  motes(zs,v.time,v);
 }
 function info(z){
  const u=wolves.get(z),w=z?.[scarab?'scarab':'wolf'],foe=scarab?w?.target:w?.foe;
  return {model:bank?model:'Резервная модель',clip:u?.clip||null,clips:u?[...u.names.keys()]:[],
   behavior:w?.mode||z?.monsterAction||'Idle',threat:foe?Math.round(Math.hypot(foe.x-z.x,foe.y-z.y))+' ед.':'нет цели',
   bones:u?.a.skeletons[0]?.bones.length||0,triangles:u?u.meshes.reduce((s,m)=>s+m.getTotalIndices()/3,0):0};
 }
 return {prepare,sync,info,has:z=>wolves.has(z),
  dispose(){disposed=true;clear();bank?.dispose();stone.dispose();sparks.dispose();smat.dispose();alertMat.dispose();}};
}
