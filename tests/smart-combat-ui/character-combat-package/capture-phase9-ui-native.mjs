// One existing 190.0 WebGL match, ordinary root. Real CDP touch, actual stock
// bot-assisted player/tick progression; no injected gold, target, counter
// flags, purchase state, player location, hit/cooldown, or render override.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const sizes=[[667,320],[844,390],[915,412]];
const pt=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
const center=b=>({x:b.x+b.width/2,y:b.y+b.height/2});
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
async function aimWitness(p,output,r,cdp){
 await draw(p);
 const before=await state(p);if(!before.alive||before.hero!==3||!await p.evaluate(()=>ultimateAimReady()&&ultimateAimDirectional()&&!thirdPerson&&!kickoffActive()))throw Error('ordinary Oni held-aim unavailable');
 const base=await capture(p,output,'ui-native-aim-before');r.frames.push(base);
 const ub=await p.locator('[data-skill="ult"]').boundingBox();if(!ub)throw Error('actual ult button missing');const c=center(ub),a=pt(c.x,c.y,41);
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
  const cancelBox=await p.locator('#ultimateAimCancel').boundingBox();if(!cancelBox)throw Error('actual aim cancel control missing');
  // Screen-space sample selection uses the real unmodified pre-aim screenshot,
  // actual sectorPoints, actual movement-vector transform, and existing roads.
  // No actor/camera teleport. Neutral bright pixels near a road are only a
  // paving candidate; ART must inspect the original paired gameplay frames.
  const candidate=await p.evaluate(async({image,c,cancelBox})=>{
   const raw=Uint8Array.from(atob(image),x=>x.charCodeAt(0)),bitmap=await createImageBitmap(new Blob([raw],{type:'image/png'})),canvas=document.createElement('canvas');
   canvas.width=bitmap.width;canvas.height=bitmap.height;const g2=canvas.getContext('2d',{willReadFrequently:true});g2.drawImage(bitmap,0,0);bitmap.close();
   const rgba=g2.getImageData(0,0,canvas.width,canvas.height).data,stage=$('stage').getBoundingClientRect();
   const power=heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal'),pavingDist=q=>{
    let d=Infinity;
    for(const line of paths)for(let i=1;i<line.length;i++){
     const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
     d=Math.min(d,Math.hypot(q.x-a.x-t*dx,q.y-a.y-t*dy));
    }return d;
   };
   const screen=q=>{const z=readabilityGroundPoint(q);return{x:stage.left+z.x*stage.width/CW,y:stage.top+z.y*stage.height/CH}};
   const sample=z=>{
    const x=Math.round(z.x*canvas.width/innerWidth),y=Math.round(z.y*canvas.height/innerHeight);if(x<8||y<8||x>=canvas.width-8||y>=canvas.height-8)return null;
    const e=document.elementFromPoint(z.x,z.y);if(!e||!['game','artScene','glScene','stage'].includes(e.id))return null;
    const k=(y*canvas.width+x)*4,v=[rgba[k],rgba[k+1],rgba[k+2]],lum=(v[0]*.2126+v[1]*.7152+v[2]*.0722)/255,spread=Math.max(...v)-Math.min(...v);
    return {css:[z.x,z.y],rgb:v,lum,spread};
   };
   let best=null;
   for(const radius of [42,58,74])for(let j=0;j<32;j++){
    const d=j*Math.PI/16,x=c.x+Math.cos(d)*radius,y=c.y+Math.sin(d)*radius;
    if(x<8||x>innerWidth-8||y<8||y>innerHeight-8||x>=cancelBox.x-4&&x<=cancelBox.x+cancelBox.width+4&&y>=cancelBox.y-4&&y<=cancelBox.y+cancelBox.height+4)continue;
    const v=moveVector(x-c.x,y-c.y),angle=Math.atan2(v.y,v.x),points=window.ClassicCombatReadability.sectorPoints({x:player.x,y:player.y,angle,reach:power.reach,cone:true},24);
    const samples=[];
    for(let k=0;k<points.length;k++){const a=points[k],b=points[(k+1)%points.length],dist=Math.hypot(a.x-b.x,a.y-b.y),n=Math.max(1,Math.ceil(dist/18));
     for(let i=0;i<n;i++){const t=(i+.5)/n,q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},s=sample(screen(q));if(!s)continue;const road=pavingDist(q),base=Math.min(...bases.map(b=>D(q,b)));if((road<=48||base<=200)&&s.lum>=.56&&s.spread<=62)samples.push({...s,world:[q.x,q.y],road,base});}
    }
    const score=samples.length;
    if(!best||score>best.score)best={x,y,angle,reach:power.reach,score,samples:samples.slice(0,36)};
   }
   return best;
  },{image:readFileSync(join(output,base.name)).toString('base64'),c,cancelBox});
  if(!candidate)throw Error('no legal drag direction for real aim');
  const b=pt(candidate.x,candidate.y,41);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[b]});
  await draw(p);
  const armed=await p.evaluate(()=>({owner:ultimateAimGesture?.owner===player,directional:ultimateAimGesture?.directional,dragged:ultimateAimGesture?.dragged,cancelled:ultimateAimGesture?.cancelled,angle:ultimateAimGesture?ultimateAimDirection(ultimateAimGesture):null,reach:heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal').reach,x:player.x,y:player.y,time,ult:player.ult,hp:player.hp,angleBefore:player.angle,rigs:modernRenderer.info().riggedHeroes}));
  const frame=await capture(p,output,'ui-native-aim-held-light-paving');r.frames.push(frame);
  const pixelWitness=await p.evaluate(async({before,after,samples})=>{
   async function pixels(encoded){const bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0)),bmp=await createImageBitmap(new Blob([bytes],{type:'image/png'})),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0);bmp.close();return {w:c.width,h:c.height,data:ctx.getImageData(0,0,c.width,c.height).data};}
   const a=await pixels(before),b=await pixels(after);
   if(a.w!==b.w||a.h!==b.h)throw Error('aim frames differ in resolution');
   const dist=(r,g,b,c)=>Math.hypot(r-c[0],g-c[1],b-c[2]),rows=[];
   for(const s of samples){const x=Math.round(s.css[0]*a.w/innerWidth),y=Math.round(s.css[1]*a.h/innerHeight),rad=Math.ceil(3.5*a.w/innerWidth);
    const colors=z=>{let dark=0,cyan=0;for(let j=y-rad;j<=y+rad;j++)for(let i=x-rad;i<=x+rad;i++){if(i<0||j<0||i>=z.w||j>=z.h)continue;const k=(j*z.w+i)*4,rr=z.data[k],gg=z.data[k+1],bb=z.data[k+2];if(dist(rr,gg,bb,[23,47,53])<48)dark++;if(dist(rr,gg,bb,[140,232,223])<56)cyan++;}return {dark,cyan};};
    const prior=colors(a),held=colors(b);rows.push({css:s.css,world:s.world,prior,held,paired:held.dark>prior.dark&&held.cyan>prior.cyan});
   }
   return {rows,pairedCount:rows.filter(x=>x.paired).length,scope:'Actual held aim versus no aim on the same frozen 3D scene; not old-build versus new-build gameplay'};
  },{before:readFileSync(join(output,base.name)).toString('base64'),after:readFileSync(join(output,frame.name)).toString('base64'),samples:candidate.samples});
  const cancel=center(cancelBox);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[pt(cancel.x,cancel.y,41)]});
  const cancelled=(await state(p)).gesture?.cancelled===true;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const after=await state(p);
  r.aim={before,candidate,armed,after,frame,pixelWitness,cancelled,gate:armed.owner&&armed.directional&&armed.dragged&&!armed.cancelled&&Math.cos(armed.angle-candidate.angle)>.999&&armed.reach===candidate.reach&&armed.x===before.xy[0]&&armed.y===before.xy[1]&&armed.time===before.time&&armed.hp===before.hp&&armed.ult===before.ult&&armed.angleBefore===before.angle&&armed.rigs===10&&candidate.score>=3&&pixelWitness.pairedCount>=2&&cancelled&&!after.gesture&&after.ult===before.ult&&after.angle===before.angle&&after.time===before.time,artPending:true};
 }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});}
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
  const gate=decision?.id===id&&Number(offer.dataset.offer)===id&&!offer.hidden&&player.gold>=item.price&&ob.visible&&ob.height>=43.5&&ob.pointer!=='none'&&ob.left>=sb.left-.5&&ob.right<=sb.right+.5&&ob.top>=sb.top-.5&&ob.bottom<=sb.bottom+.5&&!colliding.length&&!overflow.length&&offer.contains(hit)&&!!offer.querySelector('svg[data-item-art]')&&visible.includes(name)&&visible.includes(String(item.price))&&visible.includes(stats)&&visible.includes(compact)&&aria?.includes(passive)&&offer.title.includes(passive)&&!!wallet&&q(wallet).visible;
  return {gate,id,name,stats,passive,compact,price:item.price,gold:player.gold,displayGold:wallet?.innerText,visible,aria,title:offer.title,icon:offer.querySelector('svg')?.dataset.itemArt,offer:ob,stage:sb,controls,colliding,overflow,hit:offer.contains(hit),time,xy:[player.x,player.y],inventory:inventory.map(q=>ITEMS.indexOf(q)),rawCounter:{wardUntil:player.strategyWardUntil??null,pierceUntil:player.strategyPierceUntil??null,wardHits:player.strategyWardHits??0,shieldSeen:player.strategyShieldSeen??0}};
 },id);
}
async function captureCounter(p,id,r,output){
 const original=p.viewportSize(),before=await state(p),rows=[];
 try{
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,{width,height},{timeout:10000});
   const drawState=await draw(p,true),layout=await actualOfferLayout(p,id),frame=await capture(p,output,'ui-native-counter-'+id+'-'+width+'x'+height);
   const unchanged=layout.time===before.time&&layout.gold===before.gold&&JSON.stringify(layout.xy)===JSON.stringify(before.xy)&&JSON.stringify(layout.inventory)===JSON.stringify(before.inventory);
   rows.push({width,height,drawState,layout,frame,gate:layout.gate&&unchanged&&drawState.rigs===10});r.frames.push(frame);
  }
 }finally{await p.setViewportSize(original);await draw(p,true);}
 r.counters[id]={before,rows,pass:rows.length===sizes.length&&rows.every(q=>q.gate)};
}
async function earnedBuy(p,cdp,r,output,initialGold){
 await draw(p);const before=await state(p),id=before.offer?.id;
 if(!Number.isInteger(id)||before.offered!==id||before.gold<=initialGold||!before.alive)return null;
 const actual=await p.evaluate(id=>({id,price:ITEMS[id].price,name:shopItemName(ITEMS[id],document.documentElement.lang==='en'),hp:ITEMS[id].hp,atk:ITEMS[id].atk}),id);
 if(before.gold<actual.price)return null;
 const button=await p.locator('#classicQuickOffer').boundingBox(),stick=await p.locator('#stick').boundingBox();if(!button||!stick)return null;
 const c=center(button),a=pt(stick.x+stick.width*.68,stick.y+stick.height*.5,51),b=pt(c.x,c.y,52);
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
  const held=await state(p);if(held.stick===null||Math.hypot(held.joy.x,held.joy.y)<.05)throw Error('actual joystick not held');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a,b]});
  // Existing native multitouch test uses the lifted pointer in touchEnd.
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[b]});
  const after=await state(p),frame=await capture(p,output,'ui-native-earned-buy-held');r.frames.push(frame);
  const gate=after.gold===before.gold-actual.price&&after.inventory.length===before.inventory.length+1&&after.inventory.at(-1)===id&&after.profileCoins===before.profileCoins&&after.time===before.time&&after.stick===held.stick&&Math.hypot(after.joy.x,after.joy.y)>.05;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[a]});
  const released=await state(p);
  return {before,held,after,released,item:actual,frame,gate:gate&&released.stick===null&&released.inventory.length===after.inventory.length};
 }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});}
}
export async function capturePhase9UiNative(p,output,head){
 const r={scope:'Ordinary 190.0 native WebGL, stock pointer-controlled Oni aim, read-only screenshot light-paving candidate, actual naturally earned counter offers from existing bot-assisted stock ticks, actual purchase while holding joystick; no altered gameplay state or handset claim',head,status:'HOLD',frames:[],counters:{},naturalWindows:[],errors:[],gates:{}};
 const save=()=>writeFileSync(join(output,'ui-native-partial.json'),JSON.stringify(r,null,2));
 let old,cdp;
 try{
  old=await p.evaluate(()=>{if(!inMatch||!active3D||assetLoading||kickoffActive()||idx!==0||modernRenderer.info().riggedHeroes!==10||thirdPerson)throw Error('ordinary Sakura stock state missing');const old={freezeUntil,accumulator};freezeUntil=Number.MAX_SAFE_INTEGER;return old;});
  r.initial=await state(p);cdp=await p.context().newCDPSession(p);
  try{await aimWitness(p,output,r,cdp);}catch(e){r.errors.push('aim:'+String(e.stack||e));}save();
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
  try{r.purchase=await earnedBuy(p,cdp,r,output,r.initial.gold);}catch(e){r.errors.push('earned buy:'+String(e.stack||e));}
  r.final=await state(p);
  r.gates={ordinaryRoot:r.initial.hero===3&&r.initial.rigs===10&&r.initial.api==='WebGL'&&r.initial.phase9===true,realAim:r.aim?.gate===true,naturalCounterWard:r.counters[3]?.pass===true&&r.counters[3]?.before.wardHits>0,naturalCounterPierce:r.counters[4]?.pass===true&&r.counters[4]?.before.shieldSeen>=2,earnedMultitouch:r.purchase?.gate===true,naturalProgress:r.naturalWindows.some(x=>x.time>r.initial.time&&x.gold>r.initial.gold),actualFrameHashes:r.frames.length>=2&&r.frames.every(f=>sha(readFileSync(join(output,f.name)))===f.sha256),noFixtureErrors:r.errors.length===0};
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach().catch(()=>{});}if(old)await p.evaluate(o=>{freezeUntil=o.freezeUntil;accumulator=o.accumulator;},old).catch(()=>{});}
 r.pass=Object.keys(r.gates).length===8&&Object.values(r.gates).every(Boolean)&&!r.errors.length;
 r.status=r.pass?'PHASE9_UI_NATIVE_TARGET_PASS_ART_AND_HARDWARE_SEPARATE':'HOLD';
 // Missing encounter -> HOLD; never fabricate to satisfy fixture.
 save();return r;
}
