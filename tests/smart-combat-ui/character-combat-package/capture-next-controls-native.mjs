import {captureAimMultitouch} from './capture-final-aim-replay.mjs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
const point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
const state=p=>p.evaluate(()=>{
 const rect=e=>{if(!e||e.hidden||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
 const offer=$('classicQuickOffer'),status=$('lcStatus'),panel=$('quickBranches');
 return {time,flag:nextControls,hero:player.i,team:player.team,lv:player.lv,x:player.x,y:player.y,drive:[player.driveX??0,player.driveY??0],joy:{...joy},stick:stickPointer,gold:player.gold,inventory:inventory.map(x=>ITEMS.indexOf(x)),profile:profile.coins,evolution:player.heroEvolution??null,offer:offer?.dataset?.offer??null,shopHidden:$('shop').hidden,paused,canvas:active3D&&!$('artScene').hidden,rects:{offer:rect(offer),lord:rect(status),stage:rect($('stage')),panel:rect(panel)},branches:panel?[...panel.querySelectorAll('button')].map(b=>b.textContent):[],ultArc:document.querySelector('[data-skill="ult"]')?.style.getPropertyValue('--ult-arc')};
});
async function frame(p,out,name){const b=await p.screenshot({path:join(out,name+'.png'),animations:'disabled'});return {name:name+'.png',sha256:createHash('sha256').update(b).digest('hex'),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};}
const gap=(a,b)=>a&&b?Math.max(b[0]-(a[0]+a[2]),a[0]-(b[0]+b[2]),b[1]-(a[1]+a[3]),a[1]-(b[1]+b[3])):-Infinity;
export async function captureNextControls(p,out,head,flag,save){
 const r={flag,frames:[],gates:{},errors:[],ticks:0};const dir=join(out,flag?'B':'A');mkdirSync(dir,{recursive:true});
 let cdp,old;
 try{
  r.initial=await state(p);if(r.initial.flag!==flag||r.initial.hero!==3||r.initial.team!==0||!r.initial.canvas)throw Error('wrong actual game or nextControls flag');
  r.aim=await captureAimMultitouch(p,dir,head);
  r.gates.aim=Object.values(r.aim.gates).length>=5&&Object.values(r.aim.gates).every(Boolean)&&!r.aim.errors.length&&r.aim.pointerWitness?.every(x=>x[4]===true);
  r.frames.push(...r.aim.frames);
  old=await p.evaluate(()=>{let f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;window.__nextUi=[];window.__nextUiFn=e=>window.__nextUi.push({type:e.type,id:e.pointerId,tag:e.target?.closest('button')?.id??e.target?.id,detail:e.detail,trusted:e.isTrusted});for(const name of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(name,window.__nextUiFn,true);return f;});
  cdp=await p.context().newCDPSession(p);const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const center=async(sel,id)=>{const b=await p.locator(sel).boundingBox();if(!b)throw Error('not visible '+sel);return point(b.x+b.width/2,b.y+b.height/2,id)};
  const sb=await p.locator('#stick').boundingBox(),a=point(sb.x+.76*sb.width,sb.y+.5*sb.height,21);
  const ticks=async(n)=>p.evaluate(n=>{for(let i=0;i<n&&!over;i++){rememberPose(player);rememberPose(cam);update(tickDuration)}freezeUntil=Number.MAX_SAFE_INTEGER;return {time,x:player.x,y:player.y,drive:[player.driveX??0,player.driveY??0]};},n);
  await send('touchStart',[a]);r.movement={start:await state(p),afterHold:await ticks(12)};
  await send('touchEnd',[a]);r.movement.afterRelease=await ticks(12);
  r.gates.movement=r.movement.start.stick!==null&&Math.hypot(r.movement.afterHold.x-r.movement.start.x,r.movement.afterHold.y-r.movement.start.y)>.01&&(await state(p)).stick===null;
  // Stock accelerated logic, stop as soon as genuine earned level/currency are sufficient.
  if(!await p.evaluate(()=>pet.summoned))await p.evaluate(()=>act('pet'));
  for(let k=0;k<100;k++){
   const chunk=await p.evaluate(()=>{
    let n=0;for(let i=0;i<600&&!over&&time<1000;i++){
     if(evolutionReady()&&quickOfferDecision())break;
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
     if(alive(player)){bot(player,tickDuration);if(i%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');}
     update(tickDuration);n++;
    }
    freezeUntil=Number.MAX_SAFE_INTEGER;syncQuickProgress();return {time,lv:player.lv,gold:player.gold,offer:quickOfferDecision(),ready:evolutionReady(),over,n};
   });
   r.ticks+=chunk.n;r.progress=chunk;save();if(chunk.ready&&chunk.offer)break;if(chunk.over||chunk.time>=1000)break;
  }
  if(!r.progress?.ready||!r.progress?.offer)throw Error('no natural level5 plus affordable offer within bounded match');
  r.before=await state(p);const item=await p.evaluate(id=>({id:Number(id),name:ITEMS[id].name,price:ITEMS[id].price}),r.before.offer);r.item=item;
  r.frames.push(await frame(p,dir,'quick-offer-before'));
  await send('touchStart',[a]);r.buyHeld=await state(p);
  const b=await center('#classicQuickOffer',22);await send('touchStart',[a,b]);await send('touchEnd',[b]);r.buyAfter=await state(p);
  r.gates.offerLayout=gap(r.before.rects.offer,r.before.rects.lord)>=0&&r.before.canvas&&r.before.shopHidden;
  r.gates.buy=r.buyAfter.gold===r.before.gold-item.price&&r.buyAfter.inventory.length===r.before.inventory.length+1&&r.buyAfter.inventory.at(-1)===item.id&&r.buyAfter.profile===r.before.profile&&r.buyAfter.stick===r.buyHeld.stick&&Math.hypot(r.buyAfter.joy.x,r.buyAfter.joy.y)>.05&&r.buyAfter.shopHidden&&!r.buyAfter.paused&&r.buyAfter.canvas;
  r.frames.push(await frame(p,dir,'quick-offer-after'));
  await send('touchEnd',[a]);
  if(!r.gates.buy){
   // Separate actual single-touch control distinguishes multi-touch defect from purchase/economy.
   const before=await state(p);if(before.offer===r.before.offer&&before.gold===r.before.gold){await p.locator('#classicQuickOffer').tap();r.singleBuy=await state(p);r.gates.singleBuy=r.singleBuy.gold===before.gold-item.price&&r.singleBuy.inventory.at(-1)===item.id;}
  }
  r.upgradeBefore=await state(p);
  if(flag){
   await send('touchStart',[a]);const up=await center('#classicQuickEvolution',23);await send('touchStart',[a,up]);
   const begin=point(up.x-18,up.y,23);await send('touchMove',[a,begin]);await p.waitForSelector('#quickBranches button',{timeout:5000});
   r.branchOpen=await state(p);r.frames.push(await frame(p,dir,'branches-open'));
   const target=await center('#quickBranches button:nth-of-type(4)',23);await send('touchMove',[a,target]);await send('touchEnd',[target]);
   r.branchAfter=await state(p);r.gates.branch=r.branchOpen.branches.length===4&&r.branchOpen.shopHidden&&r.branchOpen.canvas&&!r.branchOpen.paused&&gap(r.branchOpen.rects.panel,r.branchOpen.rects.lord)>=0&&r.branchAfter.evolution==='signature'&&r.branchAfter.gold===r.upgradeBefore.gold&&r.branchAfter.profile===r.upgradeBefore.profile&&r.branchAfter.shopHidden&&r.branchAfter.canvas&&r.branchAfter.stick===r.branchOpen.stick&&Math.hypot(r.branchAfter.joy.x,r.branchAfter.joy.y)>.05;
   r.frames.push(await frame(p,dir,'branch-selected'));await send('touchEnd',[a]);
  }else{
   await p.locator('#classicQuickEvolution').tap();r.branchOpen=await state(p);r.frames.push(await frame(p,dir,'branches-open'));
   await p.locator('#shop [data-evolution="signature"]').tap();r.branchAfter=await state(p);r.gates.branch=!r.branchOpen.shopHidden&&r.branchAfter.evolution==='signature'&&r.branchAfter.gold===r.upgradeBefore.gold&&r.branchAfter.profile===r.upgradeBefore.profile;
   await p.locator('#shop [data-action="closeShop"]').tap();r.frames.push(await frame(p,dir,'branch-selected'));
  }
  r.final=await state(p);r.gates.cleanup=r.final.stick===null&&r.final.shopHidden&&!r.final.paused&&Math.hypot(r.final.joy.x,r.final.joy.y)<1e-6&&r.final.canvas;
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach().catch(()=>{});}if(old!==undefined)try{r.input=await p.evaluate(f=>{const q=window.__nextUi;for(const k of ['pointerdown','pointerup','pointercancel','click'])document.removeEventListener(k,window.__nextUiFn,true);delete window.__nextUi;delete window.__nextUiFn;freezeUntil=f;return q;},old);}catch(e){r.errors.push(String(e.message||e));}}
 r.gates.trusted=r.input?.some(x=>x.type==='pointerdown'&&x.trusted&&x.tag==='classicQuickOffer')===true;
 r.status=Object.values(r.gates).every(Boolean)&&r.errors.length===0?'PASS':'HOLD';save();return r;
}
