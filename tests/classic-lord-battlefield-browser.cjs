/* Actual Classic simulation: timed Lord, capture, attack contacts, structures, wave collision. Rendering intentionally off. */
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

  { // browser-clock
 const out=await p.evaluate(()=>{
 const result=[];
 for(const team of [0,1])for(const kind of ['base','armored','awakened','scope','lifecycle']){
   const n=kind==='scope'?1:0;mode='classic';mapPick=n;selected=team*5;$('side').value=String(team);inMatch=true;reset(n);time=kind==='base'?299:kind==='armored'?300:600;devBots=true;nextWave=999;paused=false;rotateBlocked=false;
   const h=player,enemy=heroes[(1-team)*5],lord=bosses[0];
   for(const a of heroes){a.hp=0;a.resp=999;}for(const z of camps.concat(bosses,towers)){z.hp=0;z.resp=999;}
   h.hp=h.max;lord.hp=lord.max;
   const old=lord.hp;hit(h,lord,100);const damage=old-lord.hp;
   let detail={};
   if(kind==='lifecycle'){
     lord.hp=1;hit(h,lord,999);const siege=lordSiege,original=lord.resp-time,cap=lordCaptures[team];
     time=lord.resp+1;update(1/60);const held=lord.hp===0&&alive(siege)&&siege===lordSiege&&lordCaptures[team]===cap;
     enemy.hp=enemy.max;hit(enemy,siege,10000);const remaining=lord.resp-time;
     time=lord.resp-1/60;update(1/60);const revived=alive(lord);
     detail={original,held,remaining,revived,cap,oldSiegeDead:!alive(siege)};
   }
   devBots=false;result.push({team,kind,damage,...detail});
 }
 return result;
 });console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
 for(const x of out){assert.equal(x.damage,x.kind==='base'||x.kind==='scope'?100:x.kind==='armored'?92:84);if(x.kind==='lifecycle'){assert.equal(x.original,75);assert.equal(x.held,true);assert.equal(x.remaining,3);assert.equal(x.revived,true);assert.equal(x.cap,1);assert.equal(x.oldSiegeDead,true);}}

  }

  { // browser-siege
 const out=await p.evaluate(()=>{
 const result=[];
 for(const team of [0,1]){
 mode='classic';mapPick=0;selected=team*5;$('side').value=String(team);inMatch=true;reset(0);time=600;devBots=true;nextWave=999;paused=false;rotateBlocked=false;menuOpen=false;
 const h=player,enemy=heroes[(1-team)*5],lord=bosses[0];
 for(const a of heroes){a.hp=0;a.resp=9999;}for(const z of camps.concat(bosses,towers)){z.hp=0;z.resp=9999;}
 h.hp=h.max;lord.hp=1;hit(h,lord,1000);const siege=lordSiege;
 const native=siege.siegeLord===true,spawn=siege.monsterAction;
 const point=nearestFree(along(paths[1],.48),22);Object.assign(siege,point);const q=nearestFree({x:point.x+75,y:point.y},18);
 Object.assign(enemy,q,{hp:enemy.max,resp:9999});const old=enemy.hp;
 time+=1.4;update(1/60);const pose=siege.monsterAction,p=pendingHits.find(p=>p.a===siege&&p.b===enemy);const delay=p?p.at-time:0;
 let before=null,after=null;if(p){time=p.at-.01;resolveHits();before=old-enemy.hp;time=p.at+.001;resolveHits();after=old-enemy.hp;}
 hit(enemy,siege,10000);const dead=siege.monsterAction;
 result.push({team,native,spawn,pose,delay,before,after,dead});
 }
 return result;
 });console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
 for(const x of out){assert.equal(x.native,true);assert.equal(x.spawn,'Respawn');assert.equal(x.pose,'Pulse');assert.ok(Math.abs(x.delay-.682)<.002);assert.equal(x.before,0);assert.equal(x.after,80);assert.equal(x.dead,'Death');}

  }

  { // browser-siege-structures
 const out=await p.evaluate(()=>{
 const result=[];
 for(const team of [0,1]){
 mode='classic';mapPick=0;selected=team*5;$('side').value=String(team);inMatch=true;reset(0);time=400;devBots=true;nextWave=9999;paused=false;rotateBlocked=false;menuOpen=false;
 const h=player,lord=bosses[0],base=bases[1-team];
 for(const a of heroes){a.hp=0;a.resp=9999;}for(const z of camps.concat(bosses)){z.hp=0;z.resp=9999;}
 h.hp=h.max;lord.hp=1;hit(h,lord,1000);const siege=lordSiege;h.hp=0;time+=1.4;
 const outer=towers.find(z=>z.team===1-team&&z.lane===1&&!towerProtected(z));
 const approach=z=>{for(let i=0;i<32;i++){let a=i*Math.PI/16,p={x:z.x+155*Math.cos(a),y:z.y+155*Math.sin(a)};if(free(p.x,p.y,22)&&lineClear(p,z))return p;}throw Error("no clear approach");};
 Object.assign(siege,approach(outer));const towerBefore=outer.hp;combatIndex=null;siegeLordStep(siege,1/60);
 let p=pendingHits.find(p=>p.a===siege);const target=p?.b===outer;time+=1;resolveHits();const towerDamage=towerBefore-outer.hp;
 const baseBefore=base.hp;hit(siege,base,80);const protectedDamage=baseBefore-base.hp;
 for(const z of towers)if(z.team===1-team&&z.lane===1)z.hp=0;
 pendingHits.length=0;combatIndex=null;time+=2;Object.assign(siege,approach(base));siegeLordStep(siege,1/60);
 p=pendingHits.find(p=>p.a===siege);const goal=p?.b===base;time+=1;resolveHits();const baseDamage=baseBefore-base.hp;
 result.push({team,target,towerDamage,protectedDamage,goal,baseDamage});
 }
 return result;
 });console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
 for(const x of out){assert.equal(x.target,true);assert.equal(x.towerDamage,80);assert.equal(x.protectedDamage,0);assert.equal(x.goal,true);assert.equal(x.baseDamage,80);}

  }

  { // browser-wave-contact
 const out=await p.evaluate(()=>{
 const result=[];
 for(const team of [0,1]){
 mode='classic';mapPick=0;selected=team*5;$('side').value=String(team);inMatch=true;reset(0);time=400;devBots=true;nextWave=9999;paused=false;rotateBlocked=false;menuOpen=false;
 const h=player,lord=bosses[0];for(const a of heroes){a.hp=0;a.resp=9999;}for(const z of camps.concat(bosses,towers)){z.hp=0;z.resp=9999;}
 h.hp=h.max;lord.hp=1;hit(h,lord,1000);const siege=lordSiege;h.hp=0;time+=1.4;
 let start;for(let k=0;k<30;k++){let f=.3+k*.013,one=along(paths[1],f),two=along(paths[1],f+(team?-.035:.035));if(free(one.x,one.y,22)&&direct(one,two,22)&&D(one,two)>45){start={...one,f};break}}
 if(!start)throw Error("no test lane");Object.assign(siege,start);
 const pos=along(paths[1],start.f+(team?-.035:.035)),blocker=obj({x:start.x+(pos.x-start.x)*.7,y:start.y+(pos.y-start.y)*.7},'minion',team,72,{lane:1,f:start.f,speed:0});
 minions.push(blocker);let d=D(siege,blocker),travel=0,min=d;for(let i=0;i<120;i++){time+=1/60;siegeLordStep(siege,1/60);separateWave(1/60);min=Math.min(min,D(siege,blocker));}
 travel=D(siege,start);result.push({team,initial:d,min,travel,final:D(siege,blocker)});
 }
 return result;
 });console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);for(const x of out){assert.ok(x.min>=31.5,JSON.stringify(x));assert.ok(x.travel>30,JSON.stringify(x));}

  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
