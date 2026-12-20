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
await page.evaluate(()=>{want3D=true;mapPick=0;selected=6;renderHub();});
await page.locator('#lobby [data-action="play"]:visible').first().tap();
await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>1,null,{timeout:120000});
const fixture=await page.evaluate(()=>{
 const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-6'));
 const root=scene.getTransformNodeByName('custom-hero-6'),mesh=root.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());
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
 await page.waitForFunction(end=>time>=end,q+(seq===3?1:.76),{timeout:35000});
}
await page.evaluate(()=>{
 const f=window.iskra;
 f.mark='ult'; f.steps.ult={samples:[],start:time,startHp:f.target.hp};
 player.angle=Math.atan2(f.target.y-player.y,f.target.x-player.x);
 if(!heroUltimate(player,[f.target]))throw Error('ultimate did not start');
 const hit=pendingHits.find(a=>a.a===player&&a.b===f.target&&a.ultimateCast);
 if(!hit)throw Error('ultimate did not schedule a hit');
 f.steps.ult.scheduled=[+(hit.at-time).toFixed(6),hit.amount,player.ult-time];
});
await page.waitForFunction(()=>time>=window.iskra.steps.ult.start+.58,null,{timeout:25000});
const result=await page.evaluate(()=>window.iskra.steps);
const baseline=process.argv[2]==='baseline';
const use=[
 ['a1',baseline?'Sword_Heavy_C':'Sword_Regular_B',[.19244,37,1,.68]],
 ['a2','Sword_Regular_A',[.15708,42.55,2,.68]],
 ['a3','Melee_Hook',[.41225,49.95,3,.85]],
 ['ult',baseline?'Sword_Heavy_A':'Sword_Attack',null]
];
let broken=0;
for(const [k,clip,expected] of use){
 const q=result[k], selected=q.samples.filter(x=>x.offset>.11&&x.offset<(k==='ult'?.45:.62)&&x.active.some(a=>a[0]===clip));
 const poses=new Set(selected.map(s=>s.bones.map(x=>x.toFixed(4)).join(','))).size;
 const total=+(q.startHp-q.samples.at(-1).hp).toFixed(6);
 console.log(k,JSON.stringify({clip,poses,scheduled:q.scheduled,total}));
 if(expected)assert.deepEqual(q.scheduled,expected);
 assert.ok(Math.abs(total-q.scheduled[1])<1e-6);
 if(k==='ult'){assert.equal(q.scheduled[0],.18);assert.equal(q.scheduled[1],170);assert.ok(Math.abs(q.scheduled[2]-16)<1e-8);}
 if(!baseline&&poses<3)broken++;
 if(baseline)assert.ok(['a1','ult'].includes(k)?poses===1:poses>=3);
}
assert.deepEqual(errors,[]);
assert.equal(broken,0,'one or more Guardian animations did not move');
console.log('PASS Guardian attacks');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
