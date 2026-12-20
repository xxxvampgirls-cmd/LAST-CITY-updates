const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const v=process.argv[2]||'live', changed=v!=='baseline',origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
const page=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
if(process.env.CLASSIC_MOTION_OVERRIDE)await page.route(origin+'/classic-motion.mjs?*',r=>r.fulfill({path:path.resolve(process.env.CLASSIC_MOTION_OVERRIDE),contentType:'text/javascript'}));
await page.goto(origin+'/?v=forest-golem-motion1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
await page.evaluate(()=>{want3D=true;mapPick=0;selected=7;renderHub();});
await page.locator('#lobby [data-action="play"]:visible').first().tap();
await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>1,null,{timeout:120000});
const fixture=await page.evaluate(()=>{
 const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-7'));
 const root=scene.getTransformNodeByName('custom-hero-7'),mesh=root.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());
 const sk=mesh.skeleton;
 const target=heroes.find(h=>h.team!==side);
 const start=along(paths[1],.28);Object.assign(player,start,{cd:0,strikeEnd:0,swing:0,castUntil:0,sequence:0,personalityImpact:0,motionUntil:0,recoilUntil:0,flash:0,dashMotion:null});
 let goal;for(let k=0;k<31;k++){const p=along(paths[1],.28+.0008*k);if(D(player,p)>55&&D(player,p)<85&&lineClear(player,p)){goal=p;break}}if(!goal)throw Error('no valid target');
 Object.assign(target,goal,{hp:1000,max:1000,resp:0,shield:0,revealUntil:time+200});
 bot=()=>{};
 for(const e of heroes)if(e!==player&&e!==target){e.hp=0;e.resp=time+100;e.fallEnd=-100}
 pendingHits.length=0;minions.length=0;nextWave=time+100;for(const t of towers)t.cd=time+100;
 devInspectView('front');setCameraGoal(1.32);
 window.kitsuneFixture={scene,sk,target,steps:{},last:null,mark:null};
 scene.onAfterRenderObservable.add(()=>{
  const f=window.kitsuneFixture;if(!f.mark)return;
  sk.computeAbsoluteMatrices(true);
  const active=scene.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(t=>sk.bones.includes(t.target))).map(g=>[g.name,g.animatables[0]?.masterFrame]);
  f.steps[f.mark].samples.push({offset:time-f.steps[f.mark].start,active,bones:sk.bones.flatMap(b=>b.getRotationQuaternion().asArray()),hp:target.hp});
 });
 return {rigs:modernRenderer.info().riggedHeroes,rigVertices:mesh.getTotalVertices(),bones:sk.bones.map(b=>b.name),hero:player.spec.name,role:player.spec.role,model:mesh.name,dist:D(player,target),time};
});
console.log(v,'fixture',JSON.stringify(fixture));assert.equal(fixture.bones.length,17);
await page.evaluate(()=>{
 const f=window.kitsuneFixture;f.mark='hit';f.steps.hit={samples:[],start:time,startHp:player.hp,strikeTime:player.strikeEnd-time};
 const damage=player.max*.14;devMotionSpeed=.25;hit(f.target,player,damage);
 f.steps.hit.impact=player.personalityImpact;
 f.steps.hit.damage=f.steps.hit.startHp-player.hp;
});
await page.waitForFunction(()=>time>=window.kitsuneFixture.steps.hit.start+.24,null,{timeout:25000});
const result=await page.evaluate(()=>{
 const f=window.kitsuneFixture;
 const names=[...new Set(f.steps.hit.samples.flatMap(s=>s.active.map(([n])=>n)).filter(n=>n.startsWith('Hit_')))];
 const groups=f.scene.animationGroups.filter(g=>names.includes(g.name)&&g.targetedAnimations.some(t=>f.sk.bones.includes(t.target)));
 return {steps:f.steps,tracks:groups.map(g=>({name:g.name,movingBones:g.targetedAnimations.filter(t=>f.sk.bones.includes(t.target)&&t.animation.targetProperty==='rotationQuaternion'&&new Set(t.animation.getKeys().map(k=>k.value.asArray().map(x=>x.toFixed(4)).join(','))).size>1).length}))};
});
for(const [name,q] of Object.entries(result.steps)){
 const selected=q.samples.filter(s=>s.offset>.02&&s.offset<.20&&s.active.some(([name])=>name.startsWith('Hit_')));
 const poses=new Set(selected.map(s=>s.bones.map(x=>x.toFixed(4)).join(','))).size;
 assert.ok(Math.abs(q.damage-72.8)<1e-6); assert.equal(q.impact,1);
 console.log(name,JSON.stringify({damage:q.damage,impact:q.impact,frames:selected.length,clips:[...new Set(selected.flatMap(s=>s.active.map(x=>x[0])))],poses:new Set(selected.map(s=>s.bones.map(x=>x.toFixed(4)).join(','))).size,scheduled:q.scheduled}));
 assert.ok(poses>=3, 'Kitsune heavy hit did not move');
}
assert.deepEqual(errors,[]);
console.log('hit track evidence',JSON.stringify(result.tracks));
assert.equal(result.tracks.length,1);
assert.ok(result.tracks[0].movingBones>=8, 'Kitsune hit uses a static clip; motion is only blending');
console.log('PASS Kitsune hit reaction');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
