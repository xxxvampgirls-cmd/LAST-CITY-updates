import {createHash} from 'node:crypto';
import {join} from 'node:path';
const state=p=>p.evaluate(()=>{
 const button=$('classicQuickOffer'),status=$('lcStatus'),rect=e=>{if(!e||e.hidden||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
 return {time,gold:player.gold,inventory:inventory.map(x=>ITEMS.indexOf(x)),profile:profile.coins,extraAtk,extraHp,max:player.max,stick:stickPointer,joy:{...joy},offer:button.dataset.offer??null,decision:quickOfferDecision(),epoch:quickOfferEpoch,pointer:quickOfferPointer?{pointerId:quickOfferPointer.pointerId,id:quickOfferPointer.id,epoch:quickOfferPointer.epoch}:null,shopHidden:$('shop').hidden,paused,canvas:active3D&&!$('artScene').hidden,rects:{offer:rect(button),lord:rect(status)},head:nextControls};
});
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const validPurchase=(before,after,item)=>after.gold===before.gold-item.price&&after.inventory.length===before.inventory.length+1&&after.inventory.at(-1)===item.id&&after.profile===before.profile&&after.extraAtk===before.extraAtk+item.atk&&after.extraHp===before.extraHp+item.hp&&after.max===before.max+item.hp&&after.shopHidden&&!after.paused&&after.canvas;
const itemFor=(p,id)=>p.evaluate(id=>({id:Number(id),name:ITEMS[id].name,price:ITEMS[id].price,atk:ITEMS[id].atk,hp:ITEMS[id].hp}),id);
async function frame(p,out,name){const raw=await p.screenshot({path:join(out,name+'.png'),animations:'disabled'});return {name:name+'.png',sha256:createHash('sha256').update(raw).digest('hex'),resolution:[raw.readUInt32BE(16),raw.readUInt32BE(20)]}}
export async function captureQuickContact(p,out,save){
 const r={scope:'One actual full HUD nextControls=1, earned currency only, trusted cancelled secondary, accepted secondary and primary purchase, no synthetic purchase, exact economy',frames:[],errors:[],gates:{},ticks:0};let cdp,old;
 try{
  old=await p.evaluate(()=>{const f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;window.__purchaseContacts=[];window.__purchaseWitness=e=>{const b=e.target?.closest('button');window.__purchaseContacts.push({type:e.type,id:e.pointerId,tag:b?.id??e.target?.id,detail:e.detail,trusted:e.isTrusted,pointerType:e.pointerType})};for(const n of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(n,window.__purchaseWitness,true);if(!pet.summoned)act('pet');return f});
  for(let k=0;k<100;k++){
   const chunk=await p.evaluate(()=>{
    let n=0;for(let i=0;i<600&&!over&&time<1000;i++){if(player.gold>=450&&quickOfferDecision()&&alive(player))break;
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
     if(alive(player)){bot(player,tickDuration);if(i%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');}
     update(tickDuration);n++;
    }
    freezeUntil=Number.MAX_SAFE_INTEGER;syncQuickProgress();return {time,gold:player.gold,offer:quickOfferDecision(),over,n,alive:alive(player)};
   });r.ticks+=chunk.n;r.progress=chunk;save();if(chunk.gold>=450&&chunk.offer&&chunk.alive)break;if(chunk.over||chunk.time>=1000)break;
  }
  if(!r.progress?.offer||r.progress.gold<450||!r.progress.alive)throw Error('no natural affordable consecutive purchases in bounded match');
  r.before=await state(p);if(!r.before.head||!r.before.canvas||!r.before.shopHidden)throw Error('wrong game state');
  const rect=r.before.rects; r.gates.layout=!!rect.offer&&!!rect.lord&&rect.offer[0]+rect.offer[2]<=rect.lord[0];
  r.frames.push(await frame(p,out,'quick-contact-before'));
  cdp=await p.context().newCDPSession(p);const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints}),point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
  const sb=await p.locator('#stick').boundingBox(),a=point(sb.x+.76*sb.width,sb.y+.5*sb.height,31);
  const atOffer=async id=>{const b=await p.locator('#classicQuickOffer').boundingBox();if(!b)throw Error('offer absent');return point(b.x+b.width/2,b.y+b.height/2,id)};
  await send('touchStart',[a]);r.held=await state(p);
  const b=await atOffer(32);await send('touchStart',[a,b]);const outside=point(Math.max(12,b.x-130),Math.min(370,b.y+90),32);await send('touchMove',[a,outside]);await send('touchEnd',[outside]);r.cancelled=await state(p);
  r.gates.cancel=r.cancelled.gold===r.before.gold&&equal(r.cancelled.inventory,r.before.inventory)&&r.cancelled.pointer===null&&r.cancelled.stick===r.held.stick&&Math.hypot(r.cancelled.joy.x,r.cancelled.joy.y)>.05;
  const c=await atOffer(33);r.firstItem=await itemFor(p,r.cancelled.offer);await send('touchStart',[a,c]);r.armed=await state(p);await send('touchEnd',[c]);r.secondary=await state(p);
  r.gates.secondary=validPurchase(r.cancelled,r.secondary,r.firstItem)&&r.secondary.stick===r.held.stick&&Math.hypot(r.secondary.joy.x,r.secondary.joy.y)>.05&&r.secondary.pointer===null;
  r.frames.push(await frame(p,out,'quick-contact-secondary'));
  await send('touchEnd',[a]);r.beforePrimary=await state(p);r.gates.noDouble=r.beforePrimary.gold===r.secondary.gold&&equal(r.beforePrimary.inventory,r.secondary.inventory)&&r.beforePrimary.stick===null;
  if(!r.beforePrimary.offer)throw Error('second affordable offer absent');
  r.secondItem=await itemFor(p,r.beforePrimary.offer);await p.locator('#classicQuickOffer').tap();r.primary=await state(p);r.gates.primary=validPurchase(r.beforePrimary,r.primary,r.secondItem)&&r.primary.stick===null&&r.primary.pointer===null;
  // Wait for browser click to settle; game remains frozen, so any further debit is duplicate input.
  await p.waitForTimeout(250);r.after=await state(p);r.gates.exactTwo=r.after.gold===r.before.gold-r.firstItem.price-r.secondItem.price&&r.after.inventory.length===r.before.inventory.length+2&&equal(r.after.inventory,r.primary.inventory)&&equal(r.after.joy,{x:0,y:0})&&r.after.shopHidden&&!r.after.paused;
  r.frames.push(await frame(p,out,'quick-contact-primary'));
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach().catch(()=>{});}if(old!==undefined)try{r.input=await p.evaluate(f=>{const q=window.__purchaseContacts;for(const n of ['pointerdown','pointerup','pointercancel','click'])document.removeEventListener(n,window.__purchaseWitness,true);delete window.__purchaseContacts;delete window.__purchaseWitness;freezeUntil=f;return q},old);}catch(e){r.errors.push(String(e.message||e));}}
 const offer=r.input?.filter(e=>e.tag==='classicQuickOffer')??[];r.gates.trusted=offer.filter(e=>e.type==='pointerdown'&&e.trusted&&e.pointerType==='touch').length===3&&offer.filter(e=>e.type==='pointerup'&&e.trusted).length===3;
 r.status=Object.keys(r.gates).length===7&&Object.values(r.gates).every(Boolean)&&r.errors.length===0?'PASS':'HOLD';save();return r;
}
