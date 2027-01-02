import {writeFileSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';
async function riverWitness(p){
 return p.evaluate(()=>{
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
  const mesh=scene?.getMeshByName('river of lanterns'),effect=mesh?.subMeshes?.[0]?.effect;
  const defs=effect?.defines||'',fragment=effect?.getFragmentShaderSource?.()||effect?._fragmentSourceCode||'';
  const water={active:!!mesh?.isEnabled(),tide:mesh?.metadata?.nextTide===true,rich:/#define LC_SMART_RIVER_RICH(?:\s|$)/.test(defs),focal:/#define LC_FOCAL_DEPTH(?:\s|$)/.test(defs),reflection:fragment.includes('lcReflection'),field:mesh?.isVerticesDataPresent('lcRiverField')===true,ready:effect?._isReady===true};
  const vertices=mesh?.getVerticesData('position')||[],indices=mesh?.getIndices()||[],world=mesh?.getWorldMatrix(),v=[];
  for(let n=0;n<vertices.length;n+=3){const p=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(...vertices.slice(n,n+3)),world);v.push([p.x,p.y,p.z]);}
  const levelAt=(x,z)=>{for(let j=0;j<indices.length;j+=3){const [a,b,c]=indices.slice(j,j+3).map(k=>v[k]);if(!a||!b||!c)continue;const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-9)continue;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,t=1-u-w;if(Math.min(u,w,t)>=-1e-6)return a[1]*u+b[1]*w+c[1]*t;}return null;};
  const batch=name=>{const m=scene?.meshes.find(m=>m.material?.name===name),n=m?.thinInstanceCount||0,mat=m?.material,e=m?.subMeshes?.[0]?.effect??m?.subMeshes?.[0]?._drawWrapper?.effect,rows=[];for(let i=0;i<n;i++){const q=Array.from(m._thinInstanceDataStorage.matrixData.slice(i*16,i*16+16));rows.push({x:q[12],y:q[13],z:q[14],sx:Math.hypot(...q.slice(0,3)),sy:Math.hypot(...q.slice(4,7)),sz:Math.hypot(...q.slice(8,11)),wet:river.blocked(q[12],q[14]),bridge:river.bridges.some(b=>Math.hypot(b.x-q[12],b.y-q[14])<90)});}return {id:m?.uniqueId??null,material:mat?.uniqueId??null,lit:mat?.disableLighting===false,ready:e?._isReady===true,key:e?.key??null,enabled:m?.isEnabled()===true,n,rows};};
  const blue=batch('blue-bolts'),wood=batch('cedar posts'),roof=batch('slate eaves'),waves=[],sprays=[];
  for(const f of fx){if(f.mode!=='ultimate'||!f.a||!(f.reach>0))continue;const age=f.max-f.life-f.windup;if(!(age>0&&age<.5))continue;
   const p=river.stream((f.a.x+f.a.y)*.5),dx=p.x-f.a.x,dz=p.y-f.a.y,d=Math.hypot(dx,dz);if(d>=f.reach||f.cone&&dx*Math.cos(f.angle)+dz*Math.sin(f.angle)<.2*d)continue;
   const u=age*2,r=3+24*Math.sqrt(u);for(let i=0;i<10;i++){const a=i*Math.PI*.2,inner=i%2===1,rad=inner?r*(.42+.32*u):r,x=p.x+rad*Math.cos(a)+u*6,z=p.y+rad*Math.sin(a)+u*6,level=levelAt(x,z);if(level===null||!river.blocked(x,z)||river.bridges.some(b=>Math.hypot(b.x-x,b.y-z)<90))continue;
    const rise=4*u*(1-u),height=inner?.45+(6+5*Math.sin(i*2.2)**2)*rise:.6+Math.sin(Math.PI*u)*1.2,sx=(inner?.65:.8)*(1-u),sy=inner?.45+1.75*rise:.4,sz=inner?.65*(1-u):rad*.45;
    // The old phase3 absolute Y window is invalid for a rendered channel below zero.
    const row=blue.rows.find(q=>Math.hypot(q.x-x,q.z-z)<.15&&Math.abs(q.y-level-height)<.15&&Math.abs(q.sx-sx)<.03&&Math.abs(q.sy-sy)<.03&&Math.abs(q.sz-sz)<.03);
    if(row)(inner?sprays:waves).push({...row,level,age,angle:a,source:[f.a.x,f.a.y]});
   }
  }
  const scars=battleScars.filter(q=>q.structure&&q.kind==='rubble'&&Number.isFinite(q.born)).map(q=>({x:q.x,z:q.y,r:q.r,born:q.born,age:time-q.born,near:Math.hypot(q.x-cam.x,q.y-cam.y)}));
  const matched=pool=>pool.rows.map(row=>({row,scar:scars.find(q=>Math.hypot(row.x-q.x,row.z-q.z)<=q.r+1)})).filter(x=>x.scar);
  return {time,water,waves,sprays,programCacheKeys:Object.keys(scene?.getEngine()?._compiledEffects??{}),wood:{...wood,rows:undefined,matched:matched(wood)},roof:{...roof,rows:undefined,matched:matched(roof)},scars,counts:{meshes:scene?.meshes.length,materials:scene?.materials.length,textures:scene?.textures.length}};
 });
}

