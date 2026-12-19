const { chromium, devices }=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({...devices['Pixel 7'],viewport:{width:844,height:390},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('last-city-profile-v03',JSON.stringify({map:0}));});
await p.goto(process.env.CLASSIC_TEST_URL||'http://127.0.0.1:8225/?gpu=0',{waitUntil:'domcontentloaded',timeout:60000});
await p.locator('#skipIntro').tap({timeout:1600}).catch(()=>{});await p.locator('button.lc-v2-play').tap({timeout:30000});
await p.waitForFunction(()=>!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10,null,{timeout:90000});
const idle=await p.evaluate(async()=>{
 devMotionSpeed=0;partyFoxOn=false;guide=null;const z=jungleList().find(x=>x.kind==='camp'&&x.name==='Рудный жук');reviveJungle(z);time+=5;inspectCreatureCamera(z,'side');const focusScale=Number(new URLSearchParams(location.search).get('focus')||1);cameraZoom=focusScale;cam.x=z.x;cam.y=z.y;
 window.afterOreFrame=async()=>{let n=modernRenderer.renderedFrames;await new Promise(r=>{const f=()=>modernRenderer.renderedFrames>=n+2?r():requestAnimationFrame(f);requestAnimationFrame(f)})};await window.afterOreFrame();return modernRenderer.monsterInfo(z);
});
assert.equal(idle.bones,24);
if(process.env.QA)await p.screenshot({path:process.env.QA+'/idle.png'});
const defeat=await p.evaluate(async()=>{
 const z=jungleList().find(x=>x.kind==='camp'&&x.name==='Рудный жук'), count=loot.length;
 hit(player,z,999);await window.afterOreFrame();
 const delay=z.resp-time;const drops=loot.slice(count);
 time+=1.15;await window.afterOreFrame();
 return {clip:modernRenderer.monsterInfo(z).clip,delay,pieces:drops.length,gold:drops.reduce((n,o)=>n+o.value,0)};
});
assert.deepEqual(defeat,{clip:process.env.CLASSIC_ORE_ORIGINAL?'jungle-Death':'jungle-Death_Collapse',delay:24,pieces:5,gold:40});
if(process.env.QA)await p.screenshot({path:process.env.QA+'/death.png'});
const alive=await p.evaluate(async()=>{const z=jungleList().find(x=>x.kind==='camp'&&x.name==='Рудный жук');time=z.resp-.01;update(.02);await window.afterOreFrame();const scarab=jungleList().find(x=>x.species==='scarab');return {hp:z.hp,ore:modernRenderer.monsterInfo(z),scarab:modernRenderer.monsterInfo(scarab)}});
assert.equal(alive.hp,130);assert.notEqual(alive.ore.clip,defeat.clip);assert.ok(!alive.scarab.clips.includes('jungle-Death_Collapse'));
console.log(JSON.stringify({idle,defeat,alive}));
assert.deepEqual(errs,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
