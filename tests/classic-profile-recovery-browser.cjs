const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/';
  for(const variant of ['noPets','noLevels','wrongTypes','valid']){
   const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://**/*',r=>r.abort());
   await p.addInitScript(({variant})=>{
    if(sessionStorage.getItem('profileSeeded'))return;
    sessionStorage.setItem('profileSeeded','1');
    const value={hero:1,map:2,coins:924,eggs:3,matches:12,wins:7,spell:'shield',challenge:3,tutorial:'complete',companions:{1:'smile',2:'polar'},pets:{1:2},levels:{1:3}};
    if(variant==='noPets')value.pets=null;
    if(variant==='noLevels')value.levels=null;
    if(variant==='wrongTypes'){value.levels='damaged';value.pets={1:2,2:'broken',9:8};}
    localStorage.setItem('last-city-profile-v03',JSON.stringify(value));
    localStorage.setItem('last-city.classic.render-mode','2D');
   },{variant});
   await p.goto(url,{waitUntil:'domcontentloaded'});
   assert.deepEqual(errors,[],variant+' must boot');
   const durable=()=>p.evaluate(()=>({coins:profile.coins,eggs:profile.eggs,wins:profile.wins,matches:profile.matches,pets:profile.pets,levels:profile.levels,hero:selected,map:mapPick,spell:profile.spell,challenge:profile.challenge,tutorial:profile.tutorial,equipped:companionFor(selected).id,otherPet:companionFor(2).id,want3D}));
   const expected={coins:924,eggs:3,wins:7,matches:12,
    pets:variant==='noPets'?{}:variant==='wrongTypes'?{1:2,9:8}:{1:2},
    levels:variant==='noLevels'||variant==='wrongTypes'?{}:{1:3},
    hero:1,map:2,spell:'shield',challenge:3,tutorial:'complete',equipped:'smile',otherPet:'polar',want3D:false};
   assert.deepEqual(await durable(),expected,variant);
   if(variant!=='valid'){
    // Load never overwrites storage. An ordinary map change saves recovered fields with intact siblings.
    const raw=await p.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')));
    if(variant==='noPets')assert.equal(raw.pets,null);
    if(variant==='noLevels')assert.equal(raw.levels,null);
    if(variant==='wrongTypes')assert.equal(raw.levels,'damaged');
    await p.locator('#lobby [data-map="0"]:visible').first().click();
    assert.deepEqual(await durable(),{...expected,map:0});
    await p.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await durable(),{...expected,map:0});
    assert.deepEqual(errors,[]);
    console.log(variant,'recovered, ordinary selection persisted all valid sibling fields');
    await p.close();continue;
   }
   await p.locator('#lobby [data-action=play]').click();
   await p.locator('#quickShop').click();
   await p.evaluate(()=>{player.gold=150});
   await p.waitForFunction(()=>document.querySelector('#shop [data-buy="1"]').getAttribute('aria-disabled')==='false');
   await p.locator('#shop [data-buy="1"]').click();
   const inspect=async()=>p.evaluate(()=>({inMatch,shopHidden:$('shop').hidden,opener:$('quickShop').getAttribute('aria-expanded'),inventory:inventory.length,coins:profile.coins,eggs:profile.eggs,wins:profile.wins,matches:profile.matches,pets:profile.pets,levels:profile.levels,hero:selected,map:mapPick,spell:profile.spell,challenge:profile.challenge,tutorial:profile.tutorial,equipped:companionFor(selected).id,otherPet:companionFor(2).id,want3D}));
   let before=await inspect();
   await p.reload({waitUntil:'domcontentloaded'});
   let after=await inspect();
   await p.locator('#lobby [data-action=play]').click();
   let next=await inspect();
   assert.deepEqual(before,{...expected,inMatch:true,shopHidden:false,opener:'true',inventory:1});
   assert.deepEqual(after,{...expected,inMatch:false,shopHidden:true,opener:'false',inventory:0});
   assert.deepEqual(next,{...expected,inMatch:true,shopHidden:true,opener:'false',inventory:0});
   assert.equal(await p.evaluate(()=>player.gold),0);assert.deepEqual(errors,[]);
   console.log('valid profile kept after hard reload from open shop; unfinished match/shop state cleared');
   await p.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
