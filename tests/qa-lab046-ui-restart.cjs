// Independent QA: real UI restart twice; NOT EXECUTED at authoring.
 // Base c1063d91b716e3f0066a57406624763745ae5bac; owner QA only, no runtime changes.
 // Run from this branch with installed playwright-core and Chromium:
 // node tests/qa-lab046-ui-restart.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const base='c1063d91b716e3f0066a57406624763745ae5bac',root=path.resolve(__dirname,'../arena');
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',base),base);
assert.equal(git('diff','--name-only',base,'--','.'),'','candidate arena must match exact base');
assert.equal(git('ls-files','--others','--exclude-standard','--','.'),'','untracked arena files');
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',wasm:'application/wasm'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(f).slice(1)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const errors=[],pending=new Set();
 p.on('pageerror',e=>errors.push('page: '+e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 const local=r=>r.url().startsWith(origin+'/');
 p.on('request',r=>{if(local(r))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(local(r))errors.push('request: '+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())});
 const response=await p.goto(origin+'/?nature2=1',{timeout:90000});
 assert.equal(crypto.createHash('sha256').update(await response.body()).digest('hex'),crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex'));
 const skip=p.locator('#skipIntro');if(await skip.isVisible())await skip.click();
 await p.locator('#lobby [data-action="play"]:visible').first().click({timeout:30000});
 let previous=null;
 for(let cycle=0;cycle<3;cycle++){
 const started=Date.now();
 if(cycle){await p.locator('#quickMenu').click();await p.locator('#start').click();}
 // Same 30s readiness deadline for restart as existing gate; no timeout relaxation.
 await p.waitForFunction(prev=>{
 const a=window.LAST_CITY_TEST;if(!a)return false;
 const s=a.state(),v=a.performance();
 return !v.assetLoading&&!v.babylonFailed&&v.backend==='babylon'&&v.stats?.riggedHeroes===10&&s.heroes.length===10&&s.time>.25&&!document.getElementById('artScene').hidden&&(prev===null||v.preparedSerial!==prev);
 },previous,{timeout:cycle?30000:90000});
 const state=await p.evaluate(()=>({serial:LAST_CITY_TEST.performance().preparedSerial,time:LAST_CITY_TEST.state().time,map:LAST_CITY_TEST.state().map,rigs:LAST_CITY_TEST.performance().stats.riggedHeroes}));
 previous=state.serial;
 assert.match(state.map,/сакур|sakura/i);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({base,cycle,ms:Date.now()-started,...state,pending:[...pending].map(r=>r.url())}));
 assert.equal(pending.size,0,'first-party resources still pending at readiness');
 await p.screenshot({path:'qa-lab046-cycle-'+cycle+'.png'});
 }
 console.log('PASS: initial load + two UI restarts');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
