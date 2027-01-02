// One existing 190.0 WebGL match, ordinary root. Real CDP touch, actual stock
// bot-assisted player/tick progression; no injected gold, target, counter
// flags, purchase state, player location, hit/cooldown, or render override.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const sizes=[[667,320]];
const state=p=>p.evaluate(()=>({
 time,renderClock,gold:player.gold,inventory:inventory.map(x=>ITEMS.indexOf(x)),profileCoins:profile.coins,alive:alive(player),hp:player.hp,angle:player.angle,ult:player.ult,
 hero:player.team*5+player.i,name:player.spec.name,xy:[player.x,player.y],baseXY:[bases[side].x,bases[side].y],score:[...score],bases:bases.map(b=>b.hp),
 offer:quickOfferDecision(),offered:$('classicQuickOffer').hidden?null:Number($('classicQuickOffer').dataset.offer),upgrade:$('classicQuickEvolution').hidden===false,
 wardUntil:player.strategyWardUntil??null,wardHits:player.strategyWardHits??0,pierceUntil:player.strategyPierceUntil??null,shieldSeen:player.strategyShieldSeen??0,
 stick:stickPointer,joy:{...joy},gesture:ultimateAimGesture?{owner:ultimateAimGesture.owner===player,directional:ultimateAimGesture.directional,dragged:ultimateAimGesture.dragged,cancelled:ultimateAimGesture.cancelled}:null,
 rigs:modernRenderer?.info().riggedHeroes,api:modernRenderer?.info().api,phase9,paused,over
}));
async function draw(p,resize=false){return p.evaluate(resize=>{
 if(resize)resizeGame();freezeUntil=Number.MAX_SAFE_INTEGER;
 const old=accumulator;accumulator=tickDuration;
 try{syncQuickProgress();drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('actual frame clock mismatch');}
 finally{accumulator=old;}
 return {time,renderClock,rigs:modernRenderer?.info().riggedHeroes,viewport:[innerWidth,innerHeight],cw:CW,ch:CH};
},resize);}
async function capture(p,output,name){
 const fname=name+'.png',b=await p.screenshot({path:join(output,fname),animations:'allow',timeout:45000});
 return {name:fname,sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};
}
async function actualOfferLayout(p,id){
 return p.evaluate(id=>{
  const item=ITEMS[id],en=document.documentElement.lang==='en',decision=quickOfferDecision(),offer=$('classicQuickOffer'),stage=$('stage'),q=n=>{if(!n)return null;const r=n.getBoundingClientRect(),s=getComputedStyle(n);return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,visible:s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0,pointer:s.pointerEvents}};
  const ob=q(offer),sb=q(stage),controls={};for(const k of ['lcLordObjective','lcHero','lcCartography','lcScores','petBattleHud','petBattleUltimate','quickShop','quickMenu','matchClose','cameraControls','combatUtility','stick','classicQuickEvolution'])controls[k]=q($(k));
  for(const n of stage.querySelectorAll('.skills [data-command]'))controls[n.dataset.command]=q(n);
  const overlaps=(a,b)=>a&&b&&a.visible&&b.visible&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5;
  const colliding=Object.entries(controls).filter(([,b])=>overlaps(ob,b)).map(([k])=>k),overflow=[];
  for(const n of offer.querySelectorAll('b,.lc-quick-offer-copy span')){
   const range=document.createRange();range.selectNodeContents(n);
   if(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)overflow.push(n.textContent);
   for(const z of range.getClientRects())if(z.width&&z.height&&(z.left<ob.left-1||z.right>ob.right+1||z.top<ob.top-1||z.bottom>ob.bottom+1))overflow.push(n.textContent);
  }
  const hit=document.elementFromPoint((ob.left+ob.right)/2,(ob.top+ob.bottom)/2),wallet=$('lcGold'),name=shopItemName(item,en),stats=shopItemStats(item,en),passive=shopItemPassive(item,en),compact=shopItemPassive(item,en,true),visible=offer.innerText,aria=offer.getAttribute('aria-label');
  const screen=q=>{const z=readabilityGroundPoint(q);return{x:sb.left+z.x*sb.width/CW,y:sb.top+z.y*sb.height/CH}};
  const p0=screen({x:player.x,y:player.y}),rad=heroRadius(player),p1=screen({x:player.x+rad,y:player.y}),p2=screen({x:player.x,y:player.y+rad});
  const pr=Math.max(12,Math.hypot(p1.x-p0.x,p1.y-p0.y),Math.hypot(p2.x-p0.x,p2.y-p0.y));
  const heroBox={left:p0.x-pr,right:p0.x+pr,top:p0.y-pr,bottom:p0.y+pr,visible:Number.isFinite(pr)&&Number.isFinite(p0.x)&&Number.isFinite(p0.y)};
  const outside=[{x:ob.left-5,y:(ob.top+ob.bottom)/2},{x:ob.right+5,y:(ob.top+ob.bottom)/2},{x:(ob.left+ob.right)/2,y:ob.top-5},{x:(ob.left+ob.right)/2,y:ob.bottom+5}].map(q=>{const e=document.elementFromPoint(q.x,q.y);return{...q,id:e?.id??null,offer:offer.contains(e),field:['game','artScene','glScene','stage'].includes(e?.id)}});
  const priorArea=id===3?108*92.84375:108*104.03125,area=ob.width*ob.height,areaRatio=area/priorArea;
  const localPlayfield=heroBox.visible&&!overlaps(ob,heroBox)&&outside.every(z=>!z.offer)&&outside.filter(z=>z.field).length>=2&&areaRatio<=1.25;
  const gate=decision?.id===id&&Number(offer.dataset.offer)===id&&!offer.hidden&&player.gold>=item.price&&ob.visible&&ob.height>=43.5&&ob.pointer!=='none'&&ob.left>=sb.left-.5&&ob.right<=sb.right+.5&&ob.top>=sb.top-.5&&ob.bottom<=sb.bottom+.5&&!colliding.length&&!overflow.length&&offer.contains(hit)&&!!offer.querySelector('svg[data-item-art]')&&visible.includes(name)&&visible.includes(String(item.price))&&visible.includes(stats)&&visible.includes(compact)&&aria?.includes(passive)&&offer.title.includes(passive)&&!!wallet&&q(wallet).visible&&localPlayfield;
  return {gate,localPlayfield,heroBox,outside,area,priorArea,areaRatio,id,name,stats,passive,compact,price:item.price,gold:player.gold,displayGold:wallet?.innerText,visible,aria,title:offer.title,icon:offer.querySelector('svg')?.dataset.itemArt,offer:ob,stage:sb,controls,colliding,overflow,hit:offer.contains(hit),time,xy:[player.x,player.y],inventory:inventory.map(q=>ITEMS.indexOf(q)),rawCounter:{wardUntil:player.strategyWardUntil??null,pierceUntil:player.strategyPierceUntil??null,wardHits:player.strategyWardHits??0,shieldSeen:player.strategyShieldSeen??0}};
 },id);
}
async function captureCounter(p,id,r,output){
 const original=p.viewportSize(),before=await state(p),rows=[];
 try{
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,{width,height},{timeout:10000});
   const drawState=await draw(p,true),layout=await actualOfferLayout(p,id),frame=await capture(p,output,'short-landscape-counter-'+id+'-'+width+'x'+height);
   const unchanged=layout.time===before.time&&layout.gold===before.gold&&JSON.stringify(layout.xy)===JSON.stringify(before.xy)&&JSON.stringify(layout.inventory)===JSON.stringify(before.inventory);
   rows.push({width,height,drawState,layout,frame,gate:layout.gate&&unchanged&&drawState.rigs===10});r.frames.push(frame);
  }
 }finally{await p.setViewportSize(original);await draw(p,true);}
 r.counters[id]={before,rows,pass:rows.length===sizes.length&&rows.every(q=>q.gate)};
}
export async function capturePhase9ShortLandscapeNative(p,output,head){
 const r={scope:'Ordinary 190.0 diagnostic WebGL; only naturally earned Ward/Pierce narrow HUD geometry, stock fixed ticks; no purchase, aim rerun, whole match or handset claim',head,status:'HOLD',frames:[],counters:{},naturalWindows:[],errors:[],gates:{}};
 const save=()=>writeFileSync(join(output,'short-landscape-native-partial.json'),JSON.stringify(r,null,2));
 let old;
 try{
  old=await p.evaluate(()=>{if(!inMatch||!active3D||assetLoading||kickoffActive()||idx!==0||modernRenderer.info().riggedHeroes!==10||thirdPerson)throw Error('ordinary Sakura stock state missing');const old={freezeUntil,accumulator};freezeUntil=Number.MAX_SAFE_INTEGER;return old;});
  r.initial=await state(p);save();
  // The established natural-match fixture used bot(player,dt) then update(dt).
  // This shorter target stops at exact counter encounters or 360 game seconds,
  // never writes gold, inventory, counters, position, HP, cooldown, or winner.
  const deadline=r.initial.time+360;
  let previousTime=r.initial.time;
  for(let chunk=0;chunk<110;chunk++){
   const seen=Object.keys(r.counters).map(Number);
   const progress=await p.evaluate(({deadline,seen})=>{
    let ticks=0;const dt=tickDuration;
    for(let i=0;i<240&&!over&&time<deadline;i++){
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);
     for(const z of camps.concat(bosses))if(z.species){rememberPose(z);z.lastTravel=z.travel}
     if(pet.summoned)rememberPose(pet);rememberPose(cam);
     if(alive(player)){bot(player,dt);if(i%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');}
     update(dt);freezeUntil=Number.MAX_SAFE_INTEGER;ticks++;
     if(i%10===0){const offer=quickOfferDecision();if(offer&&[3,4].includes(offer.id)&&!seen.includes(offer.id))break;}
    }
    syncQuickProgress();return {ticks,time,over,gold:player.gold,inventory:inventory.map(x=>ITEMS.indexOf(x)),offer:quickOfferDecision(),wardHits:player.strategyWardHits??0,shieldSeen:player.strategyShieldSeen??0,wardUntil:player.strategyWardUntil??null,pierceUntil:player.strategyPierceUntil??null,score:[...score],bases:bases.map(b=>b.hp)};
   },{deadline,seen});
   r.naturalWindows.push(progress);if(progress.time<=previousTime&&!progress.over)throw Error('stock tick progression stopped');previousTime=progress.time;
   const id=progress.offer?.id;
   if([3,4].includes(id)&&!Object.hasOwn(r.counters,id)){try{await captureCounter(p,id,r,output);}catch(e){r.errors.push('counter '+id+':'+String(e.stack||e));r.counters[id]={pass:false,error:String(e.message||e)};}save();}
   if(Object.hasOwn(r.counters,3)&&Object.hasOwn(r.counters,4)||progress.over||progress.time>=deadline)break;
  }
  r.final=await state(p);
  r.gates={ordinaryRoot:r.initial.hero===3&&r.initial.rigs===10&&r.initial.api==='WebGL'&&r.initial.phase9===true,naturalCounterWard:r.counters[3]?.pass===true&&r.counters[3]?.before.wardHits>0,naturalCounterPierce:r.counters[4]?.pass===true&&r.counters[4]?.before.shieldSeen>=2,naturalProgress:r.naturalWindows.some(x=>x.time>r.initial.time&&x.gold>r.initial.gold),actualFrameHashes:r.frames.length>=2&&r.frames.every(f=>sha(readFileSync(join(output,f.name)))===f.sha256),noFixtureErrors:r.errors.length===0};
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{if(old)await p.evaluate(o=>{freezeUntil=o.freezeUntil;accumulator=o.accumulator;},old).catch(()=>{});}
 r.pass=Object.keys(r.gates).length===6&&Object.values(r.gates).every(Boolean)&&!r.errors.length;
 r.status=r.pass?'PHASE9_SHORT_LANDSCAPE_NATIVE_PASS_ART_AND_HARDWARE_SEPARATE':'HOLD';
 // Missing encounter -> HOLD; never fabricate to satisfy fixture.
 save();return r;
}
