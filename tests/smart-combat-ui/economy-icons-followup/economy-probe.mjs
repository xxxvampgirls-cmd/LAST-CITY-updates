// Real .11.6 match; only missing natural purchase and specialization observations.
// Existing UI speed select, actual trusted touch gestures, no simulation/authority assignments.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sha=b=>createHash('sha256').update(b).digest('hex');
export function nativeProfileGate(q){return q?.nativeFlag==='1'&&same(q.viewport,[832,384])&&Number.isFinite(q.dpr)&&Math.abs(q.dpr-1.44)<=1e-6&&Array.isArray(q.raw)&&q.raw.length===2&&q.raw.every(x=>Number.isInteger(x)&&x>0)&&Array.isArray(q.expectedNative)&&same(q.raw,q.expectedNative)&&q.engineReportedResolution===q.raw.join('×');}
const snapshot=p=>p.evaluate(()=>({time,lab:CLASSIC_LAB_BUILD,idx,valid,inMatch,over,alive:alive(player),kickoff:kickoffActive(),menuOpen,paused,hero:player.i,team:player.team,player:{x:player.x,y:player.y,hp:player.hp,max:player.max,lv:player.lv,xp:player.xp,gold:player.gold,ult:player.ult,cd:player.cd,resp:player.resp},speed:Number($('speed').value),coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),atk:extraAtk,hp:extraHp,evolution:player.heroEvolution??null,tactics:tacticsEnabled(),shopOpen:!$('shop').hidden,shopCounterTab,level5Tab:!$('shop').hidden&&!!$('shop').querySelector('[data-action=evolutionTab]:not([hidden])'),goldDOM:$('classicShopGold')?.textContent??null,hud:$('herostat').textContent,petSummoned:pet.summoned,attackHeld,stickPointer,attackPointer,joy:{...joy},rigs:modernRenderer?.info()?.riggedHeroes,api:modernRenderer?.info()?.api}));
const center=async(p,sel)=>{const b=await p.locator(sel).boundingBox();if(!b||b.width<1||b.height<1)throw Error('not visible '+sel);return{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}};
const pt=(a,id)=>({x:a.x,y:a.y,id,radiusX:5,radiusY:5,force:.5});
const touch=c=>({start:points=>c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points}),move:points=>c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points}),end:()=>c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),cancel:()=>c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})});
const img=async(p,o,label)=>{const name=label+'.png',b=await p.screenshot({path:path.join(o,name)});return{name,sha256:sha(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};};
const tap=async(p,sel)=>p.locator(sel).tap({timeout:10000});
async function installObserver(p){return p.evaluate(()=>{
 if(window.__economyMissingProbe)throw Error('duplicate economy observer');
 const rows=[],events=[],snap=()=>({gold:player.gold,coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),atk:extraAtk,hp:extraHp,evolution:player.heroEvolution??null,lv:player.lv,xp:player.xp,time,alive:alive(player),kickoff:kickoffActive(),status:$('shop').querySelector('[role=status]')?.textContent??null,visibleGold:$('classicShopGold')?.textContent??null});
 const before=new WeakMap(),identify=e=>e.target.closest?.('#shop [data-buy],#shop [data-evolution]'),cap=e=>{const b=identify(e);if(!b)return;before.set(e,{kind:b.dataset.buy!==undefined?'purchase':'evolution',id:b.dataset.buy!==undefined?+b.dataset.buy:b.dataset.evolution,trusted:e.isTrusted,pointerType:e.pointerType??null,pre:snap()})},bubble=e=>{const x=before.get(e);if(x)rows.push({...x,post:snap()})},pointer=e=>{const a=e.target.closest?.('#stick,[data-skill=hit],[data-skill=pet],[data-skill=ult],#quickShop,#quickMenu,#resumeMenu,#shop [data-buy],#shop [data-evolution]');if(a&&events.length<3000)events.push({t:performance.now(),kind:e.type,target:a.id||a.dataset.skill||('buy:'+(a.dataset.buy??a.dataset.evolution)),id:e.pointerId,trusted:e.isTrusted,pointerType:e.pointerType})};
 document.addEventListener('click',cap,true);document.addEventListener('click',bubble,false);for(const t of ['pointerdown','pointerup','pointercancel'])document.addEventListener(t,pointer,true);
 window.__economyMissingProbe={rows,events,stop(){document.removeEventListener('click',cap,true);document.removeEventListener('click',bubble,false);for(const t of ['pointerdown','pointerup','pointercancel'])document.removeEventListener(t,pointer,true);}};
 });}
