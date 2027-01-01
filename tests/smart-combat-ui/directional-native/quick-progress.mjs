// Real .11.6 match; only missing natural purchase and specialization observations.
// Existing UI speed select, actual trusted touch gestures, no simulation/authority assignments.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sha=b=>createHash('sha256').update(b).digest('hex');
export function nativeProfileGate(q){return q?.nativeFlag==='1'&&same(q.viewport,[832,384])&&Number.isFinite(q.dpr)&&Math.abs(q.dpr-1.44)<=1e-6&&Array.isArray(q.raw)&&q.raw.length===2&&q.raw.every(x=>Number.isInteger(x)&&x>0)&&Array.isArray(q.expectedNative)&&same(q.raw,q.expectedNative)&&q.engineReportedResolution===q.raw.join('×');}
const snapshot=p=>p.evaluate(()=>({quickOffer:$('classicQuickOffer')?.hidden?null:Number($('classicQuickOffer')?.dataset.offer),quickPointer:quickOfferPointer?{...quickOfferPointer}:null,quickEvolution:!$('classicQuickEvolution')?.hidden,shopEvolutionTab,time,lab:CLASSIC_LAB_BUILD,idx,valid,inMatch,over,alive:alive(player),kickoff:kickoffActive(),menuOpen,paused,hero:player.i,team:player.team,player:{x:player.x,y:player.y,hp:player.hp,max:player.max,lv:player.lv,xp:player.xp,gold:player.gold,ult:player.ult,cd:player.cd,resp:player.resp},speed:Number($('speed').value),coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),atk:extraAtk,hp:extraHp,evolution:player.heroEvolution??null,tactics:tacticsEnabled(),shopOpen:!$('shop').hidden,shopCounterTab,level5Tab:!$('shop').hidden&&!!$('shop').querySelector('[data-action=evolutionTab]:not([hidden])'),goldDOM:$('classicShopGold')?.textContent??null,hud:$('herostat').textContent,petSummoned:pet.summoned,attackHeld,stickPointer,attackPointer,joy:{...joy},rigs:modernRenderer?.info()?.riggedHeroes,api:modernRenderer?.info()?.api}));
const center=async(p,sel)=>{const b=await p.locator(sel).boundingBox();if(!b||b.width<1||b.height<1)throw Error('not visible '+sel);return{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}};
const pt=(a,id)=>({x:a.x,y:a.y,id,radiusX:5,radiusY:5,force:.5});
const touch=c=>({start:points=>c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points}),move:points=>c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points}),end:()=>c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),cancel:()=>c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})});
const img=async(p,o,label)=>{const name=label+'.png',b=await p.screenshot({path:path.join(o,name)});return{name,sha256:sha(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};};
const tap=async(p,sel)=>p.locator(sel).tap({timeout:10000});
export function validatePurchase(row,item){const a=row?.pre,b=row?.post;return !!a&&!!b&&row.kind==='purchase'&&row.trusted===true&&row.id===item.id&&!a.kickoff&&a.gold>=item.price&&b.gold===a.gold-item.price&&b.coins===a.coins&&b.inventory.length===a.inventory.length+1&&same(b.inventory,a.inventory.concat(item.id))&&b.atk===a.atk+item.atk&&b.hp===a.hp+item.hp;}
export function validateEvolution(row){const a=row?.pre,b=row?.post;return !!a&&!!b&&row.kind==='evolution'&&row.trusted===true&&a.lv>=5&&a.alive&&!a.kickoff&&!a.evolution&&b.evolution===row.id&&b.gold===a.gold&&b.coins===a.coins&&same(b.inventory,a.inventory)&&a.atk===b.atk&&a.hp===b.hp;}
async function plan(p){return p.evaluate(()=>{
 if(!inMatch||over||!alive(player))return {kind:'wait'};
 const es=attackTargets().filter(z=>alive(z)&&z.kind!=='base'),chosen=chooseTarget(520),q=es.sort((a,b)=>D(player,a)-D(player,b))[0],low=player.hp/player.max<.25;
 // A normal held attack lets existing combatStep/attackApproach choose the route; no direct attack or navigation mutation.
 if(low&&recallEnabled()&&D(player,bases[player.team])>200)return {kind:'recall'};
 if(chosen){const dist=D(player,chosen),canUlt=player.ult<=time&&dist<=heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal').reach&&player.hp/player.max>.4;return {kind:'attack',target:{kind:chosen.kind,x:chosen.x,y:chosen.y,dist},canUlt};}
 if(!q)return {kind:'wait'};
 // If no legal auto-target nearby, steer actual joystick toward the nearest visible target, testing only local free terrain.
 const dx=q.x-player.x,dy=q.y-player.y;let best=null;
 for(let i=0;i<16;i++){const x=Math.cos(i*Math.PI/8),y=Math.sin(i*Math.PI/8),v=moveVector(x,y),l=Math.hypot(v.x,v.y)||1,vx=v.x/l,vy=v.y/l;
  if(![16,32].every(d=>free(player.x+vx*d,player.y+vy*d,heroRadius(player))&&(!river?.bridgeState||river.bridgeState.canStep(player,{x:player.x+vx*d,y:player.y+vy*d}))))continue;
  const score=(vx*dx+vy*dy)/Math.max(1,Math.hypot(dx,dy));if(!best||score>best.score)best={x,y,score};}
 return best?{kind:'walk',...best,target:{kind:q.kind,x:q.x,y:q.y,dist:Math.hypot(dx,dy)}}:{kind:'wait'};
 });}
// Passive test observer. Quick HUD stops propagation, so observe its own
// bubbling click after stock handler, while capturing pre-state on document.
async function observe(p){await p.evaluate(()=>{
 if(window.__quickProgressProbe)throw Error('duplicate quick observer');
 const rows=[],events=[],before=new WeakMap(),offer=$('classicQuickOffer'),upgrade=$('classicQuickEvolution');
 const state=()=>({gold:player.gold,coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),atk:extraAtk,hp:extraHp,evolution:player.heroEvolution??null,lv:player.lv,xp:player.xp,time,alive:alive(player),kickoff:kickoffActive(),offer:quickOfferShown?{...quickOfferShown}:null,shopOpen:!$('shop').hidden,shopEvolutionTab,stickPointer,attackPointer,attackHeld,joy:{...joy}});
 const identify=e=>e.target.closest?.('#classicQuickOffer,#classicQuickEvolution,#shop [data-evolution]');
 const cap=e=>{const b=identify(e);if(!b)return;before.set(e,{kind:b===offer?'purchase':b===upgrade?'openEvolution':'evolution',id:b===offer?Number(offer.dataset.offer):b.dataset.evolution??null,trusted:e.isTrusted,pointerType:e.pointerType??null,pre:state()})};
 const post=e=>{const x=before.get(e);if(x&&!x.recorded){x.recorded=true;rows.push({...x,post:state()})}};
 const pointer=e=>{const b=e.target.closest?.('#classicQuickOffer,#classicQuickEvolution,#stick,[data-skill=hit],#shop [data-evolution]');if(b&&events.length<3000)events.push({t:performance.now(),type:e.type,target:b.id||b.dataset.skill||b.dataset.evolution,pointerId:e.pointerId,trusted:e.isTrusted,pointerType:e.pointerType})};
 document.addEventListener('click',cap,true);document.addEventListener('click',post,false);offer.addEventListener('click',post);upgrade.addEventListener('click',post);
 for(const t of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(t,pointer,true);
 window.__quickProgressProbe={rows,events,stop(){document.removeEventListener('click',cap,true);document.removeEventListener('click',post,false);offer.removeEventListener('click',post);upgrade.removeEventListener('click',post);for(const t of ['pointerdown','pointerup','pointercancel','click'])document.removeEventListener(t,pointer,true)}};
 });}
const rows=p=>p.evaluate(()=>window.__quickProgressProbe.rows);
export function validateLayout(x){return x?.viewport?.[0]===832&&x.viewport[1]===384&&x.visible>=1&&x.controls.every(c=>c.rect.every(Number.isFinite)&&c.rect[0]>=-.5&&c.rect[1]>=-.5&&c.rect[2]<=832.5&&c.rect[3]<=384.5&&c.centerHit)&&x.overlap.length===0;}
const layout=p=>p.evaluate(()=>{
 const offered=['#classicQuickOffer','#classicQuickEvolution'],other=['#quickShop','#quickMenu','#combatUtility button','#edgeControls button','#stage .skills button','#stick','#petBattleUltimate','#targetMode'];
 const rect=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},shown=e=>!!e&&!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).display!=='none',controls=[],comparators=new Set(other.flatMap(s=>Array.from(document.querySelectorAll(s))).filter(shown));const overlap=[];
 for(const sel of offered){const e=document.querySelector(sel);if(!shown(e))continue;const a=rect(e),x=(a[0]+a[2])/2,y=(a[1]+a[3])/2,target=document.elementFromPoint(x,y);controls.push({id:e.id,rect:a,centerHit:e===target||e.contains(target),text:e.textContent,offer:e.dataset.offer??null,icon:!!e.querySelector('svg')});for(const b of comparators){if(b===e||e.contains(b)||b.contains(e))continue;const z=rect(b),w=Math.min(a[2],z[2])-Math.max(a[0],z[0]),h=Math.min(a[3],z[3])-Math.max(a[1],z[1]);if(w>1&&h>1)overlap.push({control:e.id,other:b.id||b.dataset.skill||b.textContent?.slice(0,25),width:w,height:h})}}
 return{viewport:[innerWidth,innerHeight],visible:controls.length,controls,overlap};
 });
