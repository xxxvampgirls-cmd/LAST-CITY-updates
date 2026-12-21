/* Native Lord capture and siege in Classic's usual page. Fixture positions are deterministic. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.env.CLASSIC_TEST_ROOT||path.join(__dirname,'../arena'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const team of [0,1]){
   const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),issues=[];
   p.on('pageerror',e=>issues.push(String(e)));
   await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
   await p.route('https://**/*',r=>r.abort());
   await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await p.locator('#lobby [data-hero="'+(team*5)+'"][title]').first().click();
   await p.locator('#lobby [data-action="play"]').tap();
   const out=await p.evaluate(async ({team,baseline})=>{
    if(!inMatch||side!==team||heroes.length!==10)throw Error('normal lobby did not enter the requested 5×5 side');
    want3D=false;devBots=true;
    const worldLen=pathlen(paths[1]),dir=team?-1:1;
    const mid=towers.find(t=>t.team===team&&t.lane===1&&t.rank===2);
    const midF=closestF(mid,paths[1]),lord=bosses[0],enemy=heroes.find(h=>h.team!==team);
    let hasDuty=()=>typeof currentLordDefender==='function'?currentLordDefender(team):null;
    // This fixture starts mid-match; fast-forward the real opening without wall-clock waits.
    for(let i=0;i<601&&typeof kickoffActive==='function'&&kickoffActive();i++)update(1/60);
    time=lord.resp-.05;update(.06);
    hit(enemy,lord,lord.hp+10);
    const siege=lordSiege, start={hp:siege.hp,resp:Math.round(lord.resp-time),captures:lordCaptures[enemy.team]};
    const mids=heroes.filter(h=>h.team===team&&h.lane===1&&h!==player),flanks=heroes.filter(h=>h.team===team&&h.lane!==1&&h!==player);
    const sample=(dest,close=false)=>{
      const focus=closestF(dest,paths[1]);
      const f=focus-dir*(close?95:490)/worldLen;
      const a=along(paths[1],f),pos=[a,...[-1,1].flatMap(sign=>[16,30,48,62].map(offset=>({x:a.x+offset*sign,y:a.y+offset*sign})))];
      return pos.filter(q=>free(q.x,q.y,18)).sort((a,b)=>D(a,dest)-D(b,dest));
    };
    function pressure(offset){
      const f=midF+dir*offset/worldLen,spot=along(paths[1],f);
      Object.assign(siege,spot,{f,cd:0});combatIndex=null;return spot;
    }
    function drive(n=1){for(let i=0;i<n;i++){update(.04);for(const h of mids.concat(flanks))bot(h,.04);}}
    function attempts(){return mids.concat(flanks).filter(h=>h.aiPlan?.target===siege);}
    function answer(){return attempts().map(h=>({name:h.spec.name,id:h.i,lane:h.lane,duty:h.aiPlan.duty||null,range:Math.round(D(h,siege))}));}
    const spot=pressure(208),options=sample(spot).filter(q=>D(q,spot)>435&&D(q,spot)<560);
    const p1=options[0],p2=options.find(q=>D(q,p1)>31);
    if(mids.length!==2||!p1||!p2)throw Error('mid fixture did not find two legal bot positions');
    mids.forEach((h,i)=>Object.assign(h,i?p2:p1,{hp:h.max,aiPlan:null,aiNext:0,flash:0}));
    for(const h of flanks)Object.assign(h,{aiPlan:null,aiNext:0});
    const initialRanges=mids.map(h=>Math.round(D(h,siege)));
    drive(1);
    const first=answer(),defender=hasDuty();
    if(baseline)return {start,initialRanges,first};
    if(!defender)throw Error('one healthy mid bot should take a real siege-defense plan: '+JSON.stringify(first));
    await new Promise(r=>setTimeout(r,80));classicHUD.tick();
    const firstCaption=$('lcLordDetail').textContent;
    const defended=defender.i;
    defender.hp=defender.max*.2;
    // Clear stale existing plans only by real planner expiry as the guard hands off.
    drive(12);
    const replacement=hasDuty(),second=answer();
    if(!replacement||replacement===defender)throw Error('triage did not hand off to the other healthy mid bot: '+JSON.stringify(second));
    await new Promise(r=>setTimeout(r,80));classicHUD.tick();
    const nextCaption=$('lcLordDetail').textContent;
    const hpBefore=mid.hp,artillery=[];
    const rawHit=hit;hit=function(a,b,...rest){const prior=b.hp;rawHit(a,b,...rest);if(a===siege&&b===mid&&b.hp<prior)artillery.push(prior-b.hp);};
    pressure(55);
    if(!lineClear(siege,mid))throw Error('native open artillery fixture needs a clear path');
    attack(siege,mid,80);
    for(let i=0;i<25;i++)update(.04);
    const towerDamage=hpBefore-mid.hp;hit=rawHit;
    hit(player,siege,siege.hp+100);drive(2);
    await new Promise(r=>setTimeout(r,80));classicHUD.tick();
    return {start,initialRanges,first,second,defended,replacement:replacement.i,replacementName:replacement.spec.name,towerDamage,artillery,firstCaption,nextCaption,clearedCaption:$('lcLordDetail').textContent,cleared:!hasDuty()&&!attempts().some(x=>x.aiPlan?.duty)};
   },{team,baseline:Boolean(process.env.CLASSIC_SIEGE_BASELINE)});
   assert.equal(out.start.hp,800);assert.equal(out.start.resp,75);assert.equal(out.start.captures,1);
   assert.ok(out.initialRanges.every(d=>d>420));
   if(process.env.CLASSIC_SIEGE_BASELINE)assert.deepEqual(out.first,[]);
   else {assert.equal(out.first.length,1);assert.equal(out.first[0].duty,'defend-siege');assert.equal(out.first[0].lane,1);
    assert.notEqual(out.replacement,out.defended);assert.ok(out.towerDamage>=80);assert.ok(out.artillery.length>0&&out.artillery.every(n=>n===80),JSON.stringify(out));assert.equal(out.cleared,true);
    assert.equal(out.firstCaption,out.first[0].name+' · перехват');
    assert.equal(out.nextCaption,out.replacementName+' · перехват');
    assert.equal(out.clearedCaption,'Осадная волна за захват');}
   assert.deepEqual(issues,[]);
   console.log(team,JSON.stringify(out));await p.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
