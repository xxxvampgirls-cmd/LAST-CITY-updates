const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const v=process.argv[2]||'live', changed=v!=='baseline',origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
const page=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
if(process.env.CLASSIC_MOTION_OVERRIDE)await page.route(origin+'/classic-motion.mjs?*',r=>r.fulfill({path:path.resolve(process.env.CLASSIC_MOTION_OVERRIDE),contentType:'text/javascript'}));
await page.goto(origin+'/?v=guardian-motion1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
await page.evaluate(()=>{want3D=true;mapPick=0;selected=8;renderHub();});
await page.locator('#lobby [data-action="play"]:visible').first().tap();
await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>1,null,{timeout:120000});

await page.evaluate(()=>{
 bot=()=>{};pendingHits.length=0;minions.length=0;nextWave=time+100;for(const t of towers)t.cd=time+100;
 devMotionSpeed=.35;
});
const rows=[];
for(let id=1;id<10;id++){
 const started=await page.evaluate(id=>{
  if(!devSwitchHero(id,true))throw Error('no player '+id);
  const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-'+id));
  const root=scene?.getTransformNodeByName('custom-hero-'+id),mesh=root?.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());
  if(!mesh)throw Error('no rig '+id);
  const sk=mesh.skeleton,start=along(paths[1],.34), hp=1000;
  Object.assign(player,start,{hp,max:hp,shield:0,cd:0,strikeEnd:0,swing:0,castUntil:0,sequence:0,personalityImpact:0,motionUntil:0,recoilUntil:0,flash:0,dashMotion:null});
  const other=heroes.find(h=>h.team!==player.team);
  hit(other,player,140);
  window.castProbe={id,name:player.spec.name,sk,scene,start:time,damage:hp-player.hp,impact:player.personalityImpact,log:[]};
  const f=window.castProbe;
  scene.onAfterRenderObservable.addOnce(()=>f.after=time);
  f.obs=scene.onAfterRenderObservable.add(()=>{
   const active=f.scene.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(t=>f.sk.bones.includes(t.target))&&g.name.startsWith('Hit_'));
   f.log.push({offset:time-f.start,active:active.map(g=>g.name)});
  });
  return f.start;
 },id);
 await page.waitForFunction(t=>time>=t+.28,started,{timeout:30000});
 const row=await page.evaluate(()=>{
  const f=window.castProbe;f.scene.onAfterRenderObservable.remove(f.obs);
  const names=[...new Set(f.log.flatMap(e=>e.active))];
  const tracks=f.scene.animationGroups.filter(g=>names.includes(g.name)&&g.targetedAnimations.some(t=>f.sk.bones.includes(t.target))).map(g=>({name:g.name,movingBones:g.targetedAnimations.filter(t=>f.sk.bones.includes(t.target)&&t.animation.targetProperty==='rotationQuaternion'&&new Set(t.animation.getKeys().map(k=>k.value.asArray().map(x=>x.toFixed(4)).join(','))).size>1).length}));
  return {id:f.id,name:f.name,damage:f.damage,impact:f.impact,tracks};
 });
 rows.push(row);console.log(JSON.stringify(row));
}
assert.deepEqual(errors,[]);
assert.equal(rows.length,9);
assert.ok(rows.every(r=>r.damage===140&&r.impact===1&&r.tracks.length>0));
const frozen=rows.filter(r=>r.tracks.every(t=>t.movingBones===0)).map(r=>r.id);
console.log('static reactions:',JSON.stringify(frozen));
assert.deepEqual(frozen,[]);
console.log('PASS Classic runtime roster recoil');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
