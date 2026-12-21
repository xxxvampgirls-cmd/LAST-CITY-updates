/* Core Lord state uses the live Classic combat/respawn code; captures test actual HUD inputs and layout. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'), shots=process.env.CLASSIC_LORD_SHOTS;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.jpeg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try {
  for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]) {
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.route('https://**/*',r=>r.abort());
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof classicHUD?.tick==='function');
   // Use the actual 2D render/input UI to avoid unrelated cloud GPU limits.
   await page.evaluate(()=>{want3D=false;});
   await page.locator('#lobby [data-action="play"]').click();
   const allowPortrait=page.locator('#portraitPlay');
   if(width<height){assert.ok(await allowPortrait.isVisible(),'portrait prompt must be visible');await allowPortrait.click();}
   const goal=page.locator('#lcLordObjective');
   await goal.waitFor({state:'visible',timeout:4000});
   const read=()=>goal.innerText();
   const stageGrab=()=>page.evaluate(()=>({time,goal:{...cameraFocus},pos:[player.x,player.y],route:route.length,view:cameraFree}));
   async function see(state,re) {
    await page.waitForFunction(({state,source})=>{const e=document.getElementById('lcLordObjective');return e.dataset.state===state&&new RegExp(source).test(e.innerText);},{state,source:re.source});
    assert.match(await read(),re);
   }
   await see('waiting',/Лорд через/);
   assert.match(await read(),/Осадная волна за захват/);
   // Objective camera behavior is checked after the opening owns the camera.
   await page.evaluate(()=>{for(let i=0;i<601&&typeof kickoffActive==='function'&&kickoffActive();i++)update(1/60);});
   const before=await stageGrab();
   if(touch)await goal.tap();else await goal.focus(),await page.keyboard.press('Enter');
   const focus=await stageGrab();
   assert.equal(focus.view,true);assert.deepEqual(focus.pos,before.pos);assert.equal(focus.route,before.route);
   assert.deepEqual(await page.evaluate(()=>[cameraFocus.x,cameraFocus.y]),await page.evaluate(()=>[bosses[0].home?.x??bosses[0].x,bosses[0].home?.y??bosses[0].y]));
   await page.evaluate(()=>{time=bosses[0].resp-.05;update(.06);});
   await see('available',/Лорд на арене/);
   assert.match(await read(),/Захватите с союзниками/);
   const cap=async ally=>page.evaluate(ally=>{
    const z=bosses[0],winner=heroes.find(h=>h.team===(ally?side:1-side));const at=time;
    const born=minions.length,gold=loot.length,xp=winner.xp;hit(winner,z,z.hp+1);
    const siege=minions.at(-1);
    if(minions.length!==born+1||siege.kind!=='siege'||siege.hp!==800||siege.lane!==1||z.resp!==at+75||winner.xp!==xp+200||loot.slice(gold).reduce((sum,c)=>sum+c.value,0)!==200)throw Error('Lord native capture mechanics changed');
    return {team:siege.team,x:siege.x,y:siege.y};
   },ally);
   const allySiege=await cap(true);
   await see('ally',/Союзная осада/);
   assert.match(await read(),/Сопровождайте по центру/);
   if(touch)await goal.tap();else await goal.click();
   const siegeFocus=await stageGrab();
   assert.ok(Math.hypot(allySiege.x-siegeFocus.goal.x,allySiege.y-siegeFocus.goal.y)<45);
   const dims=await page.evaluate(()=>{const el=document.getElementById('lcLordObjective'),r=el.getBoundingClientRect(),edge=document.getElementById('edgeControls').getBoundingClientRect(),skill=document.querySelector('.skills').getBoundingClientRect(),hero=document.getElementById('lcHero').getBoundingClientRect(),center=[innerWidth/2,innerHeight/2];
     const overlaps=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;
     return {w:r.width,h:r.height,flow:el.scrollWidth<=el.clientWidth,screen:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,edge:overlaps(r,edge),skill:overlaps(r,skill),hero:overlaps(r,hero),center:r.left<center[0]&&r.right>center[0]&&r.top<center[1]&&r.bottom>center[1]};});
   assert.ok(dims.h>=44&&dims.w<=Math.min(width*.47,190)&&dims.flow&&dims.screen&&!dims.edge&&!dims.skill&&!dims.hero&&!dims.center,JSON.stringify(dims));
   if(shots)await page.screenshot({path:path.join(shots,'lord-ally-'+width+'.jpg'),type:'jpeg'});
   await page.evaluate(()=>{const siege=minions.find(m=>m.kind==='siege'&&m.team===side);hit(heroes.find(h=>h.team!==side),siege,siege.hp+1);});
   await see('waiting',/Лорд через/);
   await page.evaluate(()=>{time=bosses[0].resp-.05;update(.06);});
   await see('available',/Лорд на арене/);
   await cap(false);
   await see('enemy',/Вражеская осада/);
   assert.match(await read(),/Защитите центр/);
   // An ally appears only after the coordination system confirms an actual assignment.
   await page.evaluate(()=>{window.currentLordDefender=team=>team===side?{spec:{name:'Хранитель леса'}}:null;});
   await goal.locator('#lcLordDetail').getByText('Хранитель леса · перехват',{exact:true}).waitFor({timeout:3500});
   assert.match(await goal.getAttribute('aria-label'),/Хранитель леса · перехват/);
   await page.evaluate(()=>{window.currentLordDefender=()=>null;});
   await goal.locator('#lcLordDetail').getByText('Защитите центр',{exact:true}).waitFor({timeout:3500});
   await page.evaluate(()=>{over=true;finish(false);});
   assert.match(await page.locator('#result').innerText(),/Захваты Лорда: 1 у нас · 1 у соперника/);
   await goal.waitFor({state:'hidden',timeout:3500});
   assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' objective views, native capture, viewport and result checked');
   await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
