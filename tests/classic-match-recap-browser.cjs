/* Enter through Classic lobby; finish fixtures call actual hit, tower shields, base and reward paths. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),shots=process.env.CLASSIC_RECAP_SHOTS;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const fixture of [{width:1280,height:720,win:true},{width:844,height:390,win:false},{width:390,height:844,win:false},{width:320,height:568,win:true,challenge:true},{width:320,height:568,win:false,challenge:true}]){
   const {width,height,win,challenge}=fixture,touch=width<1000;
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch}),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));await page.route('https://**/*',r=>r.abort());
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{want3D=false;});
   if(challenge){
    await page.locator('#lobby [data-page="challenge"]:visible').first().click();
    await page.locator('#lobby [data-tier="1"]').first().click();
   }else await page.locator('#lobby [data-action="play"]').click();
   if(width<height)await page.locator('#portraitPlay').click();
   const actual=await page.evaluate(({win,challenge})=>{
    const ally=heroes.find(h=>h.team===side),enemy=heroes.find(h=>h.team!==side);
    const winner=win?ally:enemy,loser=win?enemy:ally,home=bases[loser.team],coins=profile.coins,eggs=profile.eggs;
    const lord=bosses.find(b=>b.kind==='lord');
    // Jump to the recap scenario only after simulating the actual pre-match phase.
    for(let i=0;i<601&&typeof kickoffActive==='function'&&kickoffActive();i++)update(1/60);
    time=lord.resp-.06;update(.07);
    if(challenge){
     if(win)hit(ally,lord,lord.hp+100);
     else {time=299.99;update(.05);}
    }
    else {
     hit(loser,lord,lord.hp+100);
     hit(winner,home,home.hp+100);
     if(home.hp!==home.max)throw Error('unopened base protection changed');
     for(const t of towers.filter(t=>t.team===loser.team&&t.lane===(win?1:2)).sort((a,b)=>b.rank-a.rank))hit(winner,t,t.hp+100);
     hit(loser,towers.find(t=>t.team===winner.team&&t.rank===2),10000);
     hit(winner,home,home.hp+100);
    }
    return {over,settled,mode,baseHp:home.hp,reward:profile.coins-coins,egg:profile.eggs-eggs};
   },fixture);
   assert.ok(actual.over&&actual.settled);
   assert.equal(actual.mode,challenge?'challenge':'classic');
   assert.equal(actual.baseHp,challenge?1900:0);
   assert.equal(actual.reward,win?150:45);
   assert.equal(actual.egg,challenge&&win?1:0);
   const result=page.locator('#result'),recap=result.getByRole('region',{name:'Ключевые цели'});
   await recap.waitFor({state:'visible',timeout:4000});
   const text=await recap.innerText();
   assert.match(text,challenge?/Разрушено башен: мы 0 · соперник 0/:win?/Разрушено башен: мы 3 · соперник 1/:/Разрушено башен: мы 1 · соперник 3/);
   assert.match(text,challenge&&!win?/Захваты Лорда: 0 у нас · 0 у соперника/:(challenge||!win)?/Захваты Лорда: 1 у нас · 0 у соперника/:/Захваты Лорда: 0 у нас · 1 у соперника/);
   assert.match(text,challenge?(win?/Испытание выполнено: Лорд захвачен/:/Испытание не выполнено/):win?/по средней линии/:/нижнюю линию/);
   assert.equal(await recap.getByText('На следующий матч',{exact:true}).count(),1);
   assert.match(await result.innerText(),win?/ПОБЕДА/:/ПОРАЖЕНИЕ/);
   if(challenge)assert.equal((await result.innerText()).includes('печать наследия'),win);
   for(const label of ['В ЛОББИ','Повторить']){
    const button=result.getByRole('button',{name:label,exact:true});
    assert.ok(await button.isVisible());
    const pos=await button.boundingBox();
    assert.ok(pos.x>=0&&pos.y>=0&&pos.x+pos.width<=width&&pos.y+pos.height<=height);
   }
   const overflows=await recap.evaluate(el=>el.scrollWidth>el.clientWidth);assert.equal(overflows,false);
   if(shots)await page.screenshot({path:path.join(shots,'recap-'+width+'x'+height+(challenge?(win?'-challenge-win':'-challenge-loss'):'')+'.jpg'),type:'jpeg'});
   if(touch)await result.getByRole('button',{name:'В ЛОББИ',exact:true}).tap();
   else await result.getByRole('button',{name:'В ЛОББИ',exact:true}).click();
   await page.locator('#lobby').waitFor({state:'visible'}); assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' '+(challenge?'challenge':(win?'win':'loss'))+' result, objectives, CTA and original reward verified');await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
