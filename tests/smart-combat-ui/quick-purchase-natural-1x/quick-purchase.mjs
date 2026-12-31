// Real .11.6 match; only missing natural purchase and specialization observations.
// Natural 1x stock route via visible radar+field, then actual trusted touch combat/purchase; no authority assignments.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sha=b=>createHash('sha256').update(b).digest('hex');
export function nativeProfileGate(q){return q?.nativeFlag==='1'&&same(q.viewport,[832,384])&&Number.isFinite(q.dpr)&&Math.abs(q.dpr-1.44)<=1e-6&&Array.isArray(q.raw)&&q.raw.length===2&&q.raw.every(x=>Number.isInteger(x)&&x>0)&&Array.isArray(q.expectedNative)&&same(q.raw,q.expectedNative)&&q.engineReportedResolution===q.raw.join('×');}
const snapshot=p=>p.evaluate(()=>({quickOffer:$('classicQuickOffer')?.hidden?null:Number($('classicQuickOffer')?.dataset.offer),quickPointer:quickOfferPointer?{...quickOfferPointer}:null,quickEvolution:!$('classicQuickEvolution')?.hidden,shopEvolutionTab,time,lab:CLASSIC_LAB_BUILD,idx,valid,inMatch,over,alive:alive(player),kickoff:kickoffActive(),menuOpen,paused,hero:player.i,team:player.team,player:{x:player.x,y:player.y,hp:player.hp,max:player.max,lv:player.lv,xp:player.xp,gold:player.gold,ult:player.ult,cd:player.cd,resp:player.resp},speed:Number($('speed').value),motionSpeed:devMotionSpeed,routeLength:route.length,routeTarget:target?{x:target.x,y:target.y}:null,coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),atk:extraAtk,hp:extraHp,evolution:player.heroEvolution??null,tactics:tacticsEnabled(),shopOpen:!$('shop').hidden,shopCounterTab,level5Tab:!$('shop').hidden&&!!$('shop').querySelector('[data-action=evolutionTab]:not([hidden])'),goldDOM:$('classicShopGold')?.textContent??null,hud:$('herostat').textContent,petSummoned:pet.summoned,attackHeld,stickPointer,attackPointer,joy:{...joy},rigs:modernRenderer?.info()?.riggedHeroes,api:modernRenderer?.info()?.api}));
const center=async(p,sel)=>{const b=await p.locator(sel).boundingBox();if(!b||b.width<1||b.height<1)throw Error('not visible '+sel);return{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}};
const pt=(a,id)=>({x:a.x,y:a.y,id,radiusX:5,radiusY:5,force:.5});
const touch=c=>({start:points=>c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points}),move:points=>c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points}),end:()=>c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),cancel:()=>c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})});
const img=async(p,o,label)=>{const name=label+'.png',b=await p.screenshot({path:path.join(o,name)});return{name,sha256:sha(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};};
const tap=async(p,sel)=>p.locator(sel).tap({timeout:10000});
export function validatePurchase(row,item){const a=row?.pre,b=row?.post;return !!a&&!!b&&row.kind==='purchase'&&row.trusted===true&&row.id===item.id&&!a.kickoff&&a.gold>=item.price&&b.gold===a.gold-item.price&&b.coins===a.coins&&b.inventory.length===a.inventory.length+1&&same(b.inventory,a.inventory.concat(item.id))&&b.atk===a.atk+item.atk&&b.hp===a.hp+item.hp;}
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
// Distinct stock route: no hidden speed selection, no authority writes.
// Read only ordinary visible targets/loot; click map then the real field to ask stock pathfinding.
async function naturalPlan(p){return p.evaluate(()=>{
 if(!inMatch||over||!alive(player))return {kind:'wait'};
 if(route.length&&target)return {kind:'following',nodes:route.length,target:{x:target.x,y:target.y}};
 const dloot=loot.filter(c=>!c.claimed&&time-c.born>=.55&&D(player,c)<260&&free(c.x,c.y,heroRadius(player))).sort((a,b)=>D(player,a)-D(player,b))[0];
 if(dloot){const dist=D(player,dloot);return dist<=42?{kind:'wait'}:{kind:'route',reason:'mature-coin',goal:{x:dloot.x,y:dloot.y},mapSize:S,dist}}
 const legal=attackTargets().filter(z=>alive(z)&&z.kind==='camp').sort((a,b)=>D(player,a)-D(player,b)),camp=legal[0],chosen=chooseTarget(520);
 // Stock attack selects/locks the actual nearby opponent and runs its own approach route.
 if(chosen&&(chosen.kind==='camp'||D(player,chosen)<=basicAttackRange(player,chosen))){const dist=D(player,chosen);return {kind:'attack',target:{kind:chosen.kind,x:chosen.x,y:chosen.y,dist},canUlt:player.ult<=time&&dist<=heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal').reach&&player.hp/player.max>.4};}
 if(!camp)return {kind:'fallback'};
 const angle=Math.atan2(player.y-camp.y,player.x-camp.x),rad=Math.max(35,basicAttackRange(player,camp)*.62),options=[];
 for(let i=0;i<8;i++){const t=angle+i*Math.PI/4,q={x:camp.x+Math.cos(t)*rad,y:camp.y+Math.sin(t)*rad};if(free(q.x,q.y,heroRadius(player))&&lineClear(q,camp))options.push(q)}
 options.sort((a,b)=>D(player,a)-D(player,b));
 return options.length?{kind:'route',reason:'neutral-camp',goal:options[0],camp:{name:camp.name,x:camp.x,y:camp.y},mapSize:S,dist:D(player,options[0])}:{kind:'fallback'};
});}
export function routeClickPointAllowed(q){return !!q&&[q.x,q.y,q.groundX,q.groundY,q.error].every(Number.isFinite)&&q.canvasHit===true&&q.error<=32&&q.x>=1&&q.y>=1&&q.x<831&&q.y<383}
async function requestStockRoute(p,q){
 const radar=await p.locator('#lcRadar').boundingBox();if(!radar||radar.width<1||radar.height<1)return {ok:false,reason:'radar-unavailable',goal:q.goal};
 const before=await p.evaluate(()=>({x:player.x,y:player.y,time,routeLength:route.length}));
 if(before.routeLength>0)return {ok:false,reason:'route-already-active',goal:q.goal,before};
 const rx=radar.x+radar.width*q.goal.x/q.mapSize,ry=radar.y+radar.height*q.goal.y/q.mapSize;
 // Trusted touch pans the stock radar; stock mouse click orders a path on visible ground.
 await p.touchscreen.tap(rx,ry);
 const handle=await p.waitForFunction(goal=>{
  if(!cameraInputAllowed()||!cameraFree||overview||route.length)return false;
  const c=$('game'),r=c.getBoundingClientRect(),v=project3(goal.x,goal.y);
  if(![v.x,v.y].every(Number.isFinite)||v.x<1||v.y<1||v.x>=CW-1||v.y>=CH-1)return false;
  const x=r.left+v.x*r.width/CW,y=r.top+v.y*r.height/CH,g=screenGround(v.x,v.y),canvasHit=document.elementFromPoint(x,y)===c;
  if(!g||!Number.isFinite(g.x+g.y)||!canvasHit)return false;
  const error=D(g,goal);if(error>32)return false;
  return {x,y,groundX:g.x,groundY:g.y,error,canvasHit};
 },q.goal,{timeout:2500}).catch(()=>null);
 if(!handle)return {ok:false,reason:'no-visible-legal-ground-projection',goal:q.goal,before};
 const point=await handle.jsonValue();await handle.dispose();
 if(!routeClickPointAllowed(point))return {ok:false,reason:'projection-rejected',goal:q.goal,before,point};
 await p.mouse.click(point.x,point.y);
 const after=await p.evaluate(()=>({x:player.x,y:player.y,time,routeLength:route.length,target:target?{x:target.x,y:target.y}:null}));
 const ok=after.routeLength>0&&!!after.target&&Math.hypot(after.target.x-q.goal.x,after.target.y-q.goal.y)<=38;
 return {ok,reason:ok?'stock-route-accepted':'stock-route-not-observed',goal:q.goal,before,after,point,method:'trusted-radar-touch-then-stock-field-mouse-command'};
}
// Passive test observer. Quick HUD stops propagation, so observe its own
// bubbling click after stock handler, while capturing pre-state on document.
async function observe(p){await p.evaluate(()=>{
 if(window.__quickProgressProbe)throw Error('duplicate quick observer');
 const rows=[],events=[],before=new WeakMap(),offer=$('classicQuickOffer'),opportunities=[],goldRows=[];let last=null,lastGold=null;
 const opportunity=()=>{const id=Number(offer.dataset.offer),q=ITEMS[id],decision=quickOfferDecision(),shown=quickOfferShown,kind=offer.dataset.offerKind,preferred=Number(offer.dataset.preferred);return !offer.hidden&&quickProgressAllowed()&&shown?.id===id&&Number.isInteger(id)&&q&&quickOfferCandidate()===id&&decision?.id===id&&decision.preferred===preferred&&shown.preferred===preferred&&decision.fallback===shown.fallback&&kind===(decision.fallback?'available':'recommended')&&player.gold>=q.price&&strategyPurchaseAllowed(inventory,q)?{id,item:{id,...q},epoch:quickOfferEpoch,serial:modernSerial,role:player.spec.role,build:shopBuildMode,gold:player.gold,time,kind,preferred,fallback:decision.fallback,preferredPrice:ITEMS[preferred]?.price??null,visible:true}:null};
 const captureGold=()=>{if(lastGold!==player.gold){lastGold=player.gold;goldRows.push({time,gold:player.gold,coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x))})}};
 const collect=()=>{captureGold();const x=opportunity();if(x&&(!last||x.id!==last.id||x.epoch!==last.epoch)){opportunities.push(x);last=x}else if(!x)last=null};
 const changes=new MutationObserver(collect);changes.observe(offer,{attributes:true,attributeFilter:['hidden','data-offer','data-offer-kind','data-preferred'],childList:true});const goldWatch=new MutationObserver(captureGold),goldHud=$('lcGold');if(goldHud)goldWatch.observe(goldHud,{childList:true,subtree:true,characterData:true});collect();
 const state=()=>({gold:player.gold,coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),atk:extraAtk,hp:extraHp,evolution:player.heroEvolution??null,lv:player.lv,xp:player.xp,time,alive:alive(player),kickoff:kickoffActive(),offer:quickOfferShown?{...quickOfferShown}:null,eligible:opportunity(),pointer:quickOfferPointer?{...quickOfferPointer}:null,shopOpen:!$('shop').hidden,shopEvolutionTab,stickPointer,attackPointer,attackHeld,joy:{...joy}});
 const identify=e=>e.target.closest?.('#classicQuickOffer');
 const cap=e=>{const b=identify(e);if(!b)return;before.set(e,{kind:'purchase',id:Number(offer.dataset.offer),trusted:e.isTrusted,pointerType:e.pointerType??null,pre:state()})};
 const post=e=>{const x=before.get(e);if(x&&!x.recorded){x.recorded=true;rows.push({...x,post:state()})}};
 const pointer=e=>{const b=e.target.closest?.('#classicQuickOffer,#classicQuickEvolution,#stick,#game,#lcRadar,[data-skill=hit],#shop [data-evolution]');if(b&&events.length<3000)events.push({t:performance.now(),type:e.type,target:b.id||b.dataset.skill||b.dataset.evolution,pointerId:e.pointerId,trusted:e.isTrusted,pointerType:e.pointerType})};
 document.addEventListener('click',cap,true);document.addEventListener('click',post,false);offer.addEventListener('click',post);
 for(const t of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(t,pointer,true);
 window.__quickProgressProbe={rows,events,opportunities,goldRows,opportunity,stop(){changes.disconnect();goldWatch.disconnect();document.removeEventListener('click',cap,true);document.removeEventListener('click',post,false);offer.removeEventListener('click',post);for(const t of ['pointerdown','pointerup','pointercancel','click'])document.removeEventListener(t,pointer,true)}};
 });}
const rows=p=>p.evaluate(()=>window.__quickProgressProbe.rows);
export function validateLayout(x){return x?.viewport?.[0]===832&&x.viewport[1]===384&&x.visible>=1&&x.controls.every(c=>c.rect.every(Number.isFinite)&&c.rect[0]>=-.5&&c.rect[1]>=-.5&&c.rect[2]<=832.5&&c.rect[3]<=384.5&&c.centerHit)&&x.overlap.length===0;}
const layout=p=>p.evaluate(()=>{
 const offered=['#classicQuickOffer','#classicQuickEvolution'],other=['#quickShop','#quickMenu','#combatUtility button','#edgeControls button','#stage .skills button','#stick','#petBattleUltimate','#targetMode'];
 const rect=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},shown=e=>!!e&&!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&getComputedStyle(e).display!=='none',controls=[],comparators=new Set(other.flatMap(s=>Array.from(document.querySelectorAll(s))).filter(shown));const overlap=[];
 for(const sel of offered){const e=document.querySelector(sel);if(!shown(e))continue;const a=rect(e),x=(a[0]+a[2])/2,y=(a[1]+a[3])/2,target=document.elementFromPoint(x,y);controls.push({id:e.id,rect:a,centerHit:e===target||e.contains(target),text:e.textContent,offer:e.dataset.offer??null,icon:!!e.querySelector('svg')});for(const b of comparators){if(b===e||e.contains(b)||b.contains(e))continue;const z=rect(b),w=Math.min(a[2],z[2])-Math.max(a[0],z[0]),h=Math.min(a[3],z[3])-Math.max(a[1],z[1]);if(w>1&&h>1)overlap.push({control:e.id,other:b.id||b.dataset.skill||b.textContent?.slice(0,25),width:w,height:h})}}
 return{viewport:[innerWidth,innerHeight],visible:controls.length,controls,overlap};
 });
