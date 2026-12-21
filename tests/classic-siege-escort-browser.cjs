/* Real Classic lobby, native capture, bot movement, objective card and withdrawal on both sides. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.env.CLASSIC_TEST_ROOT||path.join(__dirname,'../arena')),shots=process.env.CLASSIC_ESCORT_SHOTS;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const team of [0,1]){
   const p=await browser.newPage({viewport:{width:team?390:844,height:team?844:390},isMobile:true,hasTouch:true}),issues=[];
   p.on('pageerror',e=>issues.push(String(e)));
   await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
   await p.route('https://**/*',r=>r.abort());
   await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await p.locator('#lobby [data-hero="'+(team*5)+'"][title]').first().click();
   await p.locator('#lobby [data-action="play"]').tap();
   if(team)await p.locator('#portraitPlay').tap();
   const out=await p.evaluate(async ({team,baseline,shot})=>{
    if(!inMatch||side!==team||heroes.length!==10)throw Error('expected actual Classic lobby launch');
    want3D=false;devBots=true;
    const enemy=heroes.find(h=>h.team!==team);
    for(const h of heroes.filter(h=>h.team!==team)){h.hp=0;h.resp=Infinity;}

    const lord=bosses[0],path=paths[1],dir=team?-1:1,span=pathlen(path);
    // This fixture starts mid-match; fast-forward the real opening without wall-clock waits.
    for(let i=0;i<601&&typeof kickoffActive==='function'&&kickoffActive();i++)update(1/60);
    time=lord.resp-.05;update(.06);hit(player,lord,lord.hp+10);
    nextWave=Infinity;minions=minions.filter(m=>m===lordSiege);
    const siege=lordSiege,mids=heroes.filter(h=>h.team===team&&h.lane===1&&h!==player),flanks=heroes.filter(h=>h.team===team&&h.lane!==1&&h!==player);
    const tick=(n=1)=>{for(let i=0;i<n;i++){update(.04);for(const h of [...mids,...flanks])bot(h,.04);}};
    const duty=h=>h.aiPlan?.duty==='escort-siege';
    tick();const spawnDuty=mids.some(duty);
    const fraction=team?.63:.37;
    const at=back=>nearestFree(along(path,fraction-dir*back/span));
    Object.assign(siege,at(0),{f:fraction,cd:99,speed:0});combatIndex=null;
    mids.forEach((h,i)=>Object.assign(h,at(i?232:180),{hp:h.max,aiPlan:null,aiNext:0,aiHeal:false,navPath:null,avoidUntil:0}));
    const start=mids.map(h=>D(h,siege));
    tick(9);
    const escort=mids.find(duty),plain=flanks.some(duty);
    if(shot){resizeGame();cameraFree=true;cameraFocus={x:siege.x,y:siege.y};cam={...cameraFocus};draw();}
    if(baseline){await new Promise(r=>setTimeout(r,80));classicHUD.tick();
      return {baseline,spawnDuty,plain,detail:$('lcLordDetail').textContent};}
    if(!escort)throw Error('a healthy central ally must actually take the escort plan');
    await new Promise(r=>setTimeout(r,80));classicHUD.tick();
    const detail=$('lcLordDetail').textContent,initial=closestF(escort,path);
    if(shot)return {detail,escort:escort.spec.name};
    tick(24);
    const movement=dir*(closestF(escort,path)-initial)*span,behind=dir*(fraction-closestF(escort,path))*span;
    // A nearby attacker takes a real scheduled basic strike; the guard doesn't swap away mid-swing.
    const candidates=[16,30,44,60,75].flatMap(r=>Array.from({length:16},(_,i)=>({x:escort.x+r*Math.cos(i*Math.PI/8),y:escort.y+r*Math.sin(i*Math.PI/8)})));
    const point=candidates.find(z=>D(z,escort)>heroRadius(escort)+heroRadius(enemy)+3&&D(z,siege)<134&&D(z,escort)<escort.spec.range*.81&&free(z.x,z.y,heroRadius(enemy))&&lineClear(escort,z));
    if(!point)throw Error('no clear battle position for fixture');
    Object.assign(enemy,point,{hp:enemy.max,revealUntil:time+9});escort.cd=0;combatIndex=null;
    let contacts=0;
    const raw=hit;hit=function(a,b,...rest){const hp=b.hp;raw(a,b,...rest);if(a===escort&&b===enemy&&b.hp<hp)contacts++;};
    tick(29);hit=raw;
    enemy.hp=0;enemy.resp=Infinity;combatIndex=null;
    escort.hp=escort.max*.24;
    tick(14);
    const next=mids.find(duty);
    siege.hp=0;tick(2);await new Promise(r=>setTimeout(r,80));classicHUD.tick();
    return {spawnDuty,start,plain,detail,movement,behind,contacts,mids:mids.map(h=>({name:h.spec.name,gap:D(h,siege),plan:h.aiPlan?.type})),escort:escort.spec.name,next:next?.spec.name,cleared:mids.every(h=>!duty(h)),title:$('lcLordTitle').textContent,captures:lordCaptures[team]};
   },{team,baseline:Boolean(process.env.CLASSIC_ESCORT_BASELINE),shot:Boolean(shots)});
   if(shots){assert.equal(out.detail,out.baseline?'Сопровождайте по центру':out.escort+' · прикрытие');
    await p.screenshot({path:path.join(shots,(out.baseline?'before':'after')+'-'+team+'.png')});
    await p.close();continue;}

   assert.equal(out.spawnDuty,false);assert.equal(out.plain,false);assert.equal(out.detail,out.escort+' · прикрытие');
   assert.ok(out.movement>25&&out.behind>46,JSON.stringify(out));
   assert.ok(out.contacts>0,JSON.stringify(out));assert.ok(out.next&&out.next!==out.escort,JSON.stringify(out));assert.ok(out.cleared);assert.match(out.title,/^Лорд через/);
   assert.equal(out.captures,1);assert.deepEqual(issues,[]);
   console.log(team,JSON.stringify(out));await p.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
