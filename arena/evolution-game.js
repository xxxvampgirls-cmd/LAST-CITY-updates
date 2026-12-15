'use strict';
(async function(){
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const start=$('#start'), field=$('#field'), notice=$('#notice'), startPanel=$('#startPanel');
const info={
 KIBA:['牙','Киба','Сбор','Круг топора: даёт ресурсы и задевает врагов поблизости.'],
 TAKUMI:['匠','Такуми','Починка','Аварийный ремонт: чинит ближайшие постройки и бьёт импульсом.'],
 ONI:['鬼','Они','Барьер','Стойкость: лечит отряд и даёт временную защиту.'],
 RONIN:['刃','Ронин','Вихрь','Вихрь: поражает противников вокруг героя.'],
 YUKI:['雪','Юки','Обет','Обет: лечит союзников и усиливает их атаки.']
};
let role='RONIN',match,shown=false,paused=false,frame=0,clock=0,noticeUntil=0,activeBuild=null;
function say(t){notice.textContent=t;noticeUntil=clock+5;}
function failed(err){console.error(err);start.disabled=true;start.textContent='Не удалось запустить игру';$('#bootNote').textContent='Ошибка запуска: '+(err?.stack||err?.message||String(err)).slice(0,600);}
try{
const B=window.BABYLON,V=B.Vector3,e=new B.Engine(field,true,{stencil:false,antialias:true}),s=new B.Scene(e);
s.skipPointerMovePicking=true;s.skipPointerDownPicking=true;s.skipPointerUpPicking=true;
s.clearColor=new B.Color4(.32,.48,.47,1);s.ambientColor=new B.Color3(.3,.36,.31);
s.fogMode=B.Scene.FOGMODE_NONE;s.fogColor.set(.42,.61,.58);s.fogStart=74;s.fogEnd=168;
new B.HemisphericLight('Paper sky',new V(-.35,1,-.55),s).intensity=.84;
const sun=new B.DirectionalLight('Evening sun',new V(-.6,-1,.72),s);sun.intensity=1.05;sun.diffuse.set(1,.89,.72);sun.specular.set(.28,.22,.17);
const cam=new B.FreeCamera('Tactical camera',new V(18,28,-22),s);cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA;cam.minZ=.1;cam.maxZ=1000;
const mats={},statics={},resources=[],visuals=new Map(), robotTemplates=[];
function mat(col){if(!mats[col]){const m=new B.StandardMaterial('lacquer '+col,s);m.diffuseColor=B.Color3.FromHexString(col);m.specularColor.set(.06,.058,.05);m.freeze();mats[col]=m;}return mats[col];}
function box(x,y,z,w,h,d,col,group=null){const m=B.MeshBuilder.CreateBox('timber',{width:w,height:h,depth:d},s);m.position.set(x,y,z);m.material=mat(col);m.isPickable=false;if(group)(statics[col]??=[]).push(m);return m;}
function block(x,z,type='stone',height=1.5){const b={x,z,type,h:height};resources.push(b);return b;}
let seed=731;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const world=EVO_WORLD.build({B,s,box,mat,statics,block,rnd});
const plinth=B.MeshBuilder.CreateBox('Walnut diorama plinth',{width:184,depth:184,height:4},s);plinth.position.y=-5.2;plinth.material=mat('#49372b');plinth.isPickable=false;
const table=B.MeshBuilder.CreateGround('Display table',{width:1600,height:1600},s);table.position.y=-7.3;table.material=mat('#82715e');table.isPickable=false;
for(const side of [-1,1]){box(side*91.5,-3.4,0,1.4,.55,184,'#b49a68');box(0,-3.4,side*91.5,184,.55,1.4,'#b49a68');}
// Optional shadow rendering disabled until compatibility is verified. Existing baked contact shadows remain.

for(const [col,items] of Object.entries(statics)){const m=B.Mesh.MergeMeshes(items,true,true);if(m){m.name='Terrain '+col;m.isPickable=false;m.freezeWorldMatrix();}}
const audio=EVO_AUDIO.create();window.addEventListener('pointerdown',()=>audio.unlock(),{once:true});window.addEventListener('keydown',()=>audio.unlock(),{once:true});
let quality='auto',scale=Math.max(1,devicePixelRatio/(matchMedia('(pointer:coarse)').matches?1:1.35));e.setHardwareScalingLevel(scale);
const minscale=scale;
$('#quality').onchange=ev=>{quality=ev.target.value;scale=quality==='low'?Math.max(1.7,minscale*1.25):quality==='high'?Math.max(1,devicePixelRatio/1.6):minscale;e.setHardwareScalingLevel(scale);};
$('#effects').onchange=ev=>audio.setEffects(ev.target.checked);
$('#music').onchange=ev=>audio.setMusic(ev.target.checked);
function cameraScale(z){const a=e.getRenderWidth()/Math.max(1,e.getRenderHeight());cam.orthoTop=z;cam.orthoBottom=-z;cam.orthoLeft=-z*a;cam.orthoRight=z*a;}
window.addEventListener('resize',()=>{e.resize();cameraScale(zoom);});
const focus=new V(0,0,-62);let zoom=38,goalZoom=38,over=true,dice=0,commandFocus={x:0,z:-22},gun=null,selected=[],orderMode='move';
function toZoom(v){goalZoom=Math.max(6,Math.min(270,v));}
function toggleMap(){over=!over;$('#overview').setAttribute('aria-pressed',String(over));$('#mapLabel').textContent=over?'К ГЕРОЮ':'ВСЯ КАРТА';gun=null;toZoom(over?38:14);}
$('#overview').onclick=toggleMap;
const commandBar=document.createElement('div');commandBar.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:20;display:none;gap:5px;background:#172b2de8;padding:6px;border-radius:8px;color:white';commandBar.innerHTML='<button>Армия</button><button>Держать</button><button>Марш</button><button>Сброс</button>';document.body.append(commandBar);const cb=commandBar.querySelectorAll('button');cb[0].onclick=()=>{selected=match.units.filter(o=>o.team===0&&!o.player&&o.hp>0).map(o=>o.id);say("Выбрано: "+selected.length)};cb[1].onclick=()=>{orderMode="hold";say("Укажи позицию обороны")};cb[2].onclick=()=>{orderMode="move";say("Укажи направление марша")};cb[3].onclick=()=>{selected=[];say("Выбор снят")};
$('#zoomIn').onclick=()=>toZoom(goalZoom*.8);$('#zoomOut').onclick=()=>toZoom(goalZoom*1.25);
field.addEventListener('wheel',ev=>{ev.preventDefault();toZoom(goalZoom*Math.exp(ev.deltaY*.001));},{passive:false});
const contacts=new Map();let pinch=0,wasPinch=false;
const gap=()=>{const [a,b]=contacts.values();return Math.hypot(a.x-b.x,a.y-b.y);};
field.onpointerdown=ev=>{field.setPointerCapture(ev.pointerId);contacts.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,sx:ev.clientX,sy:ev.clientY});if(contacts.size===2){pinch=gap();wasPinch=true;}};
field.onpointermove=ev=>{const p=contacts.get(ev.pointerId);if(!p)return;p.x=ev.clientX;p.y=ev.clientY;if(contacts.size===2){const d=gap();if(d>8&&pinch>8)toZoom(goalZoom*pinch/d);pinch=d;}};
for(const name of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(name,ev=>{
 const p=contacts.get(ev.pointerId);if(!p)return;
 if(name==='pointerup'&&!wasPinch&&Math.hypot(p.x-p.sx,p.y-p.sy)<10&&shown&&!paused){const rect=field.getBoundingClientRect();const ray=s.createPickingRay(ev.clientX-rect.left,ev.clientY-rect.top,B.Matrix.Identity(),cam);const t=-ray.origin.y/ray.direction.y;const q=ray.origin.add(ray.direction.scale(t));if(activeBuild){if(over){if(match.build(activeBuild,{x:Math.round(q.x/2)*2,z:Math.round(q.z/2)*2},match.player,true)){activeBuild=null;markBuild();}else say('Позиция недоступна');}else place();}else if(over){const a=match.structures.find(o=>o.team===0&&o.hp>0&&['gun','tower'].includes(o.kind)&&Math.hypot(o.x-q.x,o.z-q.z)<3.5);if(a){gun=a;over=false;toZoom(9);say('Орудие под управлением. Атака — огонь, M — выход.');}else {const u=match.units.find(o=>o.team===0&&!o.player&&o.hp>0&&Math.hypot(o.x-q.x,o.z-q.z)<2.8);if(u){selected=selected.includes(u.id)?selected.filter(id=>id!==u.id):[...selected,u.id];say('Выбрано: '+selected.length);}else if(selected.length){say('Приказ получили: '+match.order(selected,q,orderMode));}else commandFocus={x:q.x,z:q.z};}}}
 contacts.delete(ev.pointerId);if(contacts.size===0){pinch=0;wasPinch=false;}
});
const held=new Set(), codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyQ','KeyE','KeyB','KeyM','Enter','Escape'];
window.addEventListener('keydown',ev=>{if(!shown||ev.target.closest('button,select,input,a')&&ev.code==='Space'||!codes.includes(ev.code))return;
 if(paused&&ev.code!=='Escape')return;ev.preventDefault();held.add(ev.code);if(ev.repeat)return;
 if(ev.code==='Escape'){if(activeBuild){activeBuild=null;markBuild();}else pause(!paused);}
 if(ev.code==='KeyE')act();if(ev.code==='KeyQ')cast();if(ev.code==='KeyB')togglePalette();if(ev.code==='KeyM')toggleMap();if(ev.code==='Enter'&&activeBuild)place();
});
window.addEventListener('keyup',ev=>held.delete(ev.code));window.addEventListener('blur',()=>{held.clear();clearStick();attackPointer=null;});
const stick=$('#stick'),knob=$('#knob');let stickId=null,joyX=0,joyZ=0,attackPointer=null;
function nudge(ev){const r=stick.getBoundingClientRect(),dx=ev.clientX-r.left-r.width/2,dy=ev.clientY-r.top-r.height/2,k=Math.hypot(dx,dy),m=Math.max(1,k/34);joyX=dx/m/34;joyZ=-dy/m/34;if(k<5)joyX=joyZ=0;knob.style.transform='translate('+joyX*34+'px,'+(-joyZ*34)+'px)';}
function clearStick(){stickId=null;joyX=joyZ=0;knob.style.transform='';}
stick.onpointerdown=ev=>{if(stickId!==null)return;stickId=ev.pointerId;stick.setPointerCapture(stickId);nudge(ev);};
stick.onpointermove=ev=>{if(ev.pointerId===stickId)nudge(ev);};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,q=>{if(q.pointerId===stickId)clearStick();});
const attack=$('#attack');
attack.onpointerdown=ev=>{if(!shown||paused)return;attackPointer=ev.pointerId;attack.setPointerCapture(attackPointer);(gun?match.manualFire(gun):match.attack());};
attack.onclick=ev=>{if(ev.detail===0&&shown&&!paused)match.attack();};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])attack.addEventListener(ev,q=>{if(q.pointerId===attackPointer)attackPointer=null;});
function pause(on){if(!shown||match.winner!==null)return;paused=on;$('#settingsPanel').hidden=!on;held.clear();clearStick();attackPointer=null;}
$('#settings').onclick=()=>pause(!paused);$('#resume').onclick=()=>pause(false);
function act(){if(!shown||paused)return;if(activeBuild){place();return;}if(!match.interact())say('Подойди к дереву, камню или повреждённой постройке.');}
function cast(){if(!shown||paused)return;if(!match.ability())say('Умение ещё не готово.');updateHUD();}
$('#interact').onclick=act;$('#ability').onclick=cast;
function togglePalette(){if(!shown||paused)return;const p=$('#palette');p.hidden=!p.hidden;$('#buildMenu').setAttribute('aria-expanded',String(!p.hidden));if(p.hidden){activeBuild=null;markBuild();}}
$('#buildMenu').onclick=togglePalette;
function markBuild(){for(const b of all('[data-build]'))b.setAttribute('aria-pressed',String(b.dataset.build===activeBuild));$('#interact span').textContent=activeBuild?'Поставить':'Действие';}
function place(){if(!match.build(activeBuild))say('Клетка занята или не хватает ресурсов.');else{activeBuild=null;markBuild();}}
for(const b of all('[data-build]'))b.onclick=()=>{if(!shown||paused)return;const t=b.dataset.build;if(t==='wave'){say(match.extra()?'Отряд присоединяется к бою.':'Волна ещё не готова, отряд полон или мало ресурсов.');return;}if(activeBuild===t){place();return;}activeBuild=t;markBuild();say('Выбери место перед героем. Подтверди кнопкой «Поставить».');};
function setRole(r){role=r;for(const b of all('[data-role]'))b.setAttribute('aria-pressed',String(b.dataset.role===r));$('#roleDetail').textContent=info[r][3];if(!shown){match.role(r);updateHUD();}}
for(const b of all('[data-role]'))b.onclick=()=>setRole(b.dataset.role);

