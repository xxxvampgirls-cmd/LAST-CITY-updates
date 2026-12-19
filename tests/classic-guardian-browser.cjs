const { chromium, devices }=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({...devices['Pixel 7'],viewport:{width:844,height:390},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('last-city-profile-v03',JSON.stringify({map:0}));});
await p.goto(process.env.CLASSIC_TEST_URL||'http://127.0.0.1:8223/?gpu=0',{waitUntil:'domcontentloaded',timeout:60000});
await p.locator('#skipIntro').tap({timeout:1600}).catch(()=>{});await p.locator('button.lc-v2-play').tap({timeout:30000});
await p.waitForFunction(()=>!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10,null,{timeout:90000});
const idle=await p.evaluate(async()=>{
 devMotionSpeed=0;partyFoxOn=false;guide=null;const z=jungleList().find(x=>x.kind==='guardian');reviveJungle(z);time+=2.5;inspectCreatureCamera(z,'front');const focusScale=Number(new URLSearchParams(location.search).get('focus')||.7);cameraZoom=focusScale;cam.x=z.x;cam.y=z.y;
 window.afterGuardianFrame=async()=>{let n=modernRenderer.renderedFrames;await new Promise(r=>{const f=()=>modernRenderer.renderedFrames>=n+2?r():requestAnimationFrame(f);requestAnimationFrame(f)})};await window.afterGuardianFrame();return modernRenderer.monsterInfo(z);
});
assert.equal(idle.clip,'jungle-Idle'); assert.equal(idle.bones,19);
if(process.env.QA)await p.screenshot({path:process.env.QA+'/idle.png'});
const warning=await p.evaluate(async()=>{
 const z=jungleList().find(x=>x.kind==='guardian');
 const pos=Array.from({length:16},(_,i)=>{const a=2*Math.PI*i/16;return {x:z.x+50*Math.cos(a),y:z.y+50*Math.sin(a)}}).find(q=>free(q.x,q.y,12)&&lineClear(z,q));
 if(!pos)throw Error('No clear encounter approach');
 Object.assign(player,pos);player.shield=0;
 z.attacker=player;z.agg=time+10;z.cd=time+100;devGod=false;
 update(.01);
 const delay=z.warning.at-time;
 time+=.85;await window.afterGuardianFrame();
 return {delay,phase:modernRenderer.monsterInfo(z).behavior,clip:modernRenderer.monsterInfo(z).clip,label:modernRenderer.monsterLabelHeight(z,60)};
});
assert.ok(Math.abs(warning.delay-1.24)<1e-6);assert.equal(warning.phase,'Warning');assert.equal(warning.clip,'jungle-Attack');assert.ok(warning.label>100);
if(process.env.QA)await p.screenshot({path:process.env.QA+'/warning.png'});
const outcome=await p.evaluate(async()=>{
 const z=jungleList().find(x=>x.kind==='guardian'), hp=player.hp;
 time=z.warning.at-.01;update(.02);const damage=hp-player.hp;
 await window.afterGuardianFrame();const release=modernRenderer.monsterInfo(z).behavior;
 time+=.75;const count=loot.length;hit(player,z,9999);
 const value=loot.slice(count).reduce((n,o)=>n+o.value,0), pieces=loot.length-count, delay=z.resp-time, shield=player.shield-time;
 await window.afterGuardianFrame();const death=modernRenderer.monsterInfo(z).clip;
 time=z.resp-.01;update(.02);await window.afterGuardianFrame();
 return {damage,release,loot:value,pieces,delay,shield,death,respawn:z.hp};
});
console.log(JSON.stringify({idle,warning,outcome}));
assert.deepEqual(outcome,{damage:20,release:'Release',loot:125,pieces:10,delay:75,shield:18,death:'jungle-Death',respawn:540});
assert.deepEqual(errs,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
