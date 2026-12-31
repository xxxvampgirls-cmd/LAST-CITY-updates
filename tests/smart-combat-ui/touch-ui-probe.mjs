// Attaches to the exact existing .11.6 native runner after readiness.
// CDP genuine Chromium input, no manual player/time/currency/cooldown writes.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const digest=b=>createHash('sha256').update(b).digest('hex');
const center=async(p,sel)=>{const b=await p.locator(sel).boundingBox();if(!b||b.width<1||b.height<1)throw Error('not visible '+sel);return{x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}};
const touch=(s,id)=>({x:s.x,y:s.y,id,radiusX:5,radiusY:5,force:.5});
function cdpTouch(c){return{start:points=>c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points}),move:points=>c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points}),end:()=>c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),cancel:()=>c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})};}
async function record(p){await p.evaluate(()=>{if(window.__smartTouchProbe)throw Error('probe already attached');const rows=[],types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','click'],listener=e=>{if(rows.length<2000){const a=e.target.closest?.('[data-skill],#stick,#shop [data-buy],#quickShop,#shop [data-action],#shop [data-evolution]');if(a)rows.push({type:e.type,pointerId:e.pointerId??null,pointerType:e.pointerType??null,trusted:e.isTrusted,target:a.id||a.dataset.skill||a.dataset.action||a.dataset.evolution||('buy:'+a.dataset.buy),t:performance.now(),x:e.clientX,y:e.clientY});}};for(const t of types)document.addEventListener(t,listener,true);window.__smartTouchProbe={rows,stop(){for(const t of types)document.removeEventListener(t,listener,true)}};});}
const state=p=>p.evaluate(()=>({time,lab:CLASSIC_LAB_BUILD,smartCombatUI:new URLSearchParams(location.search).get('smartCombatUI'),valid,idx,inMatch,over,alive:alive(player),kickoff:kickoffActive(),backend:modernRenderer?.info()?.api,rigs:modernRenderer?.info()?.riggedHeroes,player:{x:player.x,y:player.y,lv:player.lv,xp:player.xp,gold:player.gold,hp:player.hp,max:player.max,ult:player.ult,cd:player.cd,castUntil:player.castUntil??0,swing:player.swing??0,angle:player.angle},joy:{...joy},stickPointer,attackPointer,attackHeld,aim:typeof ultimateAimGesture==='undefined'?null:ultimateAimGesture?{active:true,id:ultimateAimGesture.id,cancelled:ultimateAimGesture.cancelled,ownerIsPlayer:ultimateAimGesture.owner===player,expected:{reach:heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal').reach,cone:!!ULTIMATES[player.team*5+player.i].cone,angle:player.angle}}:null,matchInventory:inventory.map(x=>ITEMS.indexOf(x)),extraAtk,extraHp,coins:profile.coins,shopOpen:!$('shop').hidden,planning:plannedKickoffItem,shopCounterTab,shopEvolutionTab,recommend:tacticsEnabled()?strategyPick(player,inventory,ITEMS,time,shopBuildMode):null,heroEvolution:player.heroEvolution??null,tactics:tacticsEnabled(),evolveHint:!$('shop').hidden&&!!$('shop').querySelector('[data-action=evolutionTab]:not([hidden])'),heroHud:$('herostat').textContent,ultButton:{disabled:document.querySelector('[data-skill=ult]').disabled,text:document.querySelector('[data-skill=ult]').textContent,ready:document.querySelector('[data-skill=ult]').style.getPropertyValue('--ready')},goldHud:$('classicShopGold')?.dataset.amount??null,shopStatus:$('shop').querySelector('[role=status]')?.textContent??null}));
const within=(a,b,tol=1e-6)=>Math.abs(a-b)<=tol;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const snap=(o,p,file)=>p.screenshot({path:path.join(o,file)}).then(b=>({name:file,sha256:digest(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]}));
async function tapWithCDP(p,t,sel,id=91){const q=await center(p,sel);await t.start([touch(q,id)]);await t.end();}
async function waitState(p,check,ms=15000){const until=Date.now()+ms;let s;do{s=await state(p);if(check(s))return s;await p.waitForTimeout(80);}while(Date.now()<until);return null;}
const ultSel='[data-skill=ult]';
const active=s=>s.inMatch&&!s.over&&!s.kickoff&&s.alive;
const noCast=(a,b)=>within(a.player.ult,b.player.ult)&&within(a.player.castUntil,b.player.castUntil);
export async function probeSmartCombatUI(p,output,{candidate,readinessMs,earnWallMs=60000}={}){
 if(!/^[a-f0-9]{64}$/.test(candidate||''))throw Error('exact candidate SHA required');
 fs.mkdirSync(output,{recursive:true});
 const r={status:'HOLD',scope:'real .11.6 Chromium touch, native rendered game, no synthetic actor/clock/gold mutations',candidate,readinessMs,checks:{},captures:[],observations:{},errors:[]};
 await record(p);const c=await p.context().newCDPSession(p),t=cdpTouch(c);
 const im=async label=>r.captures.push(await snap(output,p,label+'.png'));
 try{
  const start=await state(p);r.observations.start=start;if(start.lab!=='046.11.6'||start.smartCombatUI!=='1'||start.idx!==0||!start.valid||start.rigs!==10||start.backend!=='WebGL'||!active(start))throw Error('exact current native ready state required');
  r.checks.hudLevelReady=Number(start.heroHud.split('/')[0].trim())===start.player.lv&&start.ultButton.disabled===(start.player.ult>start.time);await im('hud-initial');
  const stick=await center(p,'#stick'),hit=await center(p,'[data-skill=hit]'),s0=await state(p);
  await t.start([touch(stick,11)]);const stickTarget={x:stick.x+stick.w*.24,y:stick.y-stick.h*.23};await t.move([touch(stickTarget,11)]);
  await t.start([touch(stickTarget,11),touch(hit,12)]);const held=await waitState(p,x=>x.attackHeld&&x.stickPointer!==null&&Math.hypot(x.joy.x,x.joy.y)>.2&&Math.hypot(x.player.x-s0.player.x,x.player.y-s0.player.y)>1,16000);
  const held2=await state(p);r.observations.dual={before:s0,held:held2};await im('two-fingers-moving-attack');
  await t.cancel();const cancelled=await waitState(p,x=>!x.attackHeld&&x.stickPointer===null&&x.attackPointer===null&&Math.hypot(x.joy.x,x.joy.y)<.001);
  r.checks.moveAttackHeld=!!held&&held2.stickPointer!==held2.attackPointer&&held2.player.cd>s0.player.cd;
  r.checks.dualCancel=!!cancelled;
  if(!cancelled)throw Error('stuck touch state');
  const aimReady=await waitState(p,x=>active(x)&&x.player.ult<=x.time&&!x.ultButton.disabled,30000);
  if(aimReady){
   const u=await center(p,ultSel),st=await center(p,'#stick'),dest={x:st.x+st.w*.20,y:st.y-st.h*.22};
   await t.start([touch(st,18)]);await t.move([touch(dest,18)]);await t.start([touch(dest,18),touch(u,19)]);
   const concurrent=await waitState(p,x=>!!x.aim&&!x.aim.cancelled&&x.aim.ownerIsPlayer&&x.stickPointer!==null&&x.stickPointer!==x.aim.id&&Math.hypot(x.joy.x,x.joy.y)>.2,5000);await t.cancel();const afterConcurrent=await waitState(p,x=>!x.aim&&x.stickPointer===null&&Math.hypot(x.joy.x,x.joy.y)<.001,5000);
   r.observations.aimWithJoystick={concurrent,afterConcurrent};r.checks.aimWhileMoving=!!concurrent&&!!afterConcurrent&&noCast(aimReady,concurrent)&&noCast(aimReady,afterConcurrent);
   await t.start([touch(u,21)]);const down=await waitState(p,x=>!!x.aim,5000);await im('ultimate-preview');const x0=await state(p);
   r.observations.aimStart={ready:aimReady,down:x0};r.checks.pressPreviewNoCast=!!down&&!down.aim.cancelled&&down.aim.ownerIsPlayer&&Number.isFinite(down.aim.expected.reach)&&down.aim.expected.reach>0&&noCast(aimReady,x0);
   // Move pointer far outside the actual button then return, before letting go.
   const out={x:Math.max(5,u.x-u.w-36),y:Math.max(5,u.y-u.h-36)};
   await t.move([touch(out,21)]);const outside=await waitState(p,x=>!!x.aim?.cancelled,3000);await t.move([touch(u,21)]);const returned=await state(p);await t.end();
   const after=await waitState(p,x=>!x.aim,5000);r.observations.aimDragCancel={outside,returned,after};r.checks.dragOutsideNoCast=!!outside&&returned.aim?.cancelled===true&&!!after&&noCast(aimReady,after);
   await t.start([touch(u,22)]);const down2=await waitState(p,x=>!!x.aim,5000);await t.cancel();const afterCancel=await waitState(p,x=>!x.aim,5000);r.observations.aimPointerCancel=afterCancel;r.checks.pointerCancelNoCast=!!down2&&!!afterCancel&&noCast(aimReady,afterCancel);
   const beforeCast=await state(p);await t.start([touch(u,23)]);const armed=await waitState(p,x=>!!x.aim,5000);await t.end();
   const cast=await waitState(p,x=>!x.aim&&x.player.ult>x.time,12000);await im('ultimate-cooldown');r.observations.aimRelease={before:beforeCast,armed,cast};
   r.checks.releaseCast=!!armed&&!!cast&&noCast(beforeCast,armed)&&cast.player.ult>beforeCast.player.ult&&cast.player.castUntil>beforeCast.player.castUntil;
   if(cast){const cooldown=cast.player.ult;await t.start([touch(u,24)]);await t.end();const now=await state(p);r.checks.cooldownNoRepeat=within(now.player.ult,cooldown)&&!now.aim;r.observations.cooldown=now;}
  }else r.observations.aimNotObserved='No alive off-cooldown natural ready state reached';
  // Basic shop behavior from real match state, no economy writes.
  await tapWithCDP(p,t,'#quickShop');await p.locator('#shop').waitFor({state:'visible',timeout:10000});
  let open=await state(p);await im('shop-open');
  r.observations.shopOpen=open;
  r.checks.recommendedTab=open.tactics?(open.recommend===3||open.recommend===4?open.shopCounterTab:!open.shopCounterTab):!open.shopCounterTab;
  if(open.tactics){await tapWithCDP(p,t,'#shop [data-action=counterTab]');const inv=await state(p);r.checks.counterTabToggle=inv.shopCounterTab!==open.shopCounterTab; if(inv.shopCounterTab)await tapWithCDP(p,t,'#shop [data-action=counterTab]');}
  const price=await p.evaluate(()=>ITEMS[0].price);
  let before=await state(p);
  if(before.player.gold<price){await tapWithCDP(p,t,'#shop [data-buy="0"]');const after=await state(p);r.checks.insufficientNoSpend=after.player.gold>=before.player.gold&&same(after.matchInventory,before.matchInventory)&&after.coins===before.coins&&after.extraAtk===before.extraAtk&&after.extraHp===before.extraHp;r.observations.insufficient={before,after};await im('shop-insufficient');}
  else r.observations.insufficient='Not observed: player naturally already affordable';
  await tapWithCDP(p,t,'#shop [data-action=closeShop]');
  // Observe *natural* earned gold & lv; steer toward visible legal targets with genuine touch.
  // No teleport, manual update, attack function, time/gold/cooldown injection or bot opponent edits.
  const deadline=Date.now()+earnWallMs;let natural=await state(p);
  while(Date.now()<deadline&&active(natural)&&(natural.player.gold<price||natural.player.lv<5)){
   const target=await p.evaluate(()=>{const es=enemies(side).filter(z=>alive(z)&&visibleTarget(z)&&z.kind!=='base').concat(camps.filter(z=>alive(z)&&visibleTarget(z)));const q=es.sort((a,b)=>D(player,a)-D(player,b))[0];if(!q)return null;const dx=q.x-player.x,dy=q.y-player.y;let best=null;for(let i=0;i<16;i++){const x=Math.cos(i*Math.PI/8),y=Math.sin(i*Math.PI/8),v=moveVector(x,y),score=(v.x*dx+v.y*dy)/Math.max(1,Math.hypot(v.x,v.y));if(!best||score>best.score)best={x,y,score};}return best;});
   if(!target)break;
   const st=await center(p,'#stick'),h=await center(p,'[data-skill=hit]'),dest={x:st.x+target.x*st.w*.28,y:st.y+target.y*st.h*.28};
   try{await t.start([touch(st,31)]);await t.move([touch(dest,31)]);await t.start([touch(dest,31),touch(h,32)]);await p.waitForTimeout(1100);}finally{await t.cancel();}
   natural=await state(p);
  }
  r.observations.natural=natural;
  if(active(natural)&&natural.player.gold>=price){
   await tapWithCDP(p,t,'#quickShop');let q=await state(p);if(q.shopCounterTab)await tapWithCDP(p,t,'#shop [data-action=counterTab]');q=await state(p);const item=await p.evaluate(()=>ITEMS[0]);await tapWithCDP(p,t,'#shop [data-buy="0"]');const k=await state(p);
   r.observations.purchase={before:q,after:k,item};r.checks.purchaseGold=k.player.gold<=q.player.gold&&q.player.gold-k.player.gold<=item.price&&k.matchInventory.length===q.matchInventory.length+1&&k.matchInventory.at(-1)===0&&k.extraAtk-q.extraAtk===item.atk&&k.extraHp-q.extraHp===item.hp&&k.coins===q.coins;
   // Natural concurrent loot could obscure exact debit; mark HOLD instead of claiming exact spend.
   r.checks.exactPurchaseDebit=q.player.gold-k.player.gold===item.price;await im('shop-purchased');
   if(k.player.lv>=5&&k.tactics){r.checks.level5Readiness=k.evolveHint;await tapWithCDP(p,t,'#shop [data-action=evolutionTab]');const b=await state(p);const opt=await p.locator('#shop [data-evolution]').first().getAttribute('data-evolution');await tapWithCDP(p,t,'#shop [data-evolution="'+opt+'"]');const e=await state(p);r.checks.evolutionChoiceFree=e.heroEvolution===opt&&e.player.gold===b.player.gold&&e.coins===b.coins;await im('shop-ultimate-specialization');}
   await tapWithCDP(p,t,'#shop [data-action=closeShop]');
  }
  r.checks.closedAfterShop=(await state(p)).shopOpen===false;
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{try{await t.cancel();}catch{}r.events=await p.evaluate(()=>{const q=window.__smartTouchProbe;q?.stop();const rows=q?.rows||[];delete window.__smartTouchProbe;return rows;});await c.detach();}
 r.eventsProof=verifyTrusted(r.events);r.checks.trustedMultiTouch=r.eventsProof.dual;r.checks.trustedAim=r.eventsProof.aim;r.checks.trustedShop=r.eventsProof.shop;
 const mandatory=['hudLevelReady','moveAttackHeld','dualCancel','aimWhileMoving','pressPreviewNoCast','dragOutsideNoCast','pointerCancelNoCast','releaseCast','cooldownNoRepeat','recommendedTab','closedAfterShop','trustedMultiTouch','trustedAim','trustedShop'];
 const conditional=['insufficientNoSpend','purchaseGold','exactPurchaseDebit','level5Readiness','evolutionChoiceFree'];
 r.gates=classifyChecks(r.checks,mandatory,conditional,r.errors);r.status=r.gates.functional?'CONTROLLED_UI_INPUT_PASS_HOLD_DEVICE_AND_ART':r.gates.observedMandatory&&!r.gates.failed.length?'PARTIAL_NATURAL_ECONOMY_OR_LEVEL_NOT_OBSERVED':'HOLD';
 fs.writeFileSync(path.join(output,'smart-ui-receipt.json'),JSON.stringify(r,null,2));return r;
}
export function verifyTrusted(rows){const t=rows.filter(x=>x.trusted&&x.pointerType==='touch');const stick=t.find(x=>x.target==='stick'&&x.type==='pointerdown');const hit=t.find(x=>x.target==='hit'&&x.type==='pointerdown'&&x.pointerId!==stick?.pointerId&&x.t>stick?.t);const stickRelease=t.find(x=>x.target==='stick'&&x.pointerId===stick?.pointerId&&['pointerup','pointercancel'].includes(x.type));return{dual:!!stick&&!!hit&&!!stickRelease&&stickRelease.t>hit.t,aim:t.filter(x=>x.target==='ult'&&x.type==='pointerdown').length>=3&&t.some(x=>x.target==='ult'&&x.type==='pointercancel'),shop:t.some(x=>x.target==='quickShop'&&x.type==='pointerdown')&&t.some(x=>x.target.startsWith('buy:')&&x.type==='pointerdown')};}
export function classifyChecks(checks,mandatory,conditional,errors=[]){const failed=[...mandatory,...conditional].filter(x=>checks[x]===false),unobserved=[...mandatory,...conditional].filter(x=>checks[x]===undefined);return{functional:!errors.length&&!failed.length&&!unobserved.length,observedMandatory:!errors.length&&mandatory.every(x=>checks[x]===true),failed,unobserved};}