const tmat=new B.DynamicTexture('Contact falloff',{width:48,height:48},s,false);
const tctx=tmat.getContext(),radial=tctx.createRadialGradient(24,24,3,24,24,23);radial.addColorStop(0,'rgba(15,24,19,0.54)');radial.addColorStop(1,'rgba(15,24,19,0)');tctx.fillStyle=radial;tctx.fillRect(0,0,48,48);tmat.update();tmat.hasAlpha=true;
const shading=new B.StandardMaterial('Contact',s);shading.diffuseTexture=tmat;shading.useAlphaFromDiffuseTexture=true;shading.disableLighting=true;shading.disableDepthWrite=true;shading.freeze();
const shadow=B.MeshBuilder.CreateGround('Shadow template',{width:3.4,height:3.4},s);shadow.isVisible=false;shadow.material=shading;shadow.isPickable=false;
const ring=B.MeshBuilder.CreateTorus('Player marker',{diameter:2.6,thickness:.085,tessellation:32},s);ring.material=mat('#86ffd0');ring.isPickable=false;
const preview=box(0,.3,0,1.85,.08,1.85,'#74c4a0');preview.isVisible=false;preview.visibility=.72;
const roleActor=o=>{const root=new B.TransformNode('Hero '+o.role,s), joint=new B.TransformNode('Hero rig',s);joint.parent=root;const vr=EVO_HEROES.create({B,s,parent:joint,role:o.role,team:o.team});const sh=shadow.createInstance('Hero contact');sh.parent=root;sh.position.y=.065;return {root,joint,vr,sh,role:o.role};};
function col(t){return t?'#c45941':'#448c81';}
function geom(parent,arr,shape='box'){
 let m;if(shape==='cyl'){
  const [x,y,z,h,top,bottom,colour,tess=8]=arr;m=B.MeshBuilder.CreateCylinder('Lacquer detail',{height:h,diameterTop:top,diameterBottom:bottom,tessellation:tess},s);m.position.set(x,y,z);m.material=mat(colour);
 }else m=box(...arr);
 m.parent=parent;m.isPickable=false;return m;
}
function fortActor(o){const root=new B.TransformNode('Defense '+o.kind,s), accent=col(o.team), beam='#6b4030', roof='#263e4a', trim='#d6a65f', rock='#7d938b';
 const part=(...q)=>geom(root,q), cyl=(...q)=>geom(root,q,'cyl');
 let turret=null,baseScale=1;
 if(o.kind==='core'||o.kind==='tower'){
  const core=o.kind==='core';
  for(const m of world.fortVisual(o.x,o.z,o.team,core)){m.unfreezeWorldMatrix();m.parent=root;m.position.set(-o.x,0,-o.z);}
  if(core){const seal=B.MeshBuilder.CreatePolyhedron('Battlement seal',{type:1,size:.47},s);seal.parent=root;seal.position.y=8.14;seal.material=mat('#f4c16f');seal.isPickable=false;turret=seal;}
  else{turret=new B.TransformNode('Siege launcher',s);turret.parent=root;turret.position.y=5.7;geom(turret,[0,.12,0,.66,.31,.75,accent]);const barrel=geom(turret,[0,.27,.39,.91,.24,.35,'#2f3c48',8],'cyl');barrel.rotation.x=Math.PI/2;}
 }else if(o.kind==='gun'){
  cyl(0,.23,0,.45,1.74,2.17,rock);cyl(0,.58,0,.38,1.28,1.63,accent);
  turret=new B.TransformNode('Swivel turret',s);turret.parent=root;turret.position.y=.62;
  geom(turret,[0,.22,.01,.95,.46,.84,beam]);const b=geom(turret,[0,.38,.38,1.23,.3,.47,'#2f3c48',10],'cyl');b.rotation.x=Math.PI/2;geom(turret,[0,.38,1.02,.13,.4,.4,trim,10],'cyl').rotation.x=Math.PI/2;
 }else if(o.kind==='fence'){
  for(const z of [-.7,0,.7])part(0,.55,z,.2,1.12,.24,beam);for(const h of [.27,.75])part(0,h,0,.19,.16,1.97,trim);
  root.rotation.y=o.angle||Math.PI/2;
 }else{
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)part((j-.5)*.91,.2+i*.37,(i%2-.5)*.07,.87,.34,.86,i===1?'#829591':rock);
  part(0,1.16,0,1.92,.11,1.1,accent);root.rotation.y=o.angle||0;
 }
 const sh=shadow.createInstance('Tower contact');sh.parent=root;sh.position.y=.045;sh.scaling.setAll(o.kind==='core'?2:1.2);
 return {root,turret,baseScale};
}
async function robots(){
 const container=await B.SceneLoader.LoadAssetContainerAsync('','data:;base64,'+window.LC_MINION_GLTF,s,undefined,'.glb');
 const meshes=container.meshes.filter(m=>m.getTotalVertices()>0), lo=new V(Infinity,Infinity,Infinity),hi=new V(-Infinity,-Infinity,-Infinity);
 for(const m of meshes){m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;lo.minimizeInPlace(b.minimumWorld);hi.maximizeInPlace(b.maximumWorld);}
 robotBounds={scale:1.36/Math.max(.001,hi.y-lo.y),offset:new V(-(lo.x+hi.x)/2,-lo.y,-(lo.z+hi.z)/2)};
 // Use the Classic GLB geometry and materials, never replace or modify Classic.
 const buckets=new Map();
 for(const m of meshes){
  const q=m.clone('Classic robot source',null,true);q.parent=null;q.skeleton=null;q.makeGeometryUnique();q.bakeTransformIntoVertices(m.getWorldMatrix());q.position.setAll(0);q.rotationQuaternion=null;q.rotation.setAll(0);q.scaling.setAll(1);q.isPickable=false;
  for(const attr of ['matricesIndices','matricesWeights','matricesIndicesExtra','matricesWeightsExtra'])if(q.isVerticesDataPresent(attr))q.removeVerticesData(attr);
  if(!s.meshes.includes(q))s.addMesh(q);const key=(q.material?.uniqueId??0)+':'+q.getVerticesDataKinds().sort().join(',');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(q);
 }
 for(const bucket of buckets.values()){const q=bucket.length===1?bucket[0]:B.Mesh.MergeMeshes(bucket,true,true);if(q){q.isVisible=false;robotTemplates.push(q);}}
}
let robotBounds;
function botActor(o){
 const root=new B.TransformNode('Classic unit',s),joint=new B.TransformNode('Chassis',s);joint.parent=root;
 if(!robotBounds){const a=geom(joint,[0,.6,0,.9,1.15,.64,col(o.team)]);a.material=mat('#9a9e87');}
 else{const heavy=o.style==='heavy'?1.22:o.style==='ranged'?.94:1;joint.scaling.setAll(robotBounds.scale*heavy);
  for(const q of robotTemplates){const m=q.createInstance('Classic robot');m.parent=joint;m.position.copyFrom(robotBounds.offset);m.isVisible=true;m.isPickable=false;}
 }
 const mark=B.MeshBuilder.CreateTorus('Team seal',{diameter:1.28,thickness:.08,tessellation:12},s);mark.parent=root;mark.position.y=.07;mark.material=mat(col(o.team));mark.isPickable=false;
 return {root,joint};
}
function resourceActor(o){const root=new B.TransformNode('Gather '+o.type,s);if(o.type==='wood'){
 for(let i=0;i<3;i++){const b=geom(root,[(i-1)*.39,.2+Math.abs(i-1)*.06,0,1.7,.36,.44,'#a1764c',6],'cyl');b.rotation.x=Math.PI/2;}
 }else for(let i=0;i<3;i++){const m=B.MeshBuilder.CreatePolyhedron('Ore chunk',{type:i===1?1:2,size:.38+i*.08},s);m.material=mat(i===1?'#74aeb2':'#778988');m.parent=root;m.position.set((i-1)*.52,.29,(i%2-.5)*.44);m.rotation.set(i*.45,i*.62,.2);m.isPickable=false;}
 return {root};}
