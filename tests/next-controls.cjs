// Exercise production event handlers with trusted touch input. Isolated from combat authority.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('arena/index.html','utf8'),drive=require('../arena/classic-hero-drive.js');
const part=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)};
for(const [,attrs,body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi))if(!/src=|type=/.test(attrs))new Function(body);
for(const hz of [30,60,90,120]){
 const blend=new Function('dt','nextControls','catchUp=0',part('const zoomBlend=','cameraZoom+=')+'return followBlend');assert(Math.abs((1-blend(1/hz,true))**hz-Math.exp(-14))<1e-12);
 const far=1;
 assert(Math.abs((1-blend(1/hz,true,far))**hz-Math.exp(-22))<1e-12);
 assert(blend(1/hz,true,.5)>blend(1/hz,true));
 const h={};let n=0;do{drive.step(h,1,1,1/hz,true);assert(++n<hz)}while(Math.hypot(h.driveX,h.driveY)<189.999);
 assert(Math.hypot(h.driveX,h.driveY)<=190.001);
 let stop=0;while(Math.hypot(h.driveX,h.driveY)>.001){drive.step(h,0,0,1/hz,true);assert(++stop<hz)}
 console.log({hz,startMs:n*1000/hz,stopMs:stop*1000/hz});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
 try{for(const [width,height] of [[640,320],[844,390],[915,412]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setContent('<html lang="ru"><style>'+part('#quickBranches{','</style>')+'button,div{touch-action:none}#stick,#ult,#cancel{position:fixed;width:64px;height:64px;bottom:30px}#ult{right:20px}#cancel{width:48px;height:48px}</style><div id="stick"><div id="knob"></div></div><button style="position:fixed;top:10px;left:200px;width:100px;height:44px" id="buy">buy</button><button id="ult"></button><div id="cancel" hidden></div><button id="classicQuickEvolution">+</button></html>');
 await p.addScriptTag({content:[
 "const $=id=>document.getElementById(id),joyShop={hidden:true},nextControls=true,phase3=true,phase4=true,smartCombatUI=true,smartCombatAim=true,idx=0,active3D=true,modernBackend='babylon',overview=false,thirdPerson=false,ca=1,sa=0,pv={sin:1},sakuraReadability=()=>true,kickoffActive=()=>false,cameraInputAllowed=()=>true,alive=()=>true,tacticsEnabled=()=>true,campCooldown=(_,v)=>v,lineClear=(_,z)=>!z.blocked,D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),player={team:0,i:3,angle:0,x:0,y:0,ult:0,lv:5},time=1,marked={kind:'hero',x:0,y:90},attackTargets=()=>[{kind:'hero',x:4,y:0},marked],casts=[],act=(s,a)=>casts.push(a),inMatch=true,over=false,modernSerial=1,quickProgressAllowed=()=>true,evolutionReady=()=>!player.heroEvolution,syncQuickProgress=()=>{},syncHeroEvolutionHint=()=>{};let lockedTarget=marked,joy={},ultimateAimGesture=null,ultimateAimSuppressClick=false,ultimateAimCancelTarget=$('cancel');",
 part('let stick=$(\'stick\')','window.addEventListener(\'keydown\''),
 part('function moveVector(','\n'),
 part('const ULTIMATES=','// Living Shrine:'),
 part('function ultimateAimScope','if(smartCombatUI){const b=').replace("$('shop')","joyShop"),
 part('const evolutionLabels=','\n'),part('const evolutionNumber=','\n'),part('function evolutionDetails','function evolutionItems'),
 "let quickOfferShown={serial:modernSerial,id:0,preferred:0,fallback:false},quickOfferEpoch=1,quickOfferPointer=null,quickOfferCacheKey='',extraAtk=0,extraHp=0;const ITEMS=[{price:80,hp:0,atk:1}],inventory=[],quickOfferDecision=()=>quickOfferShown,availableStrategyItems=()=>ITEMS,strategyPurchaseAllowed=()=>true,finishMatchPurchase=r=>r.ok;Object.assign(player,{gold:200,hp:100,max:100});",
 part('function purchaseMatchItem','function finishMatchPurchase'),
 part('function quickOfferInside','var quickBranchPanel;'),
 "const buy=$('buy');buy.onpointerdown=quickOfferDown;buy.onpointermove=quickOfferMove;buy.onpointerup=quickOfferUp;buy.onpointercancel=quickOfferCancel;buy.onclick=quickOfferClicked;",
 part('var quickBranchPanel;','function installQuickProgressControls'),
 "aimThumb=document.createElement('i');document.body.append(aimThumb);bindUltimateAim($('ult'));bindBranchDrag($('classicQuickEvolution'));$('classicQuickEvolution').onclick=quickEvolutionClicked;"
 ].join('\n')});
 assert.deepEqual(errors,[]);
 const c=await p.context().newCDPSession(p),touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
 const a={id:1,x:58,y:height-60},b={id:2,x:width-50,y:height-60};
 await touch('touchStart',a);await touch('touchStart',a,b);await p.evaluate(()=>{lockedTarget=null});await touch('touchEnd',b);
 assert.deepEqual(await p.evaluate(()=>[joy.x>0,...casts]),[true,Math.PI/2]);
 await touch('touchStart',a,b);await touch('touchMove',a,{...b,x:b.x-82});await touch('touchEnd',{...b,x:b.x-82});
 assert.equal(await p.evaluate(()=>casts[1]),Math.PI);
 await touch('touchStart',a,b);const r=await p.locator('#cancel').boundingBox();await touch('touchMove',a,{...b,x:r.x+24,y:r.y+24});await touch('touchEnd',{...b,x:r.x+24,y:r.y+24});await touch('touchEnd');
 assert.deepEqual(await p.evaluate(()=>[joy.x,casts.length]),[0,2]);
 await touch('touchStart',a);await touch('touchStart',a,b);
 const cancel={...b,x:r.x+24,y:r.y+24};
 await touch('touchMove',a,cancel);
 assert(await p.evaluate(()=>ultimateAimGesture.cancelled));
 const recovered={...b,x:b.x-74};
 await touch('touchMove',a,recovered);await touch('touchEnd',recovered);
 assert.deepEqual(await p.evaluate(()=>[casts.length,casts.at(-1),joy.x>0,aimThumb.hidden]),[3,Math.PI,true,true]);await touch('touchEnd');
 const coin={id:2,x:239,y:26};
 await touch('touchStart',a);await touch('touchStart',a,coin);await touch('touchEnd',coin);
 assert.deepEqual(await p.evaluate(()=>[inventory.length,player.gold,joy.x>0]),[1,120,true]);
 await touch('touchEnd');
 await touch('touchStart',coin);await touch('touchMove',{...coin,x:275});await touch('touchMove',coin);await touch('touchEnd',coin);
 assert.equal(await p.evaluate(()=>player.gold),120);
 await touch('touchStart',coin);
 await p.evaluate(()=>quickOfferEpoch++);await touch('touchEnd',coin);
 assert.equal(await p.evaluate(()=>player.gold),120);
 await p.locator('#buy').tap();assert.deepEqual(await p.evaluate(()=>[inventory.length,player.gold]),[2,40]);
 await p.locator('#classicQuickEvolution').tap({timeout:1500});assert.equal(await p.locator('#quickBranches button').count(),4);
 await p.locator('#quickBranches button').nth(2).tap({timeout:1500});assert.equal(await p.evaluate(()=>player.heroEvolution),'burst');
 await p.evaluate(()=>player.heroEvolution=null);
 const start={id:3,x:15,y:15};
 await touch('touchStart',start);await touch('touchMove',{...start,x:100,y:70});
 const target=await p.locator('#quickBranches button').nth(1).boundingBox({timeout:2000});
 const end={...start,x:target.x+18,y:target.y+17};
 await touch('touchMove',end);await touch('touchEnd',end);
 assert.equal(await p.evaluate(()=>player.heroEvolution),'frequent');
 assert.deepEqual(await p.evaluate(()=>{
  const q={directional:true,tracked:marked};marked.y=7;
  const retained=ultimateAimDirection(q);marked.blocked=true;
  const changed=ultimateAimDirection(q);return [retained,changed];
 }),[Math.PI/2,0]);
 assert.deepEqual(errors,[]);console.log(width,height,'PASS');await p.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});