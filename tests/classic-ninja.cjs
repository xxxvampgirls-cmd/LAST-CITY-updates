const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8731,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,300)));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto('http://127.0.0.1:8731/',{timeout:120000});
 await p.evaluate(()=>begin('classic',1));
 await p.waitForFunction(()=>time>1,null,{timeout:90000});
 console.log(await p.evaluate(()=>[player.name,modernRenderer.info().roninAction]));
 await p.mouse.wheel(0,-1600);await p.waitForTimeout(700);
 await p.evaluate(()=>act('pet'));
 await p.evaluate(()=>{player.max=player.hp=100000});
 for(const k of [0,1,2,3]){
  console.log('monster',await p.evaluate(k=>{
   const u=k<2?camps.find(z=>k===0?/жук|скарабей/i.test(z.name):/черепаха|энергоголем/i.test(z.name)):bosses[k-2];
   u.resp=time;u.hp=0;player.x=u.x-60;player.y=u.y;
   return u.name
  },k));
  await p.waitForTimeout(1160);
  await p.screenshot({path:'neutral-'+k+'.jpg'});
  assert.ok(await p.evaluate(k=>BABYLON.EngineStore.LastCreatedScene.transformNodes.some(n=>n.name==='jungle-'+['juk','cherepaha','lord','lord2'][k]&&n.isEnabled()),k));
 }
 await p.evaluate(()=>{const u=bosses[1];u.hp=u.max;player.x=u.x-52;player.y=u.y;player.angle=0;lockedTarget=u});
 for(let k=1;k<=3;k++){
  await p.evaluate(k=>{player.cd=0;player.combo=k-1;player.comboAt=time;player.comboTarget=bosses[1];attack(player,bosses[1],4)},k);
  await p.waitForTimeout([0,192,525,648][k]);
  const strike=await p.evaluate(()=>[player.motion,modernRenderer.info().roninAction,BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName('Kitsune • crescent')?.metadata]);
  console.log('attack',strike);
  assert.equal(strike[1],['','Sword_Attack_Standing','Sword_Heavy_A','Sword_Heavy_C'][k]);
  assert.ok(strike[2].gap<.025);
  await p.screenshot({path:'combo-'+k+'.jpg'});
  await p.waitForTimeout(570);
 }
 for(const key of ['b','v','q','x','r']){
 await p.evaluate(key=>{
  clearAttack();player.cd=player.ult=player.dodgeCD=player.blockCD=0;
  if(key==='x'){const u=bosses[1];u.hp=u.max;player.x=u.x-56;player.y=u.y;lockedTarget=u}
 },key);
 await p.waitForFunction(()=>!(player.motionUntil>time),null,{timeout:5000});
 await p.keyboard.press(key);await p.waitForTimeout(130);
 const sample=await p.evaluate(()=>[player.motion,modernRenderer.info().roninAction,BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName('Kitsune • crescent')?.metadata]);
 console.log(key,sample);
 assert.equal(sample[1],{b:'Sword_Block',v:'Dodge_Left',q:'Roll',x:'Sword_GroundPound_RM',r:'Sword_Heavy_D'}[key]);
 assert.ok(sample[2].gap<.025);
 await p.waitForTimeout(900)
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