function visual(o){
 let v=visuals.get(o.id);
 if(v&&o.kind==='hero'&&v.role!==o.role){v.vr.dispose();v.root.dispose();visuals.delete(o.id);v=null;}
 if(!v){v=o.kind==='hero'?roleActor(o):o.kind==='robot'?botActor(o):o.kind==='resource'?resourceActor(o):fortActor(o);visuals.set(o.id,v);world.actor(o,v);}
 v.o=o;return v;
}
function sync(dt){
 for(const o of [...match.units,...match.structures,...match.nodes]){
  const v=visual(o),root=v.root;if(o.camp||o.siege)root.scaling.setAll(o.camp?2.8:2.1);const living=o.hp>0,fallen=o.kind==='hero'&&!living&&o.revive-match.time>9.1;
  if(!living)v.onDeath?.();
  if(v.model&&o.kind==='gun')v.model.rotation.y=o.angle;
  root.setEnabled(living||fallen);if(!living&&!fallen)continue;
  const bridge=Math.abs(o.z)<5&&EVO_MATCH.LANES.some(x=>Math.abs(x-o.x)<4);
  if(!v.init||(o.kind==='hero'&&Math.hypot(root.position.x-o.x,root.position.z-o.z)>7)){root.position.set(o.x,0,o.z);v.init=true;}
  const w=1-Math.exp(-dt*19);root.position.x+=(o.x-root.position.x)*w;root.position.z+=(o.z-root.position.z)*w;
  root.position.y=bridge&&o.kind!=='resource'?Math.max(0,.37*(1-Math.max(0,Math.abs(o.z)-2.5)/2.5)):0;
  if(v.vr||o.kind==='robot'){root.rotation.y+=Math.atan2(Math.sin(o.angle-root.rotation.y),Math.cos(o.angle-root.rotation.y))*Math.min(1,dt*14);}
  if(v.sh)v.sh.setEnabled(!over);
  if(v.vr)v.vr.tick(dt,{moving:o.moving,attack:o.attack>0,cast:o.cast>0,hit:o.hit>0,dead:!living});
  if(o.kind==='robot'){v.joint.position.y=o.moving?Math.abs(Math.sin(clock*10+o.id))*.07:.015;v.joint.rotation.z=o.moving?Math.sin(clock*8+o.id)*.055:0;}
  if(v.turret){if(o.kind==='core')v.turret.rotation.y=clock*.55;else v.turret.rotation.y=o.angle;}
  if(o.ready){const remain=Math.max(0,o.ready-match.time);root.scaling.y=remain>0?Math.max(.23,1-remain*.23):1;}
 }
 for(const [id,v] of visuals)if(v.o.kind==='robot'&&v.o.hp<=0){v.root.dispose();visuals.delete(id);}
 const p=visuals.get(match.player.id)?.root;if(p){ring.position.set(p.position.x,p.position.y+.08,p.position.z);ring.isVisible=match.player.hp>0;}
 preview.isVisible=!!activeBuild&&shown&&!paused;
 if(preview.isVisible){const q=match.preview();preview.position.x=q.x;preview.position.z=q.z;preview.material=mat(match.canBuild(activeBuild,q)?'#74c4a0':'#b05647');}
}