const readRows=p=>p.evaluate(()=>window.__economyMissingProbe?.rows||[]);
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
export async function probeEconomy(p,output,{candidate,priorReceiptSHA,wallMs=180000,maxMatchSeconds=420,onProgress=()=>{}}={}){
 if(!/^[a-f0-9]{64}$/.test(candidate||'')||priorReceiptSHA!=='97932e5ba0c361737e0ebdef07315836f4c8a0ebaa9f922fe6785a8f198a02c5')throw Error('exact candidate and prior receipt identity required');
 const r={status:'HOLD',candidate,priorReceiptSHA,scope:'Only missing natural purchase and lv5 free specialization; earlier 16 native checks retained, not rerun',captures:[],samples:[],checks:{},errors:[]};let c,t,observer=false;
 async function capture(label){r.captures.push(await img(p,output,label));}
 try{
  const first=await snapshot(p);r.start=first;if(first.lab!=='046.11.6'||first.idx!==0||!first.valid||!first.inMatch||first.over||!first.alive||first.kickoff||first.rigs!==10||first.api!=='WebGL'||first.player.lv!==1||first.player.xp!==0||first.player.gold!==0||first.inventory.length!==0)throw Error('fresh actual match start required');
  await installObserver(p);observer=true;c=await p.context().newCDPSession(p);t=touch(c);
  // Existing match menu exposes native stock speed selector. UI selection is not a direct assignment to simulation state.
  await tap(p,'#quickMenu');await p.locator('#speed').waitFor({state:'visible',timeout:10000});await p.locator('#speed').selectOption('4');await tap(p,'#resumeMenu');
  const settings=await snapshot(p);r.settings=settings;r.checks.stockSpeed4=settings.speed===4&&!settings.menuOpen&&!settings.paused;if(!r.checks.stockSpeed4)throw Error('stock menu speed not confirmed');
  // Existing pet summons may collect natural loot, never a free gold injection.
  const petButton=p.locator('[data-skill=pet]');if(await petButton.isVisible()&&await petButton.isEnabled()&&!settings.petSummoned)await petButton.tap();
  const deadline=Date.now()+wallMs;let purchaseDone=false,evolutionDone=false,recalledAt=-999;
  while(Date.now()<deadline){
   let s=await snapshot(p);if(s.over||s.time>=maxMatchSeconds){r.limit=s.over?'MATCH_TERMINAL':'MATCH_TIME_BUDGET';break;}
   if(!s.alive){await p.waitForTimeout(1000);continue;}
   // A real click capture and bubbling listener surround the existing synchronous transaction;
   // exact debit excludes any unrelated natural income between Playwright snapshots.
   if(!purchaseDone&&s.player.gold>=120){
    await tap(p,'#quickShop');let open=await snapshot(p);if(open.shopCounterTab)await tap(p,'#shop [data-action=counterTab]');const item=await p.evaluate(()=>({id:0,...ITEMS[0]}));
    await capture('earned-gold-before-purchase');await tap(p,'#shop [data-buy="0"]');const rows=await readRows(p),row=rows.filter(x=>x.kind==='purchase').at(-1);r.purchase={item,row};r.checks.purchaseGold=validatePurchase(row,item);r.checks.exactPurchaseDebit=!!row&&row.pre.gold-row.post.gold===item.price;await capture('earned-gold-purchased');await tap(p,'#shop [data-action=closeShop]');purchaseDone=!!r.checks.purchaseGold;if(!purchaseDone)break;
   }
   s=await snapshot(p);
   if(!evolutionDone&&s.player.lv>=5&&s.tactics&&s.alive&&!s.evolution){
    await tap(p,'#quickShop');const open=await snapshot(p);r.checks.level5Readiness=open.level5Tab&&open.player.lv>=5;await capture('level5-specialization-ready');if(!r.checks.level5Readiness){await tap(p,'#shop [data-action=closeShop]');break;}
    await tap(p,'#shop [data-action=evolutionTab]');const opt=await p.locator('#shop [data-evolution="signature"]').count()?'signature':await p.locator('#shop [data-evolution]').first().getAttribute('data-evolution');
    await tap(p,'#shop [data-evolution="'+opt+'"]');const rows=await readRows(p),row=rows.filter(x=>x.kind==='evolution').at(-1);r.evolution={row};r.checks.evolutionChoiceFree=validateEvolution(row);await capture('level5-specialization-chosen');await tap(p,'#shop [data-action=closeShop]');evolutionDone=!!r.checks.evolutionChoiceFree;if(!evolutionDone)break;
   }
   if(purchaseDone&&evolutionDone)break;
   const q=await plan(p);
   if(q.kind==='recall'&&s.time-recalledAt>12){if(await p.locator('#home').isVisible())await tap(p,'#home');recalledAt=s.time;await p.waitForTimeout(3500);}
   else if(q.kind==='attack'){
    const h=await center(p,'[data-skill=hit]');try{await t.start([pt(h,101)]);await p.waitForTimeout(1800);}finally{await t.end();}
    if(q.canUlt&&await p.locator('[data-skill=ult]').isEnabled())await tap(p,'[data-skill=ult]');
   }else if(q.kind==='walk'){
    const st=await center(p,'#stick'),dest={x:st.x+q.x*st.w*.29,y:st.y+q.y*st.h*.29};try{await t.start([pt(st,102)]);await t.move([pt(dest,102)]);await p.waitForTimeout(1100);}finally{await t.end();}
   }else await p.waitForTimeout(900);
   const progress=await snapshot(p);if(r.samples.length<180)r.samples.push({state:progress,action:q});if(r.samples.length%5===0)await onProgress(r);
  }
  r.final=await snapshot(p);r.limit??=r.checks.purchaseGold&&r.checks.evolutionChoiceFree?'OBSERVED_BOTH':'WALL_BUDGET';
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{
  if(t)try{await t.cancel()}catch{}
  if(observer){const evidence=await p.evaluate(()=>{const q=window.__economyMissingProbe;q.stop();const out={rows:q.rows,events:q.events};delete window.__economyMissingProbe;return out;});r.events=evidence.events;r.transactionRows=evidence.rows;}
  await c?.detach();
 }
 const mandatory=['purchaseGold','exactPurchaseDebit','level5Readiness','evolutionChoiceFree'];r.checks.trustedNaturalCombat=(r.events||[]).some(x=>x.trusted&&x.pointerType==='touch'&&x.target==='hit'&&x.kind==='pointerdown');
 r.gates={passed:mandatory.filter(k=>r.checks[k]===true),failed:mandatory.filter(k=>r.checks[k]===false),unobserved:mandatory.filter(k=>r.checks[k]===undefined)};
 r.functional=!r.errors.length&&r.checks.stockSpeed4===true&&r.checks.trustedNaturalCombat&&r.gates.passed.length===mandatory.length;
 r.status=r.functional?'NATURAL_ECONOMY_AND_LEVEL_PASS_HOLD_DEVICE_ART':'HOLD';fs.writeFileSync(path.join(output,'economy-receipt.json'),JSON.stringify(r,null,2));return r;
}
