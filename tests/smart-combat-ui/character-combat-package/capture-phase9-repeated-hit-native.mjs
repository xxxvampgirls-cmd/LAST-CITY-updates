// Targeted source-change witness, using the same stock fixed tick and actual
// afterDrawPhase hooks as capture-phase9-draw-phase / ordinary natural fixture.
// No player relocation, HP/target/cooldown writes, forced animation or new renderer.
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
const EPS=1e-6,near=(x,y,e=EPS)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=e;
const validHit=h=>h&&h.id===0&&h.team===0&&[1,2].includes(h.attackerTeam)&&Number.isSafeInteger(h.serial)&&h.serial>0&&Number.isFinite(h.time)&&Number.isFinite(h.before)&&Number.isFinite(h.after)&&h.after<h.before&&h.after>0&&h.sameSpace===true&&h.los===true&&h.protected===false&&near(h.recoilAfter,h.time+.18);
const expectedPhase=f=>(1-Math.max(0,Math.min(1,f.actor.hit)))*.18/.24;
function poseDifference(a,b){
 const by=new Map((b?.bones||[]).map(x=>[x.name,x.final]));let delta=0;
 for(const x of a?.bones||[]){const y=by.get(x.name);if(y?.length===16&&x.final?.length===16)delta=Math.max(delta,...x.final.map((v,i)=>Math.abs(v-y[i])));}
 return delta;
}
export function validateHitPair(c){
 const [first,pre,second]=[c.firstFrame,c.preFrame,c.secondFrame],h1=c.first,h2=c.second;
 const native=f=>f?.native===true&&f.id===0&&f.backend==='WebGL'&&f.rigs===10&&f.actor?.id===0&&near(f.actor.time,f.time)&&Number.isFinite(f.actor.hit)&&f.actor.hit>0&&f.actor.hit<=1&&f.actor?.alive===true&&f.actor?.priorityHit===true&&f.owner?.drawn===true&&f.owner?.drawError===0&&f.owner?.bones>0&&f.clip?.name==='Hit_Knockback'&&f.clip?.started===true&&f.clip?.ownerTrackCount>0&&f.clip?.keyWitness?.some(k=>Number.isFinite(k.before?.frame)&&Number.isFinite(k.after?.frame)&&k.before.frame<=f.clip.frame+.001&&k.after.frame>=f.clip.frame-.001&&k.before.value?.every(Number.isFinite)&&k.after.value?.every(Number.isFinite))&&f.bones?.length>0&&Number.isFinite(f.clip.frame)&&f.clip.to>f.clip.from&&near(f.clip.phase,(f.clip.frame-f.clip.from)/(f.clip.to-f.clip.from),.001)&&near(f.time,f.clock)&&f.hud?.unchanged===true;
 const stock=validHit(h1)&&validHit(h2)&&h1.serial<h2.serial&&(h1.recoilBefore===null||Number.isFinite(h1.recoilBefore)&&h1.recoilBefore<=h1.time+EPS)&&h2.time>h1.time+.025&&h2.time<h1.recoilAfter-EPS&&near(h2.recoilBefore,h1.recoilAfter)&&h2.recoilAfter>h1.recoilAfter;
 const clocks=stock&&native(first)&&native(pre)&&native(second)&&first.owner.id===pre.owner.id&&pre.owner.id===second.owner.id&&near(first.time,h1.time)&&pre.time>first.time&&pre.time<second.time&&near(second.time,h2.time)&&near(first.actor.hp,h1.after)&&near(pre.actor.hp,h1.after)&&near(second.actor.hp,h2.after)&&near(first.actor.recoilUntil,h1.recoilAfter)&&near(pre.actor.recoilUntil,h1.recoilAfter)&&near(second.actor.recoilUntil,h2.recoilAfter);
 const sample=clocks&&near(first.clip.phase,expectedPhase(first),.001)&&near(pre.clip.phase,expectedPhase(pre),.001)&&near(second.clip.phase,expectedPhase(second),.001)&&pre.clip.phase>.08&&second.clip.phase<.025&&second.clip.phase<pre.clip.phase&&pre.clip.weight>0&&second.clip.weight>0;
 const actualPose=clocks&&poseDifference(first,pre)>1e-4&&poseDifference(pre,second)>1e-4;
 return {stockLegalFreshPair:!!stock,actualNativeOwnerAndClocks:!!clocks,authorClipReset:!!sample,drawnPoseChange:!!actualPose};
}
export async function captureRepeatedHit(p,out,commit,save=()=>{}){
 const r={scope:'One ordinary-root natural Sakura damage-pair only; actual stock hit observer and afterDrawPhase, no whole match or previous grip/ults, source fallback rule verified separately, no hardware/art claim',commit,status:'HOLD',attempts:[],frames:[],errors:[],gates:{}};
 let started=false;
 async function capture(label){
  const result=await p.evaluate(label=>{
   const q=window.__recoilQA,s=q.scene,h=player,root=s.getTransformNodeByName('custom-hero-0');
   const owner=root?.getChildMeshes(false).find(m=>m.skeleton&&m.getTotalVertices()>0&&!m.name.includes('SakuraGlaive'));
   if(!owner)throw Error('actual native Sakura mesh unavailable');
   const sk=owner.skeleton,targets=new Set([...sk.bones,...sk.bones.map(b=>b.getTransformNode()).filter(Boolean)]),raw=m=>Array.from(m?._worldMatrix?.m||[]);
   let drawn=null,image=null;const drawRows=[];
   const mo=owner.onAfterRenderObservable.add(()=>drawRows.push({id:owner.uniqueId,pass:s.getEngine().currentRenderPassId,matrix:raw(owner)}));
   const obs=s.onAfterDrawPhaseObservable.add(()=>{
    if(drawn)return;
    const pass=s.getEngine().currentRenderPassId,om=raw(owner),actual=drawRows.filter(x=>x.pass===pass&&x.id===owner.uniqueId).at(-1);
    const diff=actual?.matrix?.length===16&&om.length===16?Math.max(...om.map((v,i)=>Math.abs(v-actual.matrix[i]))):null;
    const groups=s.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(x=>targets.has(x.target)));
    const g=groups.find(g=>g.name==='Hit_Knockback');
    const tracks=g?.targetedAnimations.filter(x=>targets.has(x.target))||[];
    const af=g?.animatables?.[0]?.masterFrame,from=g?.from,to=g?.to;
    const keyWitness=tracks.filter(x=>/hip|spine|chest|neck|head/i.test(x.target.name||'')).slice(0,8).map(x=>{
     const keys=x.animation.getKeys(),a=keys.filter(k=>k.frame<=af).at(-1)||keys[0],b=keys.find(k=>k.frame>=af)||keys.at(-1);
     const value=k=>k?.value?.asArray?.()??(Number.isFinite(k?.value)?[k.value]:null);
     return {target:x.target.name,property:x.animation.targetProperty,keys:keys.length,before:{frame:a?.frame,value:value(a)},after:{frame:b?.frame,value:value(b)}};
    }).filter(x=>x.keys>1&&Number.isFinite(x.before.frame)&&Number.isFinite(x.after.frame)&&x.before.value&&x.after.value);
    const bones=sk.bones.filter(b=>/hip|spine|chest|neck|head/i.test(b.name)).slice(0,18).map(b=>({name:b.name,final:Array.from(b.getFinalMatrix().m)})).filter(b=>b.final.length===16&&b.final.every(Number.isFinite));
    drawn={id:0,label,time,clock:renderClock,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,actor:q.actor(),owner:{name:owner.name,id:owner.uniqueId,drawn:!!actual,drawError:diff,bones:sk.bones.length,vertices:owner.getTotalVertices(),pass},clip:g?{name:g.name,started:g.isStarted,from,to,frame:af,phase:Number.isFinite(af)&&to>from?(af-from)/(to-from):null,weight:g.animatables?.[0]?.weight??null,ownerTrackCount:tracks.length,keyWitness}:null,groups:groups.map(g=>({name:g.name,frame:g.animatables?.[0]?.masterFrame??null,weight:g.animatables?.[0]?.weight??null})),bones};
   });
   const after=s.onAfterRenderObservable.addOnce(()=>{const canvas=s.getEngine().getRenderingCanvas();image={data:canvas.toDataURL('image/png').split(',')[1],resolution:[canvas.width,canvas.height]};});
   try{q.draw()}finally{s.onAfterDrawPhaseObservable.remove(obs);s.onAfterRenderObservable.remove(after);owner.onAfterRenderObservable.remove(mo)}
   if(!drawn||!image||Math.abs(drawn.time-drawn.clock)>1e-6)throw Error('actual draw-phase and clock missing');return {...drawn,...image};
  },label);
  const {data,...row}=result,name=label+'.png',b=Buffer.from(data,'base64');writeFileSync(join(out,name),b);
  if(b.readUInt32BE(16)!==row.resolution[0]||b.readUInt32BE(20)!==row.resolution[1])throw Error('actual PNG size mismatch');
  const hudName=label+'-hud.png';await p.screenshot({path:join(out,hudName),animations:'allow'});const hb=readFileSync(join(out,hudName)),after=await p.evaluate(()=>window.__recoilQA.actor());
  const unchanged=near(after.time,row.actor.time)&&near(after.hp,row.actor.hp)&&near(after.recoilUntil,row.actor.recoilUntil)&&after.priorityHit===row.actor.priorityHit;
  const f={...row,name,sha256:sha(b),native:true,hud:{name:hudName,sha256:sha(hb),resolution:[hb.readUInt32BE(16),hb.readUInt32BE(20)],unchanged}};r.frames.push(f);save(r);return f;
 }
 try{
  r.initial=await p.evaluate(()=>{
   if(!inMatch||!active3D||assetLoading||kickoffActive()||paused||over||idx!==0||heroStyle(player)!==0||modernRenderer.info().riggedHeroes!==10)throw Error('actual ordinary Sakura unavailable');
   const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));if(!scene)throw Error('native scene absent');
   const old={hit,freezeUntil,accumulator},q=window.__recoilQA={scene,old,ticks:0,serial:0,rows:[],protectedHits:0,scanned:0,
    actor(){const h=player,strike=(h.strikeEnd??0)>time,cast=(h.castUntil??0)>time,dash=(h.dashMotion?.end??0)>time,spawn=(h.spawnEnd??0)>time,hit=Math.max(0,Math.min(1,(h.recoilUntil-time)/.18||0));return {id:heroStyle(h),time,hp:h.hp,x:h.x,y:h.y,alive:alive(h),recoilUntil:h.recoilUntil??null,hit,strike,cast,dash,spawn,priorityHit:alive(h)&&hit>0&&!strike&&!cast&&!dash&&!spawn&&!paused&&!over};},
    step(){for(const h of heroes.concat(minions))rememberPose(h);for(const c of camps.concat(bosses))if(c.species){rememberPose(c);c.lastTravel=c.travel;}if(pet.summoned)rememberPose(pet);rememberPose(cam);if(alive(player))bot(player,tickDuration);update(tickDuration);freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;this.ticks++;},
    draw(){freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=tickDuration;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('stock draw clock mismatch');}finally{accumulator=0;}},
    predicted(){return pendingHits.filter(h=>h.b===player&&h.a!==player&&alive(h.a)&&h.a.team!==player.team&&h.at>time+2.5*tickDuration&&h.at<time+.18-1e-6&&strikeInRange(h.a,h.b,h.range)).map(h=>({at:h.at,kind:h.a.kind,team:h.a.team,range:h.range}));},
    finish(){hit=old.hit;freezeUntil=old.freezeUntil;accumulator=old.accumulator;delete window.__recoilQA;}
   };
   // Original authority is called exactly once, unchanged args. Read-only receipt.
   hit=function(a,b,...args){const before=b.hp,recoilBefore=b.recoilUntil??-Infinity,protectedBefore=towerProtected(b),sameSpace=duelSameSpace(a,b),los=lineClear(a,strikeAim(a,b));const ret=old.hit(a,b,...args);
    if(b.hp<before&&protectedBefore)q.protectedHits++;
    if(b===player&&b.hp<before){const row={serial:++q.serial,id:heroStyle(b),team:b.team,attackerTeam:a.team,attackerKind:a.kind,time,before,after:b.hp,recoilBefore:Number.isFinite(recoilBefore)?recoilBefore:null,recoilAfter:b.recoilUntil??null,protected:protectedBefore,sameSpace,los};q.rows.push(row);if(q.rows.length>1000)q.rows.shift();}
    return ret;};
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
   return {time,version:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD,profile:{hero:heroStyle(player),map:idx,speed:Number($('speed').value),phase9:phase9===true},teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),bases:bases.map(b=>b.hp),backend:modernRenderer.info().api};});
  started=true;save(r);
  // Search legal natural opportunities only. Prefer an already scheduled second
  // stock contact a few ticks ahead to avoid unnecessary native captures.
  for(let attempt=0;attempt<4;attempt++){
   let candidate=null;
   for(let batch=0;batch<24&&!candidate;batch++){
    const result=await p.evaluate(()=>{
     const q=window.__recoilQA,limit=240;
     for(let i=0;i<600&&!over&&time<limit;i++){const serial=q.serial;q.step();q.scanned++;if(q.serial===serial+1){const h=q.rows.at(-1),state=q.actor(),predicted=q.predicted();
       if(state.priorityHit&&h.sameSpace&&h.los&&!h.protected&&h.attackerTeam!==h.team&&h.after>0&&(h.recoilBefore===null||h.recoilBefore<=time+1e-6)&&predicted.length)return {first:h,predicted,time,done:false};}}
     return {time,done:over||time>=limit};
    });if(result.first)candidate=result;else if(result.done)break;
   }
   if(!candidate)break;
   // Absent previous recoil remains explicitly null; the validator handles it.
   const c={attempt,first:candidate.first,predicted:candidate.predicted};r.attempts.push(c);save(r);
   c.firstFrame=await capture('recoil-'+attempt+'-first');
   const next=await p.evaluate(()=>{const q=window.__recoilQA,serial=q.serial;for(let i=0;i<2;i++){q.step();if(q.serial!==serial)return {early:true,rows:q.rows.filter(x=>x.serial>serial)};}return {early:false,state:q.actor()};});
   if(next.early||!next.state.priorityHit){c.reason='second contact before pre-impact sampling or hit superseded';continue;}
   c.preFrame=await capture('recoil-'+attempt+'-pre-second');
   const follow=await p.evaluate(first=>{
    const q=window.__recoilQA;
    while(!over&&time+tickDuration<first.recoilAfter){q.step();if(q.serial>first.serial)return {second:q.rows.find(x=>x.serial===first.serial+1),state:q.actor(),single:q.serial===first.serial+1};}
    return {second:null,state:q.actor(),single:false};
   },c.first);
   if(!follow.second||!follow.single||!follow.state.priorityHit){c.reason='no isolated second legal actual hit before expiry';continue;}
   c.second=follow.second;c.secondFrame=await capture('recoil-'+attempt+'-second');c.gates=validateHitPair(c);save(r);
   if(Object.values(c.gates).every(Boolean)){r.witness=c;break;}
  }
  r.final=await p.evaluate(()=>{const q=window.__recoilQA;return {time,over,ticks:q.ticks,scanned:q.scanned,actualSakuraDamageEvents:q.serial,protectedDamage:q.protectedHits,rows:q.rows.slice(-80)}});
  r.gates={originalOrdinaryRoot:r.initial.version==='190.0'&&r.initial.profile.hero===0&&r.initial.profile.map===0&&r.initial.profile.speed===1&&r.initial.profile.phase9===true&&r.initial.teams.join()==='5,5',zeroProtectedDamage:r.final.protectedDamage===0,actualLegalPair:!!r.witness&&Object.values(r.witness.gates).every(Boolean),noFixtureErrors:r.errors.length===0};
  r.status=Object.values(r.gates).every(Boolean)?'NATIVE_RECOIL_PAIR_PASS_ART_DEVICE_SEPARATE':'HOLD';
 }catch(e){r.errors.push(e.stack||e.message);}
 finally{if(started)await p.evaluate(()=>window.__recoilQA?.finish()).catch(()=>{});save(r);}
 return r;
}
