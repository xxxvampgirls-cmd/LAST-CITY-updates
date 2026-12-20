const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const v=process.argv[2]||'live', changed=v!=='baseline',origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
const page=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
if(process.env.CLASSIC_MOTION_OVERRIDE)await page.route(origin+'/classic-motion.mjs?*',r=>r.fulfill({path:path.resolve(process.env.CLASSIC_MOTION_OVERRIDE),contentType:'text/javascript'}));
await page.goto(origin+'/?v=iskra-motion1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
await page.evaluate(()=>{want3D=true;mapPick=0;selected=4;renderHub();});
await page.locator('#lobby [data-action="play"]:visible').first().tap();
await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>1,null,{timeout:120000});
const fixture=await page.evaluate(()=>{
 const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-4'));
 const root=scene.getTransformNodeByName('custom-hero-4'),mesh=root.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());
 const sk=mesh.skeleton;
 const target=heroes.find(h=>h.team!==side);
 const start=along(paths[1],.28);Object.assign(player,start,{cd:0,strikeEnd:0,swing:0,castUntil:0,sequence:0,personalityImpact:0,motionUntil:0,recoilUntil:0,flash:0,dashMotion:null});
 let goal;for(let k=0;k<31;k++){const p=along(paths[1],.28+.0008*k);if(D(player,p)>55&&D(player,p)<85&&lineClear(player,p)){goal=p;break}}if(!goal)throw Error('no valid target');
 Object.assign(target,goal,{hp:1000,max:1000,resp:0,shield:0,revealUntil:time+200});
 bot=()=>{};
 for(const e of heroes)if(e!==player&&e!==target){e.hp=0;e.resp=time+100;e.fallEnd=-100}
 pendingHits.length=0;minions.length=0;nextWave=time+100;for(const t of towers)t.cd=time+100;
 devInspectView('front');setCameraGoal(1.32);
 window.iskra={scene,sk,target,steps:{},last:null,mark:null};
 scene.onAfterRenderObservable.add(()=>{
  const f=window.iskra;if(!f.mark)return;
  sk.computeAbsoluteMatrices(true);
  const active=scene.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(t=>sk.bones.includes(t.target))).map(g=>[g.name,g.animatables[0]?.masterFrame]);
  f.steps[f.mark].samples.push({offset:time-f.steps[f.mark].start,active,bones:sk.bones.flatMap(b=>b.getRotationQuaternion().asArray()),hp:target.hp});
 });
 return {rigs:modernRenderer.info().riggedHeroes,rigVertices:mesh.getTotalVertices(),bones:sk.bones.map(b=>b.name),hero:player.spec.name,role:player.spec.role,model:mesh.name,dist:D(player,target),time};
});
console.log(v,'fixture',JSON.stringify(fixture));assert.equal(fixture.bones.length,17);
for(let seq=1;seq<=3;seq++){
 const q=await page.evaluate(seq=>{
  const f=window.iskra;f.mark='a'+seq;f.steps[f.mark]={samples:[],start:time,startHp:f.target.hp};
  attack(player,f.target,player.spec.dmg??37);
  const p=pendingHits.find(p=>p.a===player&&p.b===f.target);if(!p)throw Error('no scheduled hit '+seq);
  f.steps[f.mark].scheduled=[+(p.at-time).toFixed(6),p.amount,player.sequence,player.period];
  return f.steps[f.mark].start;
 },seq);
 await page.waitForFunction(q=>time>=q+.75,q,{timeout:35000});
}
await page.evaluate(()=>{
 const f=window.iskra;f.mark='hit';f.steps.hit={samples:[],start:time,startHp:player.hp,strikeTime:player.strikeEnd-time};
 const damage=player.max*.14;devMotionSpeed=.25;hit(f.target,player,damage);
 f.steps.hit.impact=player.personalityImpact;
 f.steps.hit.damage=f.steps.hit.startHp-player.hp;
});
await page.waitForFunction(()=>time>=window.iskra.steps.hit.start+.24,null,{timeout:25000});
const result=await page.evaluate(()=>window.iskra.steps);
const out={};
for(const [name,q] of Object.entries(result)){
 const g=name==='a1'?'Spell_Simple_Shoot':name==='a2'?'Spell_Double_Shoot_Loop':name==='a3'?(changed?'Spell_Simple_Shoot':'OverhandThrow'):(changed?'Hit_Chest':'Hit_Knockback');
 const selected=q.samples.filter(s=>s.active.some(x=>x[0]===g)&&s.offset>(name==='hit'?.035:.11)&&s.offset<(name==='hit'?.179:.64));
 assert.ok(selected.length>=2,JSON.stringify({name,g,count:selected.length,samples:q.samples.map(x=>[x.offset,x.active])}));
 const bp=selected[0].bones;
 out[name]={frames:selected.length,clip:g,poses:new Set(selected.map(s=>s.bones.map(x=>x.toFixed(4)).join(','))).size,travel:Math.max(...selected.map(s=>Math.hypot(...s.bones.map((x,i)=>x-bp[i])))),scheduled:q.scheduled,damage:name==='hit'?q.damage:q.startHp-q.samples.at(-1).hp,impact:q.impact,strikeTime:q.strikeTime};
}
for(const k of ['a1','a2','a3']){
 assert.equal(out[k].scheduled[0],.2);
 assert.equal(out[k].scheduled[3],.68);
 assert.equal(out[k].damage,37);
}
assert.ok(out.hit.strikeTime<0&&out.hit.impact===1);
assert.ok(Math.abs(out.hit.damage-46.2)<1e-6);
if(changed){assert.ok(out.a3.poses>=3&&out.a3.travel>.1);assert.ok(out.hit.poses>=3);}
else {assert.equal(out.a3.poses,1);assert.ok(out.a3.travel<1e-8);}
assert.deepEqual(errors,[]);
console.log(v,'PASS',JSON.stringify(out));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
