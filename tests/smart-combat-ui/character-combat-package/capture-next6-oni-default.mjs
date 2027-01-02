import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const facts=(r,w,i,c)=>w.authority.nav&&i.authority.nav&&c.authority.nav&&w.authority.targetHP===r.station.initialHP&&i.authority.targetHP<r.station.initialHP&&w.authority.hero===3&&i.authority.hero===3&&c.authority.hero===3;
export async function captureOniImpactPigment(p,output,head){
 const r={scope:'Actual ordinary-default Oni impact pigment through stock source, no test-side material edits; actual cast at legal neutral station, no phone FPS claim',head,frames:[],errors:[],gates:{}};
 try{
 const data=await p.evaluate(()=>{
  const B=BABYLON,canvas=$('artScene'),scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
  if(!scene||!active3D||player.i!==3||player.team!==0||kickoffActive()||paused||player.ult>time)throw Error('actual native Oni not available');
  const engine=scene.getEngine(),frames=[],hits=[];
  let station=null,target=null;
  for(const z of camps.filter(z=>alive(z)&&!z.returning).sort((a,b)=>D(player,a)-D(player,b))){
   for(const d of [105,130,155,180]){
    for(let i=0;i<16;i++){
     const a=i*Math.PI/8,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;
     if(free(x,y,heroRadius(player))&&!inCover({x,y})&&lineClear({x,y},z)&&heroes.every(h=>h===player||!alive(h)||D(h,z)>320)){station={x,y,yaw:Math.atan2(z.y-y,z.x-x)};target=z;break}
    }if(station)break;
   }if(station)break;
  }
  if(!station)throw Error('no legal neutral target');
  const old={paused,freezeUntil,accumulator,animations:scene.animationsEnabled,hit,orbit,yaw,ca,sa,tilt,tiltGoal};
  const step=()=>{for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel}rememberPose(cam);if(pet.summoned)rememberPose(pet);update(tickDuration)};
  const snapshot=()=>({
   time,ult:player.ult,targetHP:target.hp,hero:player.i,x:player.x,y:player.y,warning:fx.filter(f=>f.readability?.casterId===3).map(f=>({...f.readability})),
   pending:pendingHits.filter(f=>f.a===player).map(f=>[f.at,f.amount,f.range]),nav:free(player.x,player.y,heroRadius(player)),
   units:[...heroes,...minions,...camps,...bosses,...towers,...bases].map(h=>[h.x,h.y,h.hp]),gold:player.gold,score:score.slice()
  });
  const batch=()=>scene.meshes.find(m=>m.name==='shard'&&m.material?.name==='fx 3' );
  const makeFrame=(name,mesh,phase)=>{let got;const obs=scene.onAfterRenderObservable.addOnce(()=>{
   const cam3=scene.activeCamera,data=mesh._thinInstanceDataStorage.matrixData,n=mesh.thinInstanceCount;
   const cut=scene.meshes.find(m=>m.name==='cut'&&m.material?.name==='fx 3'&&m.thinInstanceCount>0);
   got={name,phase,image:canvas.toDataURL('image/png').split(',')[1],authority:snapshot(),clock:renderClock,resolution:[canvas.width,canvas.height],
    mode:cam3.mode,view:Array.from(cam3.getViewMatrix().m),projection:Array.from(cam3.getProjectionMatrix().m),position:cam3.position.asArray(),
    dayNight:modernRenderer.info().dayNight,pose:scene.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0).map(m=>[m.uniqueId,Array.from(m.getWorldMatrix().m),Array.from(m.skeleton.getTransformMatrices(m))]).sort((a,b)=>a[0]-b[0]),
    actualStyle3:fx.filter(f=>f.style===3).map(f=>({mode:f.mode,reach:f.reach,max:f.max,age:f.max-f.life,angle:f.angle,at:f.a&&[f.a.x,f.a.y]})),factory:window.premiumEffectFactoryInspect?.(),
    lighting:scene.lights.map(l=>[l.id,l.isEnabled(),l.intensity,l.diffuse?.asArray(),l.position?.asArray(),l.direction?.asArray()]),exposure:scene.imageProcessingConfiguration.exposure,
    resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length],draws:engine._drawCalls.current,indices:scene.getActiveIndices(),
    mesh:{id:mesh.uniqueId,materialId:mesh.material.uniqueId,alphaMode:mesh.material.alphaMode,alpha:mesh.material.alpha,emissive:mesh.material.emissiveColor.asArray(),geometry:mesh.geometry.uniqueId,shader:mesh.subMeshes[0]?.effect?.defines??mesh.subMeshes[0]?._drawWrapper?.effect?.defines??null,count:n,matrices:Array.from(data.slice(0,n*16))},
    ribbon:cut?{id:cut.uniqueId,material:cut.material.uniqueId,mode:cut.material.alphaMode,count:cut.thinInstanceCount,matrices:Array.from(cut._thinInstanceDataStorage.matrixData.slice(0,cut.thinInstanceCount*16))}:null
   };
  });try{drawFrame({})}finally{scene.onAfterRenderObservable.remove(obs)}if(!got||Math.abs(got.clock-time)>1e-6)throw Error('actual stock draw frame missing '+name);frames.push(got)};
  let firstMaterial=null;
  const sourceFrame=(phase)=>{paused=true;scene.animationsEnabled=false;drawFrame({});const m=batch();if(!m||m.material.alpha!==.52)throw Error('actual Oni shard material absent '+phase);firstMaterial??=m.material.uniqueId;if(m.material.uniqueId!==firstMaterial)throw Error('material reallocated');makeFrame(phase,m,phase);scene.animationsEnabled=old.animations;paused=false};
  try{
   clearAttack();route=[];Object.assign(player,{x:station.x,y:station.y,angle:station.yaw});rememberPose(player);Object.assign(cam,{x:station.x,y:station.y});rememberPose(cam);cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;thirdPose=null;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
   // Existing turnView() still runs in paused frames. Snap its actual target, not the Babylon matrix.
   yaw=orbit;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=clamp(tiltGoal,29-pitches[pitchChoice],73-pitches[pitchChoice]);
   const initialHP=target.hp;
   hit=function(a,b,...args){const hp=b.hp,result=old.hit(a,b,...args);if(a===player&&b===target&&b.hp<hp)hits.push({time,before:hp,after:b.hp});return result};
   const prior=new Set(fx);act('ult',station.yaw);const cast=fx.find(f=>!prior.has(f)&&f.mode==='ultimate'&&f.style===3&&f.cone===true);
   if(!cast||cast.reach!==290||cast.windup!==.18||cast.max!==.75)throw Error('unexpected actual ultimate');
   const start=snapshot();for(let i=0;i<5;i++)step();const warnAge=cast.max-cast.life;if(!(warnAge>0&&warnAge<cast.windup))throw Error('warning age');sourceFrame('windup');
   for(let i=0;i<15;i++)step();const impactAge=cast.max-cast.life;if(!(impactAge>cast.windup&&impactAge<cast.max))throw Error('impact age');sourceFrame('impact');for(let i=0;i<31;i++)step();sourceFrame('cleanup');
   return {station:{...station,target:target.name,initialHP},start,hits,warnAge,impactAge,castExpired:!fx.includes(cast),cast:{reach:cast.reach,windup:cast.windup,max:cast.max,style:cast.style,cone:cast.cone},frames,blendModes:{add:B.Engine.ALPHA_ADD,combine:B.Engine.ALPHA_COMBINE}};
  }finally{hit=old.hit;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations;orbit=old.orbit;yaw=old.yaw;ca=old.ca;sa=old.sa;tilt=old.tilt;tiltGoal=old.tiltGoal}
 });
 const {frames,...rest}=data;Object.assign(r,rest);
 for(const f of frames){const {image,pose,...meta}=f,b=Buffer.from(image,'base64'),name=f.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...meta,poseSha256:sha(JSON.stringify(pose)),name,native:true,backend:'WebGL',sha256:sha(b)})}
 const [w,i,c]=r.frames;
 r.gates={actualCast:r.cast.reach===290&&r.cast.windup===.18&&r.start.ult>r.start.time&&r.start.warning.length===1&&r.warnAge>0&&r.warnAge<.18&&r.impactAge>.18,
  actualHit:r.hits.some(h=>h.before>h.after),threeNative:r.frames.length===3&&r.frames.every(f=>f.native&&f.backend==='WebGL'&&f.clock===f.authority.time),
  warningPreserved:w.mesh.alphaMode===r.blendModes.add&&w.mesh.count>0&&w.mesh.alpha===.52,
  impactPigment:i.mesh.alphaMode===r.blendModes.combine&&i.mesh.count>0&&i.mesh.alpha===.52&&i.ribbon?.mode===r.blendModes.add,
  cleanup:r.castExpired&&c.mesh.alphaMode===r.blendModes.add,
  actualHeavyCue:i.actualStyle3.some(f=>f.mode==='crush'&&f.reach===38&&f.max===.48)&&i.factory?.heavies>0&&i.factory?.oniWaves>0,
  sameExistingResource:[i,c].every(f=>['id','materialId','geometry','alpha','emissive'].every(k=>eq(f.mesh[k],w.mesh[k]))),
  sameTargetShader:typeof w.mesh.shader==='string'&&w.mesh.shader===i.mesh.shader,
  authority:facts(r,w,i,c)};
 }catch(e){r.errors.push(String(e.stack||e))}
 r.status=Object.values(r.gates).length===10&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'ONI_IMPACT_PIGMENT_PASS_ART_DEVICE_PENDING':'HOLD';return r;
}