export function validateStartup(t){
 if(t?.prepareOutcome!=='ready'||!Number.isFinite(t.prepareMs)||t.prepareMs<=0||t.indexStages?.length!==9||t.engineStages?.length!==17)return false;
 const valid=a=>a.every(z=>typeof z.name==='string'&&Number.isFinite(z.ms)&&z.ms>=0)&&new Set(a.map(z=>z.name)).size===a.length;
 if(!valid(t.indexStages)||!valid(t.engineStages))return false;
 const total=a=>a.reduce((s,r)=>s+r.ms,0),parent=t.indexStages.find(r=>r.name==='renderer-prepare')?.ms;
 return Number.isFinite(parent)&&Math.abs(total(t.indexStages)-t.prepareMs)<5&&total(t.engineStages)<=parent+5;
}
export async function probeQuickProgress(p,output,{candidate,wallMs=180000,maxMatchSeconds=420,onProgress=()=>{}}={}){
 if(candidate!=='385f97efe5b8f7e6dee918957c28bb620ec3d78638fa353854a8a0e23923dddf')throw Error('exact combined startup candidate required');
 const r={status:'HOLD',scope:'New HUD offer, real touch/cancel, free lvl5 entry; natural match, no old five card or prior basic gesture rerun',candidate,captures:[],samples:[],checks:{},errors:[],layout:[]};let c,t,observer=false;
 const capture=async label=>r.captures.push(await img(p,output,label));
 try{
  const first=await snapshot(p);r.start=first;if(first.lab!=='046.11.6'||first.idx!==0||!first.valid||!first.inMatch||first.over||!first.alive||first.kickoff||first.rigs!==10||first.api!=='WebGL'||first.player.lv!==1||first.player.xp!==0||first.player.gold!==0||first.inventory.length!==0||first.quickOffer!==null||first.quickEvolution)throw Error('fresh actual match required');
  await observe(p);observer=true;c=await p.context().newCDPSession(p);t=touch(c);
  await tap(p,'#quickMenu');await p.locator('#speed').waitFor({state:'visible',timeout:10000});await p.locator('#speed').selectOption('4');await tap(p,'#resumeMenu');
  const settings=await snapshot(p);r.checks.stockSpeed4=settings.speed===4&&!settings.menuOpen&&!settings.paused;
  const petButton=p.locator('[data-skill=pet]');if(await petButton.isVisible()&&await petButton.isEnabled()&&!settings.petSummoned)await petButton.tap();
  const deadline=Date.now()+wallMs;let purchaseDone=false,evolutionDone=false,recalledAt=-999;
  while(Date.now()<deadline){
   let s=await snapshot(p);if(s.over||s.time>=maxMatchSeconds){r.limit=s.over?'MATCH_TERMINAL':'MATCH_TIME_BUDGET';break;}
   if(!s.alive){await p.waitForTimeout(1000);continue;}
   if(!purchaseDone&&Number.isInteger(s.quickOffer)){
    const lay=await layout(p);r.layout.push({stage:'offer',...lay});r.checks.offerLayout=validateLayout(lay)&&lay.controls.some(z=>z.id==='classicQuickOffer'&&z.icon&&String(z.text).includes('◈'));await capture('quick-affordable-offer');
    // Real existing stick owner remains held while second finger presses offer.
    const st=await center(p,'#stick'),dest={x:st.x+st.w*.18,y:st.y-st.h*.18},of=await center(p,'#classicQuickOffer');
    const prior=await snapshot(p);await t.start([pt(st,151)]);await t.move([pt(dest,151)]);await t.start([pt(dest,151),pt(of,152)]);
    const held=await snapshot(p);r.concurrent={before:prior,held};r.checks.independentPointers=held.stickPointer!==null&&Math.hypot(held.joy.x,held.joy.y)>.1&&held.quickPointer!==null&&held.quickPointer.pointerId!==held.stickPointer&&held.quickPointer.released===false;
    await capture('quick-offer-while-stick-held');await t.cancel();const cancelled=await snapshot(p);r.concurrent.cancelled=cancelled;
    r.checks.cancelNoPurchase=same(prior.inventory,cancelled.inventory)&&prior.coins===cancelled.coins&&cancelled.quickPointer===null&&cancelled.stickPointer===null;
    // Real independent finger release while existing attack remains held.
    // Chromium may suppress secondary-touch click. Do not synthesize it.
    const id=(await snapshot(p)).quickOffer;if(!Number.isInteger(id))continue;const item=await p.evaluate(id=>({id,...ITEMS[id]}),id);
    const atk=await center(p,'[data-skill=hit]'),offer=await center(p,'#classicQuickOffer'),beforeConcurrent=await snapshot(p);
    await t.start([pt(atk,153)]);await t.start([pt(atk,153),pt(offer,154)]);const both=await snapshot(p);
    await t.move([pt(atk,153)]);const partial=await snapshot(p);await t.end();
    let receipt=(await rows(p)).filter(x=>x.kind==='purchase'&&x.id===id&&x.post.inventory.length>x.pre.inventory.length).at(-1);
    r.concurrentPurchase={before:beforeConcurrent,both,partial,row:receipt??null};
    r.checks.concurrentPurchase=validatePurchase(receipt,item)&&receipt.pointerType==='touch'&&receipt.pre.attackHeld===true&&receipt.pre.attackPointer!==null&&partial.attackHeld===true;
    // If Chromium did not yield the second-finger click, keep that gate HOLD,
    // but prove the ordinary trusted HUD purchase separately when still legal.
    let boughtItem=item;
    if(!receipt){
     const current=(await snapshot(p)).quickOffer;if(!Number.isInteger(current))break;
     boughtItem=await p.evaluate(id=>({id,...ITEMS[id]}),current);
     await tap(p,'#classicQuickOffer');receipt=(await rows(p)).filter(x=>x.kind==='purchase'&&x.id===current).at(-1);
    }
    r.purchase={item:boughtItem,row:receipt};
    r.checks.purchaseGold=validatePurchase(receipt,boughtItem)&&receipt.pointerType==='touch'&&receipt.pre.offer?.id===boughtItem.id&&receipt.pre.shopOpen===false&&receipt.post.shopOpen===false;
    r.checks.exactPurchaseDebit=!!receipt&&receipt.pre.gold-receipt.post.gold===boughtItem.price;
    await capture('quick-purchase-without-shop');purchaseDone=!!r.checks.purchaseGold;if(!purchaseDone)break;
   }
   s=await snapshot(p);
   if(!evolutionDone&&s.player.lv>=5&&s.tactics&&s.alive&&!s.evolution&&s.quickEvolution){
    const lay=await layout(p);r.layout.push({stage:'evolution',...lay});r.checks.evolutionLayout=validateLayout(lay)&&lay.controls.some(x=>x.id==='classicQuickEvolution');await capture('quick-level5-ready');
    await tap(p,'#classicQuickEvolution');const opened=await snapshot(p),openReceipt=(await rows(p)).filter(x=>x.kind==='openEvolution').at(-1);
    r.openEvolution={opened,row:openReceipt};r.checks.evolutionDirect=openReceipt?.trusted===true&&openReceipt.pointerType==='touch'&&openReceipt.pre.lv>=5&&openReceipt.pre.shopOpen===false&&openReceipt.post.shopOpen===true&&openReceipt.post.shopEvolutionTab===true&&opened.shopOpen&&opened.shopEvolutionTab;
    await capture('quick-level5-direct-selection');if(!r.checks.evolutionDirect)break;
    await tap(p,'#shop [data-evolution="signature"]');const row=(await rows(p)).filter(x=>x.kind==='evolution').at(-1);r.evolution={row};r.checks.evolutionChoiceFree=validateEvolution(row)&&row.pointerType==='touch';
    await capture('quick-level5-chosen');await tap(p,'#shop [data-action=closeShop]');evolutionDone=!!r.checks.evolutionChoiceFree;if(!evolutionDone)break;
   }
   if(purchaseDone&&evolutionDone)break;
   const q=await plan(p);
   if(q.kind==='recall'&&s.time-recalledAt>12){if(await p.locator('#home').isVisible())await tap(p,'#home');recalledAt=s.time;await p.waitForTimeout(3500);}
   else if(q.kind==='attack'){const h=await center(p,'[data-skill=hit]');try{await t.start([pt(h,101)]);await p.waitForTimeout(1800);}finally{await t.end();}if(q.canUlt&&await p.locator('[data-skill=ult]').isEnabled())await tap(p,'[data-skill=ult]');}
   else if(q.kind==='walk'){const st=await center(p,'#stick'),dest={x:st.x+q.x*st.w*.29,y:st.y+q.y*st.h*.29};try{await t.start([pt(st,102)]);await t.move([pt(dest,102)]);await p.waitForTimeout(1100);}finally{await t.end();}}
   else await p.waitForTimeout(900);
   if(r.samples.length<180)r.samples.push({state:await snapshot(p),action:q});if(r.samples.length%5===0)await onProgress(r);
  }
  r.final=await snapshot(p);r.limit??=purchaseDone&&evolutionDone?'OBSERVED_BOTH':'WALL_BUDGET';
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{
  if(t)try{await t.cancel()}catch{}
  if(observer){const evidence=await p.evaluate(()=>{const q=window.__quickProgressProbe;q.stop();const out={rows:q.rows,events:q.events};delete window.__quickProgressProbe;return out});r.events=evidence.events;r.transactionRows=evidence.rows;}
  await c?.detach();
 }
 const mandatory=['stockSpeed4','offerLayout','independentPointers','cancelNoPurchase','concurrentPurchase','purchaseGold','exactPurchaseDebit','evolutionLayout','evolutionDirect','evolutionChoiceFree'];
 r.checks.trustedNaturalCombat=(r.events||[]).some(x=>x.trusted&&x.pointerType==='touch'&&x.target==='hit'&&x.type==='pointerdown');
 r.gates={passed:mandatory.filter(k=>r.checks[k]===true),failed:mandatory.filter(k=>r.checks[k]===false),unobserved:mandatory.filter(k=>r.checks[k]===undefined)};
 r.functional=!r.errors.length&&r.checks.trustedNaturalCombat&&r.gates.passed.length===mandatory.length;
 r.status=r.functional?'QUICK_PROGRESS_NATIVE_FUNCTIONAL_PASS_HOLD_DEVICE_ART':'HOLD';fs.writeFileSync(path.join(output,'quick-progress-receipt.json'),JSON.stringify(r,null,2));return r;
}