const readOwners=async(p,source,waves,sprays)=>p.evaluate(({source,waves,sprays})=>{
 const B=BABYLON,scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
 if(!scene||!active3D||!scene.activeCamera)throw Error('native scene missing');
 const eng=scene.getEngine(),viewport=scene.activeCamera.viewport.toGlobal(eng.getRenderWidth(),eng.getRenderHeight()),identity=B.Matrix.Identity();
 const screen=(x,y,z)=>{const p=B.Vector3.Project(new B.Vector3(x,y,z),identity,scene.getTransformMatrix(),viewport);return [p.x,p.y,p.z]};
 const projectedWater=[...waves,...sprays].map(q=>screen(q.x,q.y,q.z)).filter(p=>p.every(Number.isFinite));
 if(!projectedWater.length)throw Error('no real water projection');
 const bounds={x0:Math.min(...projectedWater.map(p=>p[0]))-28,x1:Math.max(...projectedWater.map(p=>p[0]))+28,y0:Math.min(...projectedWater.map(p=>p[1]))-28,y1:Math.max(...projectedWater.map(p=>p[1]))+28};
 const events=fx.filter(f=>f.a&&f.life>0&&(f.mode||f.slash||f.destruction||f.projectile)).map(f=>({style:f.style??1,mode:f.mode??(f.slash?'slash':f.projectile?'projectile':'destruction'),x:f.a.x,z:f.a.y,reach:f.reach??24,age:(f.max||0)-f.life-(f.windup||0),charging:f.mode==='ultimate'&&((f.max||0)-f.life<(f.windup||0)),cone:!!f.cone,life:f.life})).filter(f=>Math.hypot(f.x-source.x,f.z-source.z)<Math.max(250,source.reach+150));
 const batches=[];for(const m of scene.meshes){const mat=m.material,n=m.thinInstanceCount||0;if(!mat||!n||!m.isEnabled()||!(/^fx \d+$/.test(mat.name)||mat.name==='blue-bolts'||/spark/i.test(mat.name)))continue;const data=m._thinInstanceDataStorage?.matrixData;if(!data||data.length<n*16)continue;const rows=[];for(let i=0;i<n;i++){const a=data.slice(i*16,i*16+16),p=screen(a[12],a[13],a[14]);if(!p.every(Number.isFinite))continue;rows.push({x:a[12],y:a[13],z:a[14],screen:p,nearWater:p[0]>=bounds.x0&&p[0]<=bounds.x1&&p[1]>=bounds.y0&&p[1]<=bounds.y1&&p[2]>=0&&p[2]<=1});}
  batches.push({name:m.name,material:mat.name,style:/^fx \d+$/.test(mat.name)?Number(mat.name.slice(3)):null,alphaMode:mat.alphaMode,alpha:mat.alpha,emissive:mat.emissiveColor?.asArray()??null,diffuse:mat.diffuseColor?.asArray()??null,count:n,nearWater:rows.filter(q=>q.nearWater).length,rows});
 }
 const actor=heroes.find(h=>heroStyle(h)===source.style),matched=events.filter(q=>q.mode==='ultimate'&&q.style===source.style&&Math.hypot(q.x-source.x,q.z-source.z)<.01);
 const overlap=batches.filter(b=>b.nearWater>0).map(b=>({name:b.name,material:b.material,style:b.style,count:b.count,nearWater:b.nearWater,alphaMode:b.alphaMode,possibleLocalEvents:b.style===null?null:events.filter(e=>e.style===b.style).length}));
 return {time,events,batches,overlap,bounds,sourceMatch:matched.length===1,ownerEvidence:{heroName:actor?.spec?.name??null,team:actor?.team??null,style:source.style,matchingUltimate:matched.length,scope:'Shared style batches are not unique per-event ownership; projected centres only, not pixel occlusion.'},authority:{time,score:[...score],bases:bases.map(b=>b.hp),heroHP:heroes.map(h=>h.hp)},draws:modernRenderer.info().drawCalls};
 },{source,waves,sprays});
