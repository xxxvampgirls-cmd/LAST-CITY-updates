const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,async r=>{const f=path.resolve(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').at(-1));if(fs.existsSync(f))await r.fulfill({path:f,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});else await r.continue()});
  await page.goto(new URL('/?v=axe-motion1&quality=low&gpu=0',process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080').href,{waitUntil:'domcontentloaded',timeout:50000});
  console.log('loaded page');
  await page.locator('.lc-roster-strip [data-hero="1"]').tap({timeout:45000});
  await page.setViewportSize({width:844,height:390});
  await page.locator('#lobby [data-action="play"]').tap();
  console.log('pressed play');
  await page.waitForFunction(()=>time>2&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden&&window.axeNinja,null,{timeout:120000});
  console.log('match rigs ready');
  await page.evaluate(()=>{devInspectView('front');setCameraGoal(1.32);for(const enemy of heroes)if(enemy!==player){enemy.hp=0;enemy.fallEnd=-100;enemy.resp=time+100;}});
  await page.evaluate(()=>{
   player.devClip=null;player.devClipPhase=undefined;
   const hitOriginal=hit;
   hit=function(a,b,...rest){
    const hp=b.hp,result=hitOriginal(a,b,...rest);
    if(a===player&&b===window.axeTarget&&hp>b.hp)window.axeEvents.push({time,amount:hp-b.hp});
    return result;
   };
  });
  const prepare=(combo)=>page.evaluate(combo=>{
   clearAttack();pendingHits=[];
   const z=window.axeTarget??camps.find(x=>alive(x)&&!x.species);
   const d=43;
   let p;
   for(let i=0;i<32;i++){
    const a=i*Math.PI/16,q={x:player.x+d*Math.cos(a),y:player.y+d*Math.sin(a)};
    if(free(q.x,q.y,24)&&direct(player,q,6)){p=q;break;}
   }
   if(!z||!p)throw Error('No safe axe target near start');
   Object.assign(z,{...p,hp:700,max:700,home:{...p},homeX:p.x,homeY:p.y,tx:p.x,ty:p.y,cd:time+20});
   window.axeTarget=z;window.axeEvents=[];
   player.cd=time+5;player.ult=time;player.heavyCD=time;player.blockCD=time;player.strikeEnd=time;
   player.combo=combo;player.comboAt=time;player.comboTarget=z;
   return {angle:player.angle,time,period:player.period};
  },combo);
  async function use(expected,previousCombo,input,look){
   await prepare(previousCombo);
   await page.evaluate(expected=>{
    const save=()=>{
     const b=window.axeTarget,entry=pendingHits.find(p=>p.a===player&&p.b===b),start=player.motionUntil-player.duration;
     window.commandResult={motion:player.motion,duration:player.duration,delay:entry&&entry.at-start,damage:entry?.amount,block:player.motion==='Block'?player.shield-start:0,start};
     clearAttack();
    };
    const actOriginal=act,commandOriginal=classicCommand;
    const ready=()=>{player.cd=time;player.comboAt=time;lockedTarget=window.axeTarget;};
    if(/^Attack|^Spin/.test(expected))act=function(...args){
     act=actOriginal;ready();const v=actOriginal(...args);save();return v;
    };
    else classicCommand=function(...args){
     classicCommand=commandOriginal;ready();const v=commandOriginal(...args);save();return v;
    };
   },expected);
   console.log('trigger',expected); await input();
   const result=await page.evaluate(()=>window.commandResult);
   const [duration,delay,damage]={
    Attack02:[.68,.525,54.05],Attack03:[.85,.648,63.45],SpinAttack:[.85,.68,178],
    Block:[1,null,null],JumpAttack:[.95,.76,94]
   }[expected];
   assert.equal(result.motion,expected,JSON.stringify(result));assert.equal(result.duration,duration);
   if(delay===null)assert.equal(result.block,1);
   else {
    assert.ok(Math.abs(result.delay-delay)<1e-6,JSON.stringify(result));
    assert.ok(Math.abs(result.damage-damage)<1e-6,JSON.stringify(result));
   }
   await page.waitForFunction(({look,start})=>time>start+.16&&modernRenderer?.info().roninAction===look,{look,start:result.start},{timeout:15000});
   const gap=await page.evaluate(()=>{
    const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));
    return scene?.getTransformNodeByName('Kitsune • crescent')?.metadata?.gap;
   });
   assert.ok(Number.isFinite(gap)&&gap<.025,expected+' lost the two-handed grip: '+gap);
   if(process.env.AXE_SHOTS) await page.screenshot({path:process.env.AXE_SHOTS+'/'+expected+'.jpg',quality:91});
   await page.waitForFunction(t=>time>t,result.start+result.duration+.08,{timeout:20000});
   const events=await page.evaluate(()=>window.axeEvents);
   if(result.delay!=null){
    assert.equal(events.length,1,JSON.stringify({result,events}));
    assert.ok(Math.abs(events[0].time-result.start-result.delay)<.06,JSON.stringify({result,events}));
   }
   console.log('CONTROL '+JSON.stringify({...result,events}));
   return result;
  }
  const hitInput=()=>page.locator('[data-skill=hit]').tap();
  const ultInput=()=>page.locator('[data-skill=ult]').tap();
  await use('Attack02',1,hitInput,'Sword_Heavy_A');
  await use('Attack03',2,hitInput,'Sword_Heavy_C');
  await use('SpinAttack',0,ultInput,'Sword_Heavy_D');
  await use('Block',0,()=>page.locator('[data-command=block]').tap(),'Sword_Block');
  await use('JumpAttack',0,()=>page.locator('[data-command=heavy]').tap(),'Sword_GroundPound_RM');
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