// Event-driven wait: a DOM MutationObserver sees the exact actual legal HUD offer.
// A real held finger is released immediately when that offer is visible, rather
// than waiting for the fixed natural-play walkthrough sample after each gesture.
const waitOffer=(p,millis)=>p.evaluate(ms=>new Promise(resolve=>{
 const probe=window.__quickProgressProbe,el=$('classicQuickOffer');let timer=null,watch=null,done=false;
 const end=x=>{if(done)return;done=true;clearTimeout(timer);watch?.disconnect();resolve(x)};
 const check=()=>{const q=probe.opportunity();if(q)end(q)};
 watch=new MutationObserver(check);watch.observe(el,{attributes:true,attributeFilter:['hidden','data-offer','data-offer-kind','data-preferred'],childList:true});
 timer=setTimeout(()=>end(null),ms);check();
}),Math.max(1,millis));
export function exactOpportunityPurchase(row,op){
 return validatePurchase(row,op?.item)&&row.pointerType==='touch'&&row.pre.shopOpen===false&&row.post.shopOpen===false&&row.pre.eligible?.id===op.id&&row.pre.eligible?.epoch===op.epoch&&row.pre.eligible?.serial===op.serial&&row.pre.eligible?.role===op.role&&row.pre.eligible?.build===op.build&&row.pre.eligible?.kind===op.kind&&row.pre.eligible?.preferred===op.preferred&&row.pre.eligible?.fallback===op.fallback&&row.pre.pointer?.released===true&&row.pre.pointer?.id===op.id&&row.pre.pointer?.serial===op.serial;
}
export async function probeQuickPurchase(p,output,{candidate,expectedCandidate,wallMs=180000,maxMatchSeconds=420,onProgress=()=>{}}={}){
 if(!candidate||candidate!==expectedCandidate||!/^[a-f0-9]{64}$/.test(candidate))throw Error('exact candidate pin required');
 const r={status:'HOLD',scope:'Natural 1x stock route via visible radar/field and actual touch combat to first legal HUD offer; no new full match or specialization test',candidate,captures:[],samples:[],routeOrders:[],checks:{},errors:[]};let c,t,observer=false;
 try{
  const first=await snapshot(p);r.start=first;
  if(first.lab!=='046.11.6'||first.idx!==0||!first.valid||!first.inMatch||first.over||!first.alive||first.kickoff||first.rigs!==10||first.api!=='WebGL'||first.player.lv!==1||first.player.xp!==0||first.player.gold!==0||first.inventory.length!==0||first.quickOffer!==null)throw Error('fresh real match required');
  // Verify no purchase happened in lobby/initial account: read stock state only.
  await observe(p);observer=true;c=await p.context().newCDPSession(p);t=touch(c);
  const settings=await snapshot(p);r.checks.stockSpeed1=settings.speed===1&&settings.motionSpeed===1&&!settings.menuOpen&&!settings.paused;
  if(!r.checks.stockSpeed1)throw Error('fresh natural stock 1x required; no hidden speed selection');
  const petButton=p.locator('[data-skill=pet]');if(await petButton.isVisible()&&await petButton.isEnabled()&&!settings.petSummoned)await petButton.tap();
  const deadline=Date.now()+wallMs;let op=null,recalledAt=-999,lastFollowing=null;const failedRouteKeys=new Set();
  while(Date.now()<deadline){
   op=await waitOffer(p,1);if(op)break;
   const s=await snapshot(p);if(s.over||s.time>=maxMatchSeconds){r.limit=s.over?'MATCH_TERMINAL':'MATCH_TIME_BUDGET';break;}
   let q=await naturalPlan(p);
   if(q.kind==='following'){if(!lastFollowing||Math.hypot(s.player.x-lastFollowing.x,s.player.y-lastFollowing.y)>22)lastFollowing={x:s.player.x,y:s.player.y,time:s.time};else if(s.time-lastFollowing.time>5){q=await plan(p);lastFollowing=null}}else lastFollowing=null;
   if(q.kind==='route'){const key=q.reason+':'+Math.round(q.goal.x/30)+':'+Math.round(q.goal.y/30);if(failedRouteKeys.has(key))q=await plan(p);else{const order=await requestStockRoute(p,q);r.routeOrders.push(order);if(!order.ok)failedRouteKeys.add(key);op=await waitOffer(p,1000);if(op)break;if(r.samples.length<150)r.samples.push({state:await snapshot(p),action:q,routeOrder:order});await onProgress(r);continue;}}
   if(q.kind==='fallback')q=await plan(p);
   if(q.kind==='recall'&&s.time-recalledAt>12){if(await p.locator('#home').isVisible())await tap(p,'#home');recalledAt=s.time;op=await waitOffer(p,3500);}
   else if(q.kind==='attack'){
    const h=await center(p,'[data-skill=hit]');try{await t.start([pt(h,101)]);op=await waitOffer(p,3000);}finally{await t.end();}
    if(!op&&q.canUlt&&await p.locator('[data-skill=ult]').isEnabled())await tap(p,'[data-skill=ult]');
   }else if(q.kind==='walk'){
    const st=await center(p,'#stick'),dest={x:st.x+q.x*st.w*.29,y:st.y+q.y*st.h*.29};try{await t.start([pt(st,102)]);await t.move([pt(dest,102)]);op=await waitOffer(p,1100);}finally{await t.end();}
   }else op=await waitOffer(p,q.kind==='following'?1800:900);
   if(op)break;
   if(r.samples.length<150)r.samples.push({state:await snapshot(p),action:q});if(r.samples.length%5===0)await onProgress(r);
  }
  // A final legal observation is checked precisely at the wall cutoff. The prior
  // test had the offer only in its final sample and incorrectly never tried it.
  op??=await waitOffer(p,1);
  r.opportunity=op;
  if(!op){r.limit??='NO_GENUINE_OFFER_WITHIN_BUDGET';r.final=await snapshot(p);}
  else {
   r.limit='OBSERVED_LEGAL_HUD_OFFER';
   const live=await waitOffer(p,1);r.liveBeforeTap=live;
   if(op.fallback===true)r.checks.affordableRoleFallback=op.kind==='available'&&op.id!==op.preferred&&op.preferredPrice>op.gold&&op.item.price<=op.gold;
   if(live?.id!==op.id||live?.epoch!==op.epoch||live?.serial!==op.serial)throw Error('first observed legal offer changed before trusted purchase; no forced retry');
   const lay=await layout(p);r.layout=lay;r.checks.offerLayout=validateLayout(lay)&&lay.controls.some(z=>z.id==='classicQuickOffer'&&z.icon&&String(z.text).includes('◈')&&Number(z.offer)===op.id);
   // Do not take a blocking pre-purchase screenshot: screenshot latency can
   // invalidate a naturally changing recommendation. DOM/receipt capture is exact.
   const still=await waitOffer(p,1);
   if(still?.id!==op.id||still?.epoch!==op.epoch||still?.serial!==op.serial)throw Error('recommendation changed before click; no stale forced transaction');
   // A single actual trusted touchscreen tap through the normal browser path.
   await tap(p,'#classicQuickOffer');
   const all=await rows(p),transactions=all.filter(x=>x.kind==='purchase'&&x.post.inventory.length>x.pre.inventory.length);
   r.purchase={row:transactions[0]??null,clickRows:all.length,successfulRows:transactions.length};
   r.checks.purchaseSingle=all.length===1&&transactions.length===1&&exactOpportunityPurchase(transactions[0],op);
   r.checks.exactPurchaseDebit=transactions[0]?.pre.gold-transactions[0]?.post.gold===op.item.price;
   r.checks.bonusExact=transactions[0]?.post.atk===transactions[0]?.pre.atk+op.item.atk&&transactions[0]?.post.hp===transactions[0]?.pre.hp+op.item.hp;
   r.final=await snapshot(p);r.captures.push(await img(p,output,'quick-offer-purchase-real'));
  }
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{
  if(t)try{await t.cancel()}catch{}
  if(observer){const evidence=await p.evaluate(()=>{const q=window.__quickProgressProbe;q.stop();const out={rows:q.rows,events:q.events,opportunities:q.opportunities,goldRows:q.goldRows};delete window.__quickProgressProbe;return out});r.events=evidence.events;r.transactionRows=evidence.rows;r.opportunities=evidence.opportunities;r.goldRows=evidence.goldRows;}
  await c?.detach();
 }
 r.concurrentTouch='NOT_RETESTED_PRIOR_GESTURE_EVIDENCE_ONLY';
 r.checks.noLobbySpend=r.start?.player?.gold===0&&r.start?.inventory?.length===0&&(r.transactionRows||[]).every(row=>row.pre.time>0&&!row.pre.kickoff&&row.pre.eligible?.visible===true);
 r.checks.trustedNaturalCombat=(r.events||[]).some(x=>x.trusted&&x.pointerType==='touch'&&x.target==='hit'&&x.type==='pointerdown');
 const origin=r.start?.player,observed=[...(r.samples||[]).map(x=>x.state?.player),r.final?.player].filter(Boolean);
 r.checks.trustedStockRoute=(r.routeOrders||[]).some(x=>x.ok)&&(r.events||[]).some(x=>x.trusted&&x.target==='lcRadar'&&x.pointerType==='touch'&&x.type==='pointerdown')&&(r.events||[]).some(x=>x.trusted&&x.target==='game'&&x.pointerType==='mouse'&&x.type==='pointerdown')&&!!origin&&observed.some(x=>Math.hypot(x.x-origin.x,x.y-origin.y)>40);
 r.checks.naturalEarnedGold=!!r.opportunity&&(r.goldRows||[]).some(x=>x.gold>=r.opportunity.item.price&&x.time>0&&x.coins===r.start.coins&&x.inventory.length===0);
 const mandatory=['stockSpeed1','trustedStockRoute','naturalEarnedGold','offerLayout','affordableRoleFallback','purchaseSingle','exactPurchaseDebit','bonusExact','noLobbySpend','trustedNaturalCombat'];r.gates={passed:mandatory.filter(k=>r.checks[k]===true),failed:mandatory.filter(k=>r.checks[k]===false),unobserved:mandatory.filter(k=>r.checks[k]===undefined)};
 r.functional=!r.errors.length&&r.gates.passed.length===mandatory.length;
 r.status=r.functional?'QUICK_PURCHASE_NATIVE_FUNCTIONAL_PASS_HOLD_DEVICE_ART':'HOLD';fs.writeFileSync(path.join(output,'quick-purchase-receipt.json'),JSON.stringify(r,null,2));return r;
}
