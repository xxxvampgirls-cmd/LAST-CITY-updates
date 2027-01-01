const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const base='69f023828876137831f70cc7e091e19096751154',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:16*1024*1024}),old=git('show',base+':arena/index.html'),current=fs.readFileSync(path.join(root,'index.html'));
assert.equal(hash(old),'548a5cd42ea86a329f9e1d2014734ee0aa6c5c7d41aeeb59b1921963744ca439');
assert.equal(hash(current),'7e8c149c037de5e0fe73ca79b29d76a6fc0a16f8f8cd2c629f354dbabcbf5fef');
assert.equal(git('diff','--name-only',base,'--','arena').toString().trim(),'arena/index.html');
if(process.argv.includes('--verify-routes')){console.log('exact UI A/B source preflight only');process.exit(0)}
fs.mkdirSync(out,{recursive:true});const results=[];
const media=/\.(mp3|ogg|wav|mp4|webm|aac|flac|opus)(?:\?|$)/i;
(async()=>{const {chromium}=require('playwright-core');const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{for(const [w,h,lang] of [[832,384,'ru'],[667,375,'ru'],[915,412,'en']])for(const id of ['A','B']){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(lang=>{requestAnimationFrame=()=>1;cancelAnimationFrame=()=>{};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('classic.language.v1',lang)},lang);
 await p.route('**/*',r=>{const u=new URL(r.request().url()),n=u.pathname==='/'?'index.html':u.pathname.slice(1),f=path.join(root,n);if(media.test(u.href))return r.abort();if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({...n==='index.html'&&id==='A'?{body:old}:{path:f},contentType:n.endsWith('.html')?'text/html;charset=utf-8':n.endsWith('.js')||n.endsWith('.mjs')?'text/javascript':n.endsWith('.css')?'text/css':'application/octet-stream'});return r.fulfill({status:404,body:''})});
 await p.goto('https://last-city-classic.pages.dev/?gpu=0&productionPreview=1&nextControls=1&phase3=1&phase4=1&phase5=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.LAST_CITY_TEST);
 await p.evaluate(()=>{want3D=false;selected=3;mapPick=0;begin('classic',1,false,true);while(kickoffActive())update(1/60);time=100;player.lv=5;player.xp=280;player.gold=199;returnCamera();paused=false;rotateBlocked=false;nextHudUpdate=0;draw();syncQuickProgress()});
 await p.locator('#classicQuickEvolution').tap();
 const got=await p.evaluate(()=>{const rec=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};const p=$('quickBranches'),pr=rec(p),rect={left:innerWidth*.5-Math.min(50,innerWidth*.08),right:innerWidth*.5+Math.min(50,innerWidth*.08),top:innerHeight*.5-Math.min(48,innerHeight*.14),bottom:innerHeight*.5+Math.min(48,innerHeight*.14)};const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return {rail:p.classList.contains('compact-rail'),pr,center:overlap(pr,rect),hud:['lcStatus','classicQuickOffer','classicQuickEvolution','stick','combatUtility','quickShop','lcHero','lcCartography','lcScores','petBattleHud','cameraControls','lcCompass','lcFlip'].map(k=>({id:k,rect:$(k)&&!$(k).hidden?rec($(k)):null,area:$(k)&&!$(k).hidden?overlap(pr,rec($(k))):0})),rows:[...p.querySelectorAll('button')].map(b=>{const r=rec(b);return {name:b.textContent,contained:r.bottom<=pr.bottom+1&&r.right<=pr.right+1,topmost:b.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)),height:r.height}}),shopHidden:$('shop').hidden,scroll:[p.scrollHeight,p.clientHeight]}});
 const row={w,h,lang,version:id,...got};results.push(row);console.log(JSON.stringify(row));
 const frame=await p.screenshot({path:out+'/'+id+'-'+w+'-'+lang+'.png'});row.sha256=hash(frame);
 assert.equal(got.rows.length,4);assert.equal(got.shopHidden,true);
 if(id==='B'){
  const a=results.at(-2);
  assert.ok(got.center<=a.center,'must not obscure more combat than exact A');
  assert.ok(got.hud.every(q=>q.area===0),'must not obstruct actual combat controls');
  assert.equal(got.center,0,'clear central battlefield at each actual viewport');assert.ok(got.rows.every(r=>r.height>=44&&r.contained&&r.topmost),'all four choices retain touch size, visibility and reach');
  for(const b of await p.locator('#quickBranches button').all()){
   await b.scrollIntoViewIfNeeded();assert.equal(await b.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))}),true);
  }
 }
 const before=await p.evaluate(()=>({gold:player.gold,coins:profile.coins,ult:player.ult}));
 await p.locator('#quickBranches button:nth-of-type(4)').tap();
 const after=await p.evaluate(()=>({gold:player.gold,coins:profile.coins,ult:player.ult,pick:player.heroEvolution,hidden:$('shop').hidden}));
 assert.deepEqual(after,{...before,pick:'signature',hidden:true});assert.deepEqual(errors,[]);
 await p.close();
 }
}finally{fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({scope:'Real game HUD 2D browser, fixture-supplied level/gold; actual trusted upgrade input, no native FPS or release claim',base,indexSHA:hash(current),results},null,2));await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