const fleck=B.MeshBuilder.CreatePolyhedron('Debris template',{type:2,size:.18},s);fleck.material=mat('#d4a668');fleck.isVisible=false;
const ember=box(0,0,0,.11,.11,.9,'#ffc072');ember.isVisible=false;
const slash=B.MeshBuilder.CreateTorus('Shock template',{diameter:1,thickness:.041,tessellation:28},s);slash.material=mat('#eac47e');slash.isVisible=false;
const fx=Array.from({length:88},(_,i)=>{let m=(i<54?fleck:i<74?ember:slash).createInstance('Pooled effect');m.isVisible=true;m.setEnabled(false);return {m,t:0,v:new V(),to:new V(),from:new V(),i};});
function effect(type,p,q=null,amount=6){const start=type==='trail'?54:type==='ring'?74:0,end=type==='trail'?74:type==='ring'?88:54;
 for(let n=0;n<amount;n++){const a=fx.slice(start,end).find(x=>x.t<=0);if(!a)break;a.t=a.total=type==='trail'?.18:type==='ring'?.4:.32+rnd()*.42;
 a.m.scaling.setAll(type==='ring'?.7:type==='trail'?1:.65+rnd()*1.8);
 a.m.position.set(p.x+(type==='dust'?rnd()-.5:0),type==='trail'?(p.kind==='tower'?5.9:1.25):type==='ring'?.13:.55+rnd()*.57,p.z+(type==='dust'?rnd()-.5:0));
 a.from.copyFrom(a.m.position);if(q){a.to.set(q.x,.95,q.z);a.m.lookAt(a.to);}
 a.v.set((rnd()-.5)*7,2+rnd()*4,(rnd()-.5)*7);a.m.setEnabled(true);}
}
function fxTick(dt){for(const a of fx)if(a.t>0){a.t-=dt;if(a.t<=0){a.m.setEnabled(false);continue;}if(a.i>=74){a.m.scaling.setAll(.7+6*(1-a.t/a.total));}
 else if(a.i>=54)V.LerpToRef(a.from,a.to,1-a.t/a.total,a.m.position);
 else{a.v.y-=14*dt;a.m.position.x+=a.v.x*dt;a.m.position.y=Math.max(.07,a.m.position.y+a.v.y*dt);a.m.position.z+=a.v.z*dt;a.m.rotation.x+=dt*5;}}}