// Use conditional DevTools breakpoints on the exact served modules. No source override,
// no extra meshes or material revisions; the trace records actual accepted put slots.
async function attachBatchTrace(p){
 const c=await p.context().newCDPSession(p),scripts=new Map(),pauses=[];
 c.on('Debugger.scriptParsed',e=>scripts.set(e.url,e.scriptId));
 c.on('Debugger.paused',e=>{pauses.push(e.reason);void c.send('Debugger.resume').catch(()=>{})});
 await c.send('Debugger.enable');
 const specs=[
  ['classic-combat.mjs',160,'globalThis.__riverBatchTrace.mark(f,"combat")'],
  ['atmosphere.mjs',247,'globalThis.__riverBatchTrace.current=null'],
  ['atmosphere.mjs',87,'globalThis.__riverBatchTrace.mark(f,"water")'],
  ['atmosphere.mjs',356,'globalThis.__riverBatchTrace.current=null'],
  ['atmosphere.mjs',219,'globalThis.__riverBatchTrace.capture(b,x,y,z,sx,sy,sz,rx,ry,rz)']
 ];
 const ids=[],locations=[];
 for(const [name,line,expr] of specs){
  const url=[...scripts.keys()].find(k=>k.split('?')[0].endsWith('/'+name));
  if(!url)throw Error('exact trace module not parsed: '+name);
  const scriptId=scripts.get(url);
  const {locations:possible}=await c.send('Debugger.getPossibleBreakpoints',{start:{scriptId,lineNumber:line,columnNumber:0},end:{scriptId,lineNumber:line+1,columnNumber:0}});
  // For one-line put(), column zero may be the declaration; select the first
  // executable body location after its opening brace, not a declaration/return.
  const min=name==='atmosphere.mjs'&&line===219?68:0;
  const location=possible.find(x=>x.lineNumber===line&&x.columnNumber>=min&&x.type!=='return')??null;
  if(!location)throw Error('no precise trace location '+name+':'+(line+1));
  const condition='(globalThis.__riverBatchTrace?.active && ('+expr+'),false)';
  const r=await c.send('Debugger.setBreakpoint',{location,condition});
  if(r.actualLocation.lineNumber!==line)throw Error('trace breakpoint relocated: '+name);
  ids.push(r.breakpointId);locations.push({name,line:line+1,column:r.actualLocation.columnNumber,type:location.type??null});
 }
 await p.evaluate(()=>{window.__riverBatchTrace={active:false,current:null,rows:[],events:[],overflow:0,
  mark(f,kind){if(!f?.a){this.current=null;return}const event={kind,mode:f.mode??null,style:f.style??1,team:f.team??null,x:f.a.x,z:f.a.y,reach:f.reach??null,age:(1-f.life)*f.max-(f.windup||0),life:f.life,max:f.max,windup:f.windup??null,cone:!!f.cone,angle:f.angle??null,serial:this.events.length};this.events.push(event);this.current=event;},
  capture(b,x,y,z,sx,sy,sz,rx,ry,rz){if(!this.current||!b||b.n>=b.max)return;if(this.rows.length>=2500){this.overflow++;return}this.rows.push({event:this.current,mesh:b.mesh.uniqueId,material:b.mat.name,name:b.mesh.name,slot:b.n,values:[x,y,z,sx,sy,sz,rx,ry,rz]});}
 }});
 return {locations,pauses,async close(){await p.evaluate(()=>{delete window.__riverBatchTrace});for(const id of ids)await c.send('Debugger.removeBreakpoint',{breakpointId:id});await c.detach();}};
}
const traceNativeFrame=async(p)=>p.evaluate(()=>{
 const t=window.__riverBatchTrace,touch=new Set();
 const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
 const snap=()=>new Map(scene.meshes.filter(m=>m.thinInstanceCount>0&&/^fx |blue-bolts|impact-sparks/.test(m.material?.name||'')).map(m=>[m.uniqueId,{n:m.thinInstanceCount,bytes:Array.from(m._thinInstanceDataStorage.matrixData.slice(0,m.thinInstanceCount*16))}]));
 drawFrame({});const baseline=snap();
 t.current=null;t.rows=[];t.events=[];t.overflow=0;t.active=true;
 try{drawFrame({})}finally{t.active=false;t.current=null}
 const traced=snap(),parity=baseline.size===traced.size&&[...baseline].every(([id,v])=>{const b=traced.get(id);return b?.n===v.n&&v.bytes.every((x,i)=>Object.is(x,b.bytes[i]))});
 const B=BABYLON,errors=[],matches=[];
 for(const q of t.rows){
  const m=scene.meshes.find(m=>m.uniqueId===q.mesh),v=q.values,key=q.mesh+':'+q.slot;
  if(touch.has(key)){errors.push('duplicate slot '+key);continue}touch.add(key);
  if(!m||q.slot>=m.thinInstanceCount){errors.push('missing real slot '+key);continue}
  const raw=Array.from(m._thinInstanceDataStorage.matrixData.slice(q.slot*16,q.slot*16+16));
  const expected=B.Matrix.Compose(new B.Vector3(...v.slice(3,6)),B.Quaternion.RotationYawPitchRoll(v[7],v[6],v[8]),new B.Vector3(...v.slice(0,3))).asArray();
  const delta=Math.max(...raw.map((x,i)=>Math.abs(x-expected[i])));
  if(!Number.isFinite(delta)||delta>.003){errors.push('matrix mismatch '+key+' '+delta);continue}
  matches.push({...q,delta,raw});
 }
 return {events:t.events,rows:matches,errors,parity,overflow:t.overflow,drawClock:renderClock,time,paused,draws:modernRenderer.info().drawCalls};
});
// Test-only per-slot vertex alpha, using the existing atmosphere dust color-buffer
// pattern. Never recolor shared contact cues or warnings. A0 stock, A all-white
// buffer, B owned slots only, A2 white, A3 stock buffer removal.
async function accentPair(p,dir,source,observed,frameName,save){
 const same=q=>q.event.kind==='combat'&&q.event.mode==='ultimate'&&q.event.style===source.style&&Math.hypot(q.event.x-source.x,q.event.z-source.z)<.01;
 const owned=observed.rows.filter(q=>q.name==='shard'&&q.material==='fx '+source.style&&same(q)),meshes=[...new Set(owned.map(q=>q.mesh))];
 if(!owned.length||meshes.length!==1)return {eligible:false,reason:'no unique actual shard mesh'};
 const id=meshes[0],all=observed.rows.filter(q=>q.mesh===id),slots=[...new Set(owned.map(q=>q.slot))],allSlots=[...new Set(all.map(q=>q.slot))];
 if(slots.length!==owned.length||allSlots.length!==all.length||!all.every(q=>Number.isInteger(q.slot)&&q.slot>=0&&q.slot<80))return {eligible:false,reason:'duplicate/invalid event slots'};
 if(observed.events.some(e=>e.kind==='combat'&&e.style===source.style&&e.mode==='ultimate'&&e.age<0))return {eligible:false,reason:'same-style charging warning active'};
 const snapshot=()=>p.evaluate(id=>{
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),target=scene.meshes.find(m=>m.uniqueId===id),color=target?._userThinInstanceBuffersStorage?.data?.color??null;
  const batches=scene.meshes.filter(m=>m.thinInstanceCount>0&&/^fx |blue-bolts|impact-sparks/.test(m.material?.name||'')).map(m=>({id:m.uniqueId,n:m.thinInstanceCount,mat:m.material.uniqueId,name:m.material.name,alpha:m.material.alpha,mode:m.material.alphaMode,raw:Array.from(m._thinInstanceDataStorage.matrixData.slice(0,m.thinInstanceCount*16)),colors:m._userThinInstanceBuffersStorage?.data?.color?Array.from(m._userThinInstanceBuffersStorage.data.color):null,vertexAlpha:m.hasVertexAlpha}));
  const effect=target?.subMeshes[0]?.effect??target?.subMeshes[0]?._drawWrapper?.effect;
  return {target:{id,targetAlpha:target?.material?.alpha,mat:target?.material?.uniqueId,mode:target?.material?.alphaMode,n:target?.thinInstanceCount,vertexAlpha:target?.hasVertexAlpha,color:color?Array.from(color):null,shader:effect?.defines??null},batches,resources:[scene.meshes.length,scene.materials.length,scene.textures.length],draws:modernRenderer.info().drawCalls,authority:{time,score:[...score],bases:bases.map(b=>b.hp),heroHP:heroes.map(h=>h.hp)},clock:renderClock,paused};
 },id);
 const a0=await snapshot();if(a0.target.n!==all.length||!allSlots.every((x)=>x<a0.target.n)||a0.target.targetAlpha!==.52||a0.target.color!==null||a0.paused)return {eligible:false,reason:'stock pool not exact or existing color buffer',observed:a0.target,owned:owned.length,all:all.length};
 const ratio=.32/.52,change=async phase=>p.evaluate(({id,phase,slots,ratio,priorAlpha})=>{
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),m=scene.meshes.find(m=>m.uniqueId===id);
  if(!m||m.name!=='shard'||!/^fx \d+$/.test(m.material?.name)||m.material.alpha!==.52)throw Error('not exact stock shard batch');
  if(phase==='stock'){m.thinInstanceSetBuffer('color',null);m.hasVertexAlpha=priorAlpha;}
  else {let data=m._userThinInstanceBuffersStorage?.data?.color;if(!data){data=new Float32Array(80*4).fill(1);m.hasVertexAlpha=true;m.thinInstanceSetBuffer('color',data,4,false);}data.fill(1);if(phase==='owned')for(const i of slots)data[i*4+3]=ratio;m.thinInstanceBufferUpdated('color');}
  drawFrame({});
 },{id,phase,slots,ratio,priorAlpha:a0.target.vertexAlpha});
 const grab=async suffix=>{const name=frameName.replace('.png',suffix+'.png');await p.screenshot({path:join(dir,name)});const bytes=await import('node:fs').then(fs=>fs.readFileSync(join(dir,name)));return {name,sha256:createHash('sha256').update(bytes).digest('hex'),resolution:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)]}};
 let a,b,a2,a3,aImage,bImage,a2Image,a3Image;try{await change('white');a=await snapshot();aImage=await grab('-A');await change('owned');b=await snapshot();bImage=await grab('-B');await change('white');a2=await snapshot();a2Image=await grab('-A2');}finally{await change('stock');a3=await snapshot();a3Image=await grab('-A3');}
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),expected=(phase)=>{if(phase==='stock')return null;const d=new Float32Array(80*4).fill(1);if(phase==='owned')for(const i of slots)d[i*4+3]=ratio;return Array.from(d)};
 const sameState=(v,phase)=>v.target.targetAlpha===a0.target.targetAlpha&&v.target.id===id&&v.target.mat===a0.target.mat&&v.target.mode===a0.target.mode&&v.target.n===a0.target.n&&v.draws===a0.draws&&!v.paused&&Math.abs(v.clock-a0.clock)<1e-6&&eq(v.authority,a0.authority)&&eq(v.resources,a0.resources)&&v.batches.length===a0.batches.length&&v.batches.every(y=>{const x=a0.batches.find(q=>q.id===y.id);return x&&y.n===x.n&&y.mat===x.mat&&y.mode===x.mode&&y.name===x.name&&y.alpha===x.alpha&&eq(y.raw,x.raw)&&eq(y.colors,y.id===id?expected(phase):x.colors)&&y.vertexAlpha===(y.id===id&&phase!=='stock'?true:x.vertexAlpha)});
 return {eligible:true,style:source.style,ownerSlots:owned.length,unrelatedSlots:all.length-owned.length,slots,isolated:true,originalAlpha:.52,candidateSlotAlpha:ratio,sharedMaterialAlpha:b.target.targetAlpha,bufferBytes:80*4*4,exactWhite:sameState(a,'white'),exactB:sameState(b,'owned'),exactA2:sameState(a2,'white'),exactA3:sameState(a3,'stock'),shaderVariant:{a0:a0.target.shader,a:a.target.shader,b:b.target.shader,a3:a3.target.shader},aImage,bImage,a2Image,a3Image,counts:{before:a0.draws,after:b.draws,restored:a3.draws,resources:a0.resources},note:'Only exactly attributed post-hit slots alpha changed using one temporary 1280-byte thin-instance RGBA buffer. No extra mesh/material/texture/draw/geometry, no arena source edit; stock buffer removed. Actual visual result requires PNG comparison.'};
}
export async function captureRiverOwner(p,dir,report,save){
 const r=report.riverOwner={scope:'Controlled legal style0 player cast near real water, actual stock scheduled neutral hit HP drop and exact owned slots alpha A0/A/B/A2/A3; normal HUD; no arena source edit, one temporary color buffer and no added draw. Not natural match movement.',frames:[],errors:[],gates:{}};
 let before,trace;
 try{
  trace=await attachBatchTrace(p);r.traceLocations=trace.locations;
  before=await p.evaluate(()=>{const q={paused,freezeUntil};freezeUntil=Number.MAX_SAFE_INTEGER;paused=false;window.__riverOwnerProbe={seen:new WeakSet(),styles:new Set(),ticks:0};return q});
  // Controlled QA station, not a natural movement or randomly selected cast.
  // Choose a legal stock position in range of both a neutral target and real water.
  // No damage, cooldown, FX, or navigation state is forged.
  for(let chunk=0;chunk<1;chunk++){
   const prepared=await p.evaluate(()=>{
    if(!active3D||!inMatch||over||kickoffActive()||paused||player.ult>time||!alive(player)||heroStyle(player)!==0)throw Error('stock local style0 ultimate unavailable');
    const reach=heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal').reach,targets=camps.concat(bosses).filter(z=>alive(z)&&!z.returning&&!towerProtected(z));
    let station=null,targetUnit=null;
    for(const z of targets){for(const d of [60,85,110,130]){if(d>=reach-8)continue;for(let i=0;i<32;i++){
     const a=i*Math.PI/16,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d,water=river.stream((x+y)*.5);
     if(!free(x,y,heroRadius(player))||inCover({x,y})||!lineClear({x,y},z)||heroes.some(h=>h!==player&&alive(h)&&D(h,z)<320)||Math.hypot(water.x-x,water.y-y)>=reach-8||!river.blocked(water.x,water.y)||river.bridges.some(b=>Math.hypot(b.x-water.x,b.y-water.y)<130))continue;
     station={x,y,yaw:Math.atan2(z.y-y,z.x-x),waterX:water.x,waterZ:water.y};targetUnit=z;break;
    }if(station)break;}if(station)break;}
    if(!station)throw Error('no legal near-water neutral station');
    clearAttack();route=[];target=null;Object.assign(player,{x:station.x,y:station.y,angle:station.yaw});rememberPose(player);Object.assign(cam,{x:station.x,y:station.y});rememberPose(cam);cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
    const initialHP=targetUnit.hp,originTime=time,prior=new Set(fx),priorHits=new Set(pendingHits);
    act('ult',station.yaw);
    const cast=fx.find(f=>!prior.has(f)&&f.mode==='ultimate'&&f.style===0),pending=pendingHits.find(f=>!priorHits.has(f)&&f.a===player&&f.b===targetUnit&&f.ultimateCast?.index===0);
    if(!cast||!pending||player.ult<=time)throw Error('stock cast or scheduled hit absent');
    window.__riverOwnerProbe.controlled={station,targetUnit,initialHP,originTime,cast,pending,reach,hero:player.spec.name};
    return {station,initialHP,originTime,reach,hero:player.spec.name,target:targetUnit.name,hitAt:pending.at,warning:fx.some(f=>f.readability?.casterId===0),cooldown:player.ult};
   });r.controlled=prepared;save();
   const warning=await p.evaluate(()=>{
    const q=window.__riverOwnerProbe,c=q.controlled,dt=tickDuration;
    for(let i=0;i<5;i++){
     for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
     update(dt);freezeUntil=Number.MAX_SAFE_INTEGER;q.ticks++;
    }
    const f=c.cast;cameraFree=true;cameraFocus.x=(f.a.x+c.station.waterX)/2;cameraFocus.y=(f.a.y+c.station.waterZ)/2;Object.assign(cam,{x:cameraFocus.x,y:cameraFocus.y});rememberPose(cam);cameraZoom=cameraGoal=.78;accumulator=tickDuration-1e-9;drawFrame({});
    const age=f.max-f.life,scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),batch=scene.meshes.filter(m=>m.material?.name==='fx 0'&&m.thinInstanceCount>0).map(m=>({name:m.name,count:m.thinInstanceCount,alpha:m.material.alpha,mode:m.material.alphaMode}));
    return {age,windup:f.windup,time,clock:renderClock,paused,initialHP:c.initialHP,targetHP:c.targetUnit.hp,stock:fx.includes(f)&&age>0&&age<f.windup&&pendingHits.includes(c.pending)&&fx.some(f=>f.readability?.casterId===0),batch};
   });
   const warningName='river-control-warning.png';await p.screenshot({path:join(dir,warningName)});const warningBytes=await import('node:fs').then(fs=>fs.readFileSync(join(dir,warningName)));r.warning={...warning,name:warningName,sha256:createHash('sha256').update(warningBytes).digest('hex')};save();
   const candidate=await p.evaluate(()=>{
    const q=window.__riverOwnerProbe,c=q.controlled,dt=tickDuration;
    for(let i=0;i<55&&!over;i++){
     for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
     update(dt);freezeUntil=Number.MAX_SAFE_INTEGER;q.ticks++;
     const f=c.cast,age=f.max-f.life-f.windup;
     if(fx.includes(f)&&age>.12&&age<.24&&c.targetUnit.hp<c.initialHP&&!pendingHits.includes(c.pending)&&time>=c.pending.at)return {found:true,controlled:true,confirmedHit:true,x:f.a.x,z:f.a.y,reach:f.reach,angle:f.angle,cone:!!f.cone,style:f.style,age,waterX:c.station.waterX,waterZ:c.station.waterZ,time,ticks:q.ticks,initialHP:c.initialHP,targetHP:c.targetUnit.hp,hitAt:c.pending.at};
    }
    return {found:false,time,over,ticks:q.ticks,targetHP:c.targetUnit.hp,initialHP:c.initialHP,hitAt:c.pending.at,castPresent:fx.includes(c.cast)};
   });
   r.latest=candidate;save();if(!candidate.found)break;
   const restore=await p.evaluate(q=>{const old={paused,third:thirdPerson,free:cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},zoom:cameraZoom,goal:cameraGoal,yaw:thirdYaw,yawGoal:thirdYawGoal,pitch:thirdPitch};old.acc=accumulator;paused=false;accumulator=tickDuration-1e-9;setThirdPerson(false);cameraFree=true;cameraFocus.x=(q.x+q.waterX)/2;cameraFocus.y=(q.z+q.waterZ)/2;Object.assign(cam,{x:cameraFocus.x,y:cameraFocus.y});rememberPose(cam);cameraZoom=cameraGoal=.78;drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('natural owner camera clock drift');return old},candidate);
   try{
    const w=await riverWitness(p),wave=w.waves.filter(v=>Math.hypot(v.source[0]-candidate.x,v.source[1]-candidate.z)<.01),spray=w.sprays.filter(v=>Math.hypot(v.source[0]-candidate.x,v.source[1]-candidate.z)<.01);
    if(!wave.length||!spray.length){r.rejected??=[];r.rejected.push({candidate,waves:wave.length,sprays:spray.length});save();continue;}
    const observed=await traceNativeFrame(p);
    const same=q=>q.event.mode==='ultimate'&&q.event.style===candidate.style&&Math.hypot(q.event.x-candidate.x,q.event.z-candidate.z)<.01;
    const exactCombat=observed.rows.filter(q=>q.event.kind==='combat'&&same(q)),exactWater=observed.rows.filter(q=>q.event.kind==='water'&&same(q));
    const matrixWater=exactWater.filter(q=>[...wave,...spray].some(a=>Math.hypot(a.x-q.raw[12],a.y-q.raw[13],a.z-q.raw[14])<.15));
    const o=await readOwners(p,candidate,wave,spray),name='river-owner-'+(r.frames.length+1)+'.png';await p.screenshot({path:join(dir,name)});const bytes=await import('node:fs').then(fs=>fs.readFileSync(join(dir,name)));
    const accent=([0,9].includes(candidate.style)&&observed.parity&&!observed.errors.length&&Math.abs(candidate.age-.12)<.15)?await accentPair(p,dir,candidate,observed,name,save):{eligible:false,reason:'trace unavailable or outside eligible post-impact phase'};
    const authorityAfter=await p.evaluate(()=>({time,score:[...score],bases:bases.map(b=>b.hp),heroHP:heroes.map(h=>h.hp)}));
    const frame={name,sha256:createHash('sha256').update(bytes).digest('hex'),resolution:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],time:o.time,source:candidate,activeStyles:[...new Set(o.events.map(q=>q.style))],water:{...w.water,waves:wave.length,sprays:spray.length},batchSummary:o.overlap,ownerEvidence:o.ownerEvidence,actualAuthorityUnchanged:JSON.stringify(authorityAfter)===JSON.stringify(o.authority),trace:{combat:exactCombat.length,water:exactWater.length,waterMatrixMatches:matrixWater.length,ordinaryHUD:!observed.paused,observed},details:o,accent};r.frames.push(frame);save();
   }finally{await p.evaluate(s=>{setThirdPerson(s.third);cameraFree=s.free;Object.assign(cameraFocus,s.focus);Object.assign(cam,s.cam);rememberPose(cam);cameraZoom=s.zoom;cameraGoal=s.goal;thirdYaw=s.yaw;thirdYawGoal=s.yawGoal;thirdPitch=s.pitch;accumulator=s.acc;paused=s.paused;freezeUntil=Number.MAX_SAFE_INTEGER},restore);}
  }
  r.gates={stockWarning:r.warning?.stock&&!r.warning.paused&&r.warning.targetHP===r.warning.initialHP&&Math.abs(r.warning.clock-r.warning.time)<1e-6&&r.warning.batch.length>0&&r.warning.batch.every(b=>b.alpha===(b.name==='cut'?.73:.52)),actualLegal:r.frames.length>0&&r.frames.every(f=>f.source.found&&f.source.controlled&&f.source.confirmedHit&&f.source.targetHP<f.source.initialHP&&f.ownerEvidence.matchingUltimate===1&&f.actualAuthorityUnchanged),actualWater:r.frames.length>0&&r.frames.every(f=>f.water.waves>0&&f.water.sprays>0&&f.water.ready),actualBatches:r.frames.length>0&&r.frames.every(f=>f.trace.combat>0&&f.trace.water===f.water.waves+f.water.sprays&&f.trace.waterMatrixMatches===f.trace.water&&f.trace.ordinaryHUD&&f.trace.observed.parity&&!f.trace.observed.overflow&&!f.trace.observed.errors.length&&Math.abs(f.trace.observed.drawClock-f.time)<1e-6),shortOnly:r.latest?.ticks<=60,actualAccent:r.frames.some(f=>f.accent?.eligible)&&r.frames.filter(f=>f.accent?.eligible).every(f=>f.accent.exactWhite&&f.accent.exactB&&f.accent.exactA2&&f.accent.exactA3),noError:trace.pauses.length===0};r.unexpectedPauses=trace.pauses;
 }catch(e){r.errors.push(String(e.stack||e));r.gates={...(r.gates||{}),noError:false}}finally{if(trace)try{await trace.close()}catch(e){r.errors.push(String(e.stack||e));r.gates.noError=false}if(before)try{await p.evaluate(b=>{delete window.__riverOwnerProbe;paused=b.paused;freezeUntil=b.freezeUntil},before)}catch(e){r.errors.push(String(e.stack||e));r.gates.noError=false}}
 r.status=r.gates&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'NATIVE_RIVER_OWNER_DIAGNOSTIC_COMPLETE':'HOLD';save();return r;
}

