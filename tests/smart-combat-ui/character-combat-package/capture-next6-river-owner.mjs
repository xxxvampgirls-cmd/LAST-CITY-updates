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
export async function captureRiverOwner(p,dir,report,save){
 const r=report.riverOwner={scope:'Actual stock short 5v5 river combat: existing water matrices, simultaneous event style/source and projected existing batch centres. No runtime source changes, no fake attacks or global dimming; shared style not exact per-particle ownership.',frames:[],errors:[],gates:{}};
 let before;
 try{
  before=await p.evaluate(()=>{const q={paused,freezeUntil};freezeUntil=Number.MAX_SAFE_INTEGER;paused=false;window.__riverOwnerProbe={seen:new WeakSet(),styles:new Set(),ticks:0};return q});
  for(let chunk=0;chunk<40&&r.frames.length<3;chunk++){
   const candidate=await p.evaluate(()=>{const q=window.__riverOwnerProbe,dt=tickDuration;for(let i=0;i<600&&!over&&time<300;i++){
    for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
    if(alive(player))bot(player,dt);update(dt);freezeUntil=Number.MAX_SAFE_INTEGER;q.ticks++;
    for(const f of fx){if(f.mode!=='ultimate'||!f.a||!f.reach||q.seen.has(f)||q.styles.has(f.style))continue;const age=f.max-f.life-f.windup;if(!(age>.12&&age<.24))continue;const p=river.stream((f.a.x+f.a.y)*.5),dx=p.x-f.a.x,dz=p.y-f.a.y,d=Math.hypot(dx,dz);if(d>=f.reach||f.cone&&dx*Math.cos(f.angle)+dz*Math.sin(f.angle)<.2*d||!river.blocked(p.x,p.y)||river.bridges.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<110))continue;
     q.seen.add(f);q.styles.add(f.style);return {found:true,x:f.a.x,z:f.a.y,reach:f.reach,angle:f.angle,cone:!!f.cone,style:f.style,age,waterX:p.x,waterZ:p.y,time,ticks:q.ticks};
    }
   }return {found:false,time,over,ticks:q.ticks};});
   r.latest=candidate;save();if(!candidate.found){if(candidate.over||candidate.time>=300)break;continue;}
   const restore=await p.evaluate(q=>{const old={paused,third:thirdPerson,free:cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},zoom:cameraZoom,goal:cameraGoal,yaw:thirdYaw,yawGoal:thirdYawGoal,pitch:thirdPitch};paused=true;setThirdPerson(false);cameraFree=true;cameraFocus.x=(q.x+q.waterX)/2;cameraFocus.y=(q.z+q.waterZ)/2;Object.assign(cam,{x:cameraFocus.x,y:cameraFocus.y});rememberPose(cam);cameraZoom=cameraGoal=.78;drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('natural owner camera clock drift');return old},candidate);
   try{
    const w=await riverWitness(p),wave=w.waves.filter(v=>Math.hypot(v.source[0]-candidate.x,v.source[1]-candidate.z)<.01),spray=w.sprays.filter(v=>Math.hypot(v.source[0]-candidate.x,v.source[1]-candidate.z)<.01);
    if(!wave.length||!spray.length){r.rejected??=[];r.rejected.push({candidate,waves:wave.length,sprays:spray.length});save();continue;}
    const o=await readOwners(p,candidate,wave,spray),name='river-owner-'+(r.frames.length+1)+'.png';await p.screenshot({path:join(dir,name)});const bytes=await import('node:fs').then(fs=>fs.readFileSync(join(dir,name)));
    const authorityAfter=await p.evaluate(()=>({time,score:[...score],bases:bases.map(b=>b.hp),heroHP:heroes.map(h=>h.hp)}));
    const frame={name,sha256:createHash('sha256').update(bytes).digest('hex'),resolution:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],time:o.time,source:candidate,activeStyles:[...new Set(o.events.map(q=>q.style))],water:{...w.water,waves:wave.length,sprays:spray.length},batchSummary:o.overlap,ownerEvidence:o.ownerEvidence,actualAuthorityUnchanged:JSON.stringify(authorityAfter)===JSON.stringify(o.authority),details:o};r.frames.push(frame);save();
   }finally{await p.evaluate(s=>{setThirdPerson(s.third);cameraFree=s.free;Object.assign(cameraFocus,s.focus);Object.assign(cam,s.cam);rememberPose(cam);cameraZoom=s.zoom;cameraGoal=s.goal;thirdYaw=s.yaw;thirdYawGoal=s.yawGoal;thirdPitch=s.pitch;paused=s.paused;freezeUntil=Number.MAX_SAFE_INTEGER},restore);}
  }
  r.gates={actualNatural:r.frames.length>0&&r.frames.every(f=>f.source.found&&f.ownerEvidence.matchingUltimate===1&&f.actualAuthorityUnchanged),actualWater:r.frames.length>0&&r.frames.every(f=>f.water.waves>0&&f.water.sprays>0&&f.water.ready),actualBatches:r.frames.length>0&&r.frames.every(f=>f.batchSummary.some(q=>q.style===f.source.style&&q.count>0)&&f.batchSummary.some(q=>q.material==='blue-bolts'&&q.nearWater>0)),shortOnly:r.latest?.time<=300.02,noError:true};
 }catch(e){r.errors.push(String(e.stack||e));r.gates={...(r.gates||{}),noError:false}}finally{if(before)try{await p.evaluate(b=>{delete window.__riverOwnerProbe;paused=b.paused;freezeUntil=b.freezeUntil},before)}catch(e){r.errors.push(String(e.stack||e));r.gates.noError=false}}
 r.status=r.gates&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'NATIVE_RIVER_OWNER_DIAGNOSTIC_COMPLETE':'HOLD';save();return r;
}