let quack=0;
function events(){
 const p=match.player;for(const a of match.drain()){
  if(a.type==='fire'){effect('trail',a.source,a.target,1);if(Math.hypot(p.x-a.target.x,p.z-a.target.z)<40)effect('dust',a.target,null,4);audio.play('fire',a.source,p);}
  if(a.type==='hit'){effect('dust',a.target,null,4);audio.play('hit',a.target,p);}
  if(a.type==='destroy'){effect('dust',a.target,null,a.target.kind==='tower'||a.target.kind==='core'?24:10);effect('ring',a.target,null,1);audio.play('break',a.target,p);if(a.target.kind==='tower')say(a.target.team?'Башня Киновари пала.':'Нефрит потерял башню.');}
  if(a.type==='cast'){effect('ring',a.source,null,1);audio.play('cast',a.source,p);if(a.source.player)say(info[a.role][3]);}
  if(a.type==='build'||a.type==='repair'){effect('ring',a.target,null,1);audio.play(a.type,a.target,p);if(a.source.player)say(a.type==='build'?'Начато строительство.':'Укрепление восстановлено.');}
  if(a.type==='camp')say(a.name+' появился в лесу!');if(a.type==='capture')say(a.name+' побеждён. Осадный робот вступил в бой!');if(a.type==='wave'&&a.team===0){say('Волна Нефрита вышла к мостам.');audio.play('wave',p,p);}
  if(a.type==='end'){const won=a.winner===0;$('#resultTitle').textContent=won?'Победа Нефрита':'Победа Киновари';$('#resultNote').textContent='Сердце крепости разрушено. Время матча: '+fmt(match.time)+'.';$('#result').hidden=false;audio.play(won?'victory':'defeat',p,p);}
 }
 if(clock>=quack){quack=clock+.8+rnd()*1.5;const next=match.units.find(q=>q.kind==='robot'&&Math.hypot(q.x-p.x,q.z-p.z)<17);if(next)audio.play('quack',next,p);}
}
const tagCanvas=$('#tags'),tg=tagCanvas.getContext('2d'),mid=new V(),vp=cam.viewport;
function tags(){
 const w=field.clientWidth,h=field.clientHeight;
 if(tagCanvas.width!==w||tagCanvas.height!==h){tagCanvas.width=w;tagCanvas.height=h;}
 tg.clearRect(0,0,w,h);if(!shown||paused)return;
 const rect=vp.toGlobal(w,h);
 for(const o of match.units)if(o.hp>0&&(o.player||selected.includes(o.id)||o.kind==='hero'&&(!over&&o.hp<o.maxHp||over))){
  const pos=visuals.get(o.id)?.root.position;if(!pos)continue;
  mid.copyFrom(pos);mid.y+=o.player?3.35:2.95;
  const p=V.Project(mid,B.Matrix.IdentityReadOnly,s.getTransformMatrix(),rect);
  if(p.z<0||p.z>1||p.x<6||p.x>w-6||p.y<6||p.y>h-6)continue;
  const tint=o.player?'#ffe29c':o.team?'#ff9b78':'#85ebc0';
  if(selected.includes(o.id)&&over){tg.strokeStyle='#ffdf83';tg.lineWidth=2;tg.beginPath();tg.arc(p.x,p.y,10,0,Math.PI*2);tg.stroke();}if(o.player||over){tg.fillStyle='#172522';tg.beginPath();tg.moveTo(p.x-6,p.y-5);tg.lineTo(p.x+6,p.y-5);tg.lineTo(p.x,p.y+3);tg.closePath();tg.fill();tg.fillStyle=tint;tg.beginPath();tg.moveTo(p.x-3.6,p.y-3.8);tg.lineTo(p.x+3.6,p.y-3.8);tg.lineTo(p.x,p.y+.9);tg.closePath();tg.fill();}
  else{tg.fillStyle='#172522';tg.fillRect(p.x-13,p.y-3,26,5);tg.fillStyle=tint;tg.fillRect(p.x-12,p.y-2,24*o.hp/o.maxHp,3);}
 }
}
const radar=$('#radar').getContext('2d'),rx=x=>72+x*.77,rz=z=>72-z*.77;
function drawRadar(){
 radar.fillStyle='#2e5546';radar.fillRect(0,0,144,144);radar.fillStyle='#638f9d';radar.fillRect(2,68,140,8);
 for(const x of EVO_MATCH.LANES){radar.fillStyle='#e1c19c';radar.fillRect(rx(x)-2,68,4,8);radar.strokeStyle='#e5cf8f48';radar.beginPath();radar.moveTo(rx(x),9);radar.lineTo(rx(x),135);radar.stroke();}
 for(const o of [...match.structures,...match.units])if(o.hp>0){const z=o.kind==='core'?7:o.kind==='tower'?5:o.kind==='hero'?4:2;radar.fillStyle=o.player?'#ffffc9':o.team?'#f78968':'#91ffe1';radar.fillRect(rx(o.x)-z/2,rz(o.z)-z/2,z,z);}
}
function fmt(t){return Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');}
function updateHUD(){
 commandBar.style.display=shown&&over&&!paused?'flex':'none';
 const p=match.player;
 for(const [t,n] of [[0,'ally'],[1,'enemy']]){
  const towerCount=match.structures.filter(q=>q.team===t&&q.kind==='tower'&&q.hp>0).length,core=match.structures.find(q=>q.team===t&&q.kind==='core');
  $('#'+n+'Towers').textContent='◆ '.repeat(towerCount)+'◇ '.repeat(3-towerCount);$('#'+n+'Core').style.width=(core.hp/core.maxHp*100)+'%';
 }
 $('#selfName').textContent=info[p.role][1];$('#sigil').textContent=info[p.role][0];
 $('#gold').textContent=Math.floor(match.gold);$('#healthBar').style.width=(p.hp/p.maxHp*100)+'%';
 $('#healthText').textContent=p.hp>0?Math.ceil(p.hp)+' / '+p.maxHp:'Возврат через '+Math.max(0,Math.ceil(p.revive-match.time))+'с';
 const skill=Math.max(0,Math.ceil(p.skill-match.time));$('#abilityLabel').textContent=skill?skill+' с':info[p.role][2];$('#ability').disabled=skill>0||p.hp<=0;
 $('#clock').textContent=fmt(match.time);$('#waveTime').textContent=Math.max(0,Math.ceil(match.nextWave-match.time));drawRadar();
 if(clock>noticeUntil)notice.textContent='Сними защиту трёх башен и разрушь крепость.';
}
match=EVO_MATCH.createMatch({blocked:world.blocked,resources,chosen:role});updateHUD();
let robotIssue=null;try{await robots();if(!robotTemplates.length)throw Error('Classic GLB is empty');}catch(err){robotIssue=err;console.error('Classic robot model',err);}
start.disabled=false;start.textContent='Начать операцию';if(robotIssue)$('#bootNote').textContent='Модель Classic не загрузилась: для этой сессии используется резервная модель.';
start.onclick=()=>{shown=true;startPanel.hidden=true;held.clear();field.focus();say('Командный режим: выбери позицию или союзную башню. M — герой / штаб.');};
$('#restart').onclick=()=>location.reload();
let metrics=[],sample=0,adapt=0,slow=0,uis=0, simDebt=0;
e.runRenderLoop(()=>{
 const ms=e.getDeltaTime()||16.7,dt=Math.min(.1,ms/1000);frame++;clock+=dt;uis+=dt;
 if(!paused&&shown&&match.winner===null){
  const pressing=(...cs)=>cs.some(v=>held.has(v))?1:0;
  const ix=pressing('KeyD','ArrowRight')-pressing('KeyA','ArrowLeft')+joyX, iz=pressing('KeyW','ArrowUp')-pressing('KeyS','ArrowDown')+joyZ;
  // Camera-relative ground axes match the directions shown on the stick.
  const x=ix*.774-iz*.633,z=ix*.633+iz*.774;
  simDebt=Math.min(.32,simDebt+ms/1000);
  while(simDebt>=1/30){if(over){commandFocus.x=Math.max(-80,Math.min(80,commandFocus.x+x*.65));commandFocus.z=Math.max(-80,Math.min(80,commandFocus.z+z*.65));}if(gun&&gun.hp<=0){gun=null;over=true;}if(gun&&(attackPointer!==null||held.has('Space')))match.manualFire(gun);match.step(1/30,{x:over||gun?0:x,z:over||gun?0:z,attack:!over&&!gun&&(attackPointer!==null||held.has('Space'))});simDebt-=1/30;}
  events();audio.tick(dt,match.player);
 }
 world.tick(dt,clock,match.player);sync(dt);fxTick(dt);
 const asp=e.getRenderWidth()/Math.max(1,e.getRenderHeight()),targetZoom=over?goalZoom:gun?9:goalZoom;
 zoom+=(targetZoom-zoom)*(1-Math.exp(-dt*8));const p=gun|| (over?commandFocus:match.player);
 focus.x+=(p.x-focus.x)*(1-Math.exp(-dt*7));focus.z+=(p.z-focus.z)*(1-Math.exp(-dt*7));
 const cameraSpread=Math.max(2.9,zoom/22+2);cam.position.set(focus.x+18*cameraSpread,28*cameraSpread,focus.z-22*cameraSpread);cam.setTarget(focus);
 s.fogMode=B.Scene.FOGMODE_NONE;
 cameraScale(zoom);s.render();tags();metrics.push(ms);sample+=ms;adapt+=ms;
 if(uis>=.15){uis=0;updateHUD();}
 if(sample>=1700){
  const fps=1000*metrics.length/sample,sorted=metrics.slice().sort((a,b)=>a-b),p95=sorted[Math.floor(sorted.length*.95)];
  $('#fps').textContent=Math.round(fps)+' FPS · кадр p95 '+Math.round(p95)+' мс · масштаб '+scale.toFixed(2);
  if(shown&&!paused&&quality==='auto'&&adapt>8000){if(fps<47){slow++;if(slow>=2){scale=Math.min(minscale*1.62,scale*1.13);e.setHardwareScalingLevel(scale);adapt=0;slow=0;}}else slow=0;}
  sample=0;metrics=[];
 }
});
const devPanel=document.createElement('div');devPanel.style.cssText='position:fixed;right:12px;top:58px;left:12px;right:auto;z-index:9998;background:#142331ee;color:white;padding:10px;border-radius:10px;max-width:240px;font:13px system-ui';devPanel.innerHTML='<button>DEV ⚙</button><section hidden>LVL <output>1</output><input type="range" min="1" max="100" value="1" style="width:100%"><div><button data-a="1">Комбо 1</button><button data-a="2">Комбо 2</button><button data-a="3">Комбо 3</button><button data-a="ult">Ульта</button><button data-a="dash">Рывок</button></div><label><input type="checkbox" data-d="god"> Бессмертие</label><br><label><input type="checkbox" data-d="cd"> Без КД</label><br><label><input type="checkbox" data-d="bots"> Стоп AI</label><br><button data-a="gold">Ресурсы</button><button data-a="heal">Лечение</button></section>';document.body.append(devPanel);const ds=devPanel.querySelector('section');devPanel.querySelector('button').onclick=()=>ds.hidden=!ds.hidden;devPanel.querySelector('input[type=range]').oninput=ev=>{match.devSet(ev.target.value);devPanel.querySelector('output').textContent=ev.target.value};devPanel.onclick=ev=>{let a=ev.target.dataset.a;if(a&&shown&&!paused)match.devAction(a)};devPanel.onchange=ev=>{let k=ev.target.dataset.d;if(k)match.dev[k]=ev.target.checked};window.addEventListener('keydown',ev=>{if(!shown||paused||ev.repeat||ev.target.closest('input,select,textarea'))return;if(ev.code==='KeyT')ds.hidden=!ds.hidden;let a={Digit1:'1',Digit2:'2',Digit3:'3',Digit4:'ult',ShiftLeft:'dash'}[ev.code];if(a)match.devAction(a)});setInterval(()=>{devPanel.hidden=!shown},200);
if(new URLSearchParams(location.search).has('evo-qa'))Object.defineProperty(window,'EVOLUTION_QA',{value:Object.freeze({
 snapshot(){return {world:world.stats,player:{x:match.player.x,z:match.player.z,role:match.player.role},frame,time:match.time,zoom,over,babylon:B.Engine.Version,robotMeshes:robotTemplates.length,units:match.units.length,structures:match.structures.length,drawMeshes:s.getActiveMeshes().length,canFence:match.canBuild('fence',match.preview()),fps:$('#fps').textContent};},
 replay(){const test=EVO_MATCH.createMatch({blocked:world.blocked,resources,chosen:'RONIN'}),towerLoss=[0,0];let firstWave=null;for(let i=0;i<12000&&test.winner===null;i++){test.step(.1);for(const e of test.drain()){if(firstWave===null&&e.type==='wave')firstWave=test.time;if(e.type==='destroy'&&e.target.kind==='tower')towerLoss[e.target.team]++;}}return {winner:test.winner,time:test.time,firstWave,towerLoss,core:test.structures.filter(o=>o.kind==='core').map(o=>o.hp),sample:test.units.map(o=>({role:o.role||o.kind,team:o.team,x:Math.round(o.x*10)/10,z:Math.round(o.z*10)/10,hp:o.hp,route:o.route?.length})).slice(0,25)};}
})});
}catch(err){failed(err);}
})();
