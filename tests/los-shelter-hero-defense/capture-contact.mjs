// Native-only actual contact A/B/A2. Optional bounded natural virtual player seek.
// No fabricated event, hit calls, HP/shield mutations, repositioning, or synthetic images.
const kinds=['guard','heavy'];
export function evaluateTriplet(frames,kind){
 const valid=frames.length===3&&frames.every(r=>r.native&&r.contactWitness?.sameIdentity&&r.contactWitness?.globallyUnique&&r.contactWitness?.event);
 if(!valid)return {status:'HOLD',reason:'missing native event witness'};
 const [a,b,a2]=frames, [A,B,A2]=frames.map(r=>r.contactWitness);
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const key=kind==='guard'?'guards':'heavies',accept=kind==='guard'?'acceptedGuardRecords':'acceptedHeavyRecords';
 const actorAndCamera=frames.every(r=>r.time===a.time&&r.phase===a.phase&&same(r.actor,a.actor)&&same(r.camera,a.camera)&&same(r.light,a.light)&&same(r.resolution,a.resolution));
 const authority=frames.every(r=>same(r.contactWitness.authority,A.authority)&&same(r.contactWitness.event,A.event));
 // Same live effect identity, no extra resource or instance allocation. Full frame
 // comparison intentionally strict; unrelated visual drift produces HOLD not PASS.
 const resources=same(A.resources,B.resources)&&same(A.resources,A2.resources);
 const originalCounts=A.factory?.[key]===0&&A2.factory?.[key]===0&&A.factory?.legacy?.[accept]===0&&A2.factory?.legacy?.[accept]===0;
 const candidateCount=B.factory?.[key]===1&&B.factory?.legacy?.[accept]===1;
 const factoryUnchanged=['projectiles','respawns','impacts','dashes','recalls','expectedInstances'].every(k=>A.factory?.[k]===B.factory?.[k]&&A.factory?.[k]===A2.factory?.[k])&&same(A.factory?.visuals,B.factory?.visuals)&&same(A.factory?.visuals,A2.factory?.visuals);
 const nativeCounter=frames.every(r=>Number.isFinite(r.draws)&&Number.isFinite(r.indices)&&r.draws===a.draws&&r.indices===a.indices);
 const restored=a.sha256===a2.sha256, visiblyChanged=a.sha256!==b.sha256;
 const gates={actorAndCamera,authority,resources,originalCounts,candidateCount,factoryUnchanged,nativeCounter,restored,visiblyChanged};
 return {status:Object.values(gates).every(Boolean)?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,limits:'Native CPU/software frame evidence only; no device FPS or art acceptance'};
}
// Call inside existing paused/active natural match after legal actual event appears.
// This call freezes only for the comparison and restores previous scheduling.
export async function captureContactAtCurrentFrame(page,dir,commit,capture,{kind='guard',label='natural-contact'}={}){
 if(!kinds.includes(kind))throw Error('invalid contact kind');
 const saved=await page.evaluate(kind=>{
  if(!inMatch||over||assetLoading||!alive(player)||window.__lcContactNativeWitness||typeof window.setPremiumContactAccentPreview!=='function')return null;
  const match=f=>f&&f.a&&[0,1,3,4,5,6,7,9].includes(f.style)&&!f.radius&&!f.projectile&&!f.slash&&!f.destruction&&!f.readability&&f.emberBorn===undefined&&[f.a.x,f.a.y,f.angle,f.life].every(Number.isFinite)&&f.life>0&&f.life<=f.max&&(kind==='guard'?f.mode==='guard'&&f.reach===19&&f.max===.26:f.mode==='crush'&&f.reach===38&&f.max===.48);
  const inspect=window.premiumEffectFactoryInspect?.();if(!inspect?.enabled||!inspect.contactRequested)return null;
  // Match player's natural current camera: no teleport or forced pose.
  const legal=fx.filter(match);
  // Exactly one nearby event of requested type; avoid confusing two contacts.
  if(legal.length!==1||D(legal[0].a,player)>=200)return null;const target=legal[0];
  const state={paused,freezeUntil,accumulator,preview:inspect.contactAccentPreview};
  paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
  const snapshot=()=>({mode:target.mode,style:target.style,reach:target.reach,max:target.max,life:target.life,angle:target.angle,a:[target.a.x,target.a.y]});
  const currentRecord=snapshot();
  window.__lcContactNativeWitness=scene=>{
   const actors=arr=>arr.map(z=>[z.kind,z.team,z.i??null,z.x,z.y,z.hp,z.shield??null,z.resp??null,z.dash??null,z.ult??null,z.cd??null,z.petSlowUntil??null,z.petFrostUntil??null,z.petStunUntil??null,z.petWeakenUntil??null]);
   const fState=window.premiumEffectFactoryInspect?.();
   // Capture exact submitted scene resources and native thin instance counts.
   const meshes=scene.meshes.map(m=>[m.uniqueId,m.name,m.material?.name??null,m.isEnabled(),m.thinInstanceCount??0,m.getTotalIndices?.()??null]);
   const resources={meshes,materials:scene.materials.map(m=>[m.uniqueId,m.name]),textures:scene.textures.map(t=>[t.uniqueId,t.name]),lights:scene.lights.map(l=>[l.uniqueId,l.name]),activeIndices:scene.getActiveIndices()};
   return {globallyUnique:fx.filter(match).length===1,sameIdentity:fx.includes(target)&&match(target)&&JSON.stringify(snapshot())===JSON.stringify(currentRecord),event:snapshot(),factory:fState,
    authority:{time,hero:actors(heroes),minions:actors(minions),towers:actors(towers),bases:actors(bases),neutral:actors(camps.concat(bosses)),score:[...score],pending:pendingHits.map(p=>[p.a.kind,p.a.team,p.a.i??null,p.a.x,p.a.y,p.b.kind,p.b.team,p.b.i??null,p.b.x,p.b.y,p.amount,p.at,p.range]),fx:fx.map(f=>[f.mode??null,f.style??null,f.reach??null,f.life,f.max,f.a?.x,f.a?.y,f.b?.x??null,f.b?.y??null,f.angle??null])},resources};
  };
  return {state,event:currentRecord};
 },kind);
 if(!saved)return {status:'HOLD',reason:'UNOBSERVED unique nearby actual contact event'};
 const frames=[];
 try{
  for(const [lane,on] of [['A',false],['B',true],['A2',false]]){
   await page.evaluate(on=>{if(window.setPremiumContactAccentPreview?.(on)!==on)throw Error('contact toggle rejected')},on);
   // Wait for actual submitted render state after toggle; capture callback records
   // same-frame factory/resources, not a post-hoc CPU approximation.
   await page.waitForFunction(({on,kind})=>{const s=window.premiumEffectFactoryInspect?.();const k=kind==='guard'?'guards':'heavies';return s?.contactAccentPreview===on&&(on?s[k]>0:s[k]===0)}, {on,kind},{timeout:10000});
   const frame=await capture(page,dir,label+'-'+kind+'-'+lane,{scenario:'NATURAL_ACTUAL_CONTACT_A_B_A2',kind,lane,event:saved.event},commit);
   frames.push(frame);
  }
  return {...evaluateTriplet(frames,kind),event:saved.event,frames};
 }catch(e){return {status:'HOLD',reason:String(e.message||e),event:saved.event,frames}}
 finally{await page.evaluate(s=>{delete window.__lcContactNativeWitness;window.setPremiumContactAccentPreview?.(s.preview);paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},saved.state)}
}
// Use only if existing match runner has not already advanced; returns on terminal.
// The seek doesn't create or force records: bot logic and optional existing player
// abilities are legal real actions and naturally update hit scheduler/authority.
export async function seekContactAccent(page,dir,commit,capture,{kind='guard',label='natural-contact',maxChunks=50,maxSteps=30}={}){
 if(!kinds.includes(kind)||!Number.isInteger(maxChunks)||maxChunks<1||maxChunks>120||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>100)throw Error('search limits');
 let scanned=0;
 for(let i=0;i<maxChunks;i++){
  const row=await page.evaluate(({kind,maxSteps})=>{
   let count=0;for(let j=0;j<maxSteps&&!over;j++){
    if(alive(player)){
     bot(player,.05);
     // A real shield spell may expose guard contacts, but only if the owner's
     // current selected spell is shield and a legal nearby enemy exists.
     if(kind==='guard'&&profile.spell==='shield'&&spellCd<=time&&heroes.some(h=>h.team!==player.team&&alive(h)&&visibleTarget(h)&&D(h,player)<155))spell();
    }
    update(.05);count++;
    const qualifying=fx.filter(f=>f?.a&&[0,1,3,4,5,6,7,9].includes(f.style)&&!f.radius&&!f.projectile&&!f.slash&&!f.destruction&&!f.readability&&f.emberBorn===undefined&&f.life>0&&(kind==='guard'?f.mode==='guard'&&f.reach===19&&f.max===.26:f.mode==='crush'&&f.reach===38&&f.max===.48));
    if(qualifying.length===1&&D(qualifying[0].a,player)<200)return {count,found:true,over,time};
   }return {count,found:false,over,time}
  },{kind,maxSteps});scanned+=row.count;
  if(row.found){const result=await captureContactAtCurrentFrame(page,dir,commit,capture,{kind,label:label+'-'+i});return {...result,scanned,terminal:row.over}}
  if(row.over)return {status:'HOLD',reason:'UNOBSERVED before match terminal',scanned,terminal:true};
 }
 return {status:'HOLD',reason:'UNOBSERVED within bounded real simulation',scanned,terminal:false};
}
