/* Actual Classic simulation: earned bounty, objective decisions and match phases. Rendering intentionally off. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (process.env.PLAYWRIGHT_USE_LAMBDA ? await require('@sparticuz/chromium').default.executablePath() : undefined),args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});


 { // bounty-browser.cjs
  const out=await p.evaluate(()=>{
    const results=[];
    for(const map of [0,1])for(const team of [0,1]){
      mode='classic';mapPick=map;selected=team*5;$('side').value=String(team);inMatch=true;reset(map);time=200;devBots=true;paused=false;rotateBlocked=false;
      const h=player, rival=heroes[(1-team)*5], third=heroes[team*5+1], target=heroes[(1-team)*5+1];
      const kill=(a,b)=>{a.hp=a.max;b.hp=1;const gold=a.gold,xp=a.xp;hit(a,b,10000);return {gold:a.gold-gold,xp:a.xp-xp}};
      const kills=[];for(let i=0;i<4;i++)kills.push(kill(rival,third));
      const earned=kill(h,rival),again=kill(h,rival);
      for(let i=0;i<3;i++)kill(rival,third);
      rival.hp=1;hit(camps[0],rival,10000);const neutralReset=kill(h,rival);
      for(let i=0;i<2;i++)kill(rival,third);const twice=kill(h,rival);for(let i=0;i<6;i++)kill(rival,third);const capped=kill(h,rival);results.push({map,team,kills,earned,again,neutralReset,twice,capped});
    }
    return results;
  });
  console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
  for(const x of out){
    assert.ok(x.kills.every(k=>k.gold===75&&k.xp===75),'ordinary hero kills keep their existing reward');
    assert.deepEqual(x.earned,{gold:x.map===0?135:75,xp:75},'defeating a four-KO streak earns capped gold, no extra XP');
    assert.deepEqual(x.again,{gold:75,xp:75},'one-time reward; streak consumed on death');
    assert.deepEqual(x.neutralReset,{gold:75,xp:75},'non-hero death also resets streak');assert.deepEqual(x.twice,{gold:x.map===0?105:75,xp:75},'two-KO reward');assert.deepEqual(x.capped,{gold:x.map===0?135:75,xp:75},'six-KO reward stays capped');
  }

 }
 { // objective-execution.cjs
  const out=await p.evaluate(()=>{
   const results=[];
   for(const team of [0,1])for(const kind of ['early','contest','outnumbered']){
    mode='classic';mapPick=0;selected=team*5;$('side').value=String(team);inMatch=true;reset(0);time=kind==='early'?210:620;devBots=true;paused=false;rotateBlocked=false;tacticLevel=3;
    const lord=bosses[0];lord.hp=lord.max;for(const h of heroes){h.hp=0;h.resp=9999;h.aiHeal=false;}
    const bots=heroes.filter(h=>h.team===team&&h!==player),enemies=heroes.filter(h=>h.team!==team);
    const spots=[];for(const r of [145,185,225,265,300])for(let i=0;i<24;i++){
     const a=i*Math.PI/12,q={x:lord.x+r*Math.cos(a),y:lord.y+r*Math.sin(a)};
     if(free(q.x,q.y,18)&&!hidden(q)&&lineClear(q,lord)&&spots.every(z=>D(z,q)>36))spots.push(q)
    }
    const enemySpot=spots[0];
    const ownSpots=spots.filter(q=>D(q,enemySpot)>55&&D(q,enemySpot)<220&&lineClear(q,enemySpot)).slice(0,3);
    if(ownSpots.length<3)throw Error('fixture not viable');
    for(let i=0;i<(kind==='outnumbered'?2:3);i++)Object.assign(bots[i],ownSpots[i],{hp:bots[i].max,lv:kind==='early'&&i===0?1:8});
    if(kind!=='early'){
     lord.hp=lord.max*.20;
     const eSpots=[enemySpot,...spots.filter(q=>D(q,enemySpot)>37&&D(q,enemySpot)<140&&ownSpots.every(o=>D(o,q)>35))];
     for(let i=0;i<(kind==='outnumbered'?3:1);i++)Object.assign(enemies[i],eSpots[i],{hp:enemies[i].max,lv:8});
    }
    sampleLordTeam(team);
    const plan=tacticLord[team];
    const acts=[];
    if(plan)for(const h of plan.heroes){bot(h,1/60);acts.push({target:h.aiPlan?.target?.kind,duty:h.aiPlan?.duty,disposition:h.aiPlan?.type,level:h.lv});}
    results.push({team,kind,acts,selected:plan?.heroes.length||0,contest:!!plan?.contest,visible:enemies.filter(z=>alive(z)&&tacticSight(team,z)).length});
   }
   return results;
  });
  console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
  for(const x of out){
    assert.equal(x.selected,x.kind==='outnumbered'?0:2,JSON.stringify(x));
    assert.equal(x.contest,x.kind==='contest',JSON.stringify(x));
    if(x.kind==='contest')assert.ok(x.visible>=1); if(x.kind==='early')assert.ok(x.acts.every(a=>a.target==='lord'&&a.duty==='hunt-lord'&&a.level>=6),JSON.stringify(x)); if(x.kind==='contest')assert.ok(x.acts.some(a=>a.target==='hero'||a.target==='lord'),JSON.stringify(x));
  }

 }
 { // phases-browser.cjs
  const out=await p.evaluate(()=>{
  const rows=[];
  for(const map of [0,1]){
   mode='classic';mapPick=map;selected=0;$('side').value='0';inMatch=true;reset(map);devBots=true;paused=false;rotateBlocked=false;nextWave=9999;
   for(const h of heroes){h.hp=0;h.resp=9999;}for(const z of camps.concat(bosses)){z.hp=0;z.resp=9999;}
   for(const t of [179,180,299,300,599,600,899,900,1800]){
    time=t;noticeUntil=0;update(1/60);
    rows.push({map,t,phase:typeof battlefieldPhaseAt==='function'?battlefieldPhaseAt(time):null,notice:msg,over});
   }
  }
  return rows;
 });
 console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
 for(const row of out){
  assert.equal(row.over,false,'no artificial match deadline');
  if(row.map===0)assert.equal(row.phase,row.t>=900?4:row.t>=600?3:row.t>=300?2:row.t>=180?1:0);
  if(row.map===0&&[180,300,600,900].includes(row.t))assert.match(row.notice,/Фаза матча/);
  if(row.map===1)assert.doesNotMatch(row.notice,/Фаза матча/);
 }

 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
