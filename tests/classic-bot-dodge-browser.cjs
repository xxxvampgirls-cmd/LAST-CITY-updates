/* Actual Classic drone simulation: stationary victim versus a bot reacting to the warning. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.join(__dirname,'..','arena'),base=process.env.CLASSIC_ASSETS;
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const rel='.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html');
 const files=[root,base].filter(Boolean).map(dir=>[path.resolve(dir),path.resolve(dir,rel)]);
 const match=files.find(([dir,f])=>f.startsWith(dir+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile());
 if(!match){res.writeHead(404);return res.end()}
 const f=match[1];res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}}),issues=[];
  p.on('pageerror',e=>issues.push(String(e)));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});
  const out=await p.evaluate(()=>{

   function fixture(dodge){
    reset(0);inMatch=true;paused=over=menuOpen=exitOpen=rotateBlocked=false;devBots=true;
    const z=camps.find(o=>o.species==='hunterdrone'),h=heroes.find(x=>x!==player&&x.team===1),home={x:z.x,y:z.y};
    const spots=Array.from({length:12},(_,i)=>i*Math.PI/6).map(a=>({x:home.x+Math.cos(a)*45,y:home.y+Math.sin(a)*45}));
    const p=spots.find(x=>free(x.x,x.y,heroRadius(h))&&lineClear(home,x)&&!crossesWater(home,x));
    if(!p)throw Error('fixture needs a valid pad approach');
    Object.assign(h,p,{hp:h.max,shield:0,cd:999,ult:999,aiPlan:{type:'fight',target:z},aiNext:999});
    ClassicHunterDrone.reset(z,time,false);
    for(let i=0;i<300&&!z.attackTelegraph;i++)update(.02);
    const l=z.attackTelegraph;if(!l)throw Error('no native Drone telegraph');
    const hp=h.hp,at={x:h.x,y:h.y};let evasive=0;
    while(time<l.fire+.06){
     if(dodge){const before={x:h.x,y:h.y};bot(h,.02);if(D(h,before)>.02)evasive++;}
     update(.02);
    }
    return {delta:hp-h.hp,step:D(h,at),evasive,legal:free(h.x,h.y,heroRadius(h))&&!crossesWater(at,h)};
   }
   function lordFixture(kind,hp,damage){
    reset(0);inMatch=true;paused=over=menuOpen=exitOpen=rotateBlocked=false;devBots=true;
    const z=bosses.find(o=>o.species==='lord'),h=heroes.find(x=>x!==player&&x.team===1);
    const home={x:z.x,y:z.y};
    const spots=Array.from({length:24},(_,i)=>i*Math.PI/12).map(a=>({x:home.x+Math.cos(a)*80,y:home.y+Math.sin(a)*80}));
    const p=spots.find(x=>free(x.x,x.y,heroRadius(h))&&lineClear(home,x)&&!crossesWater(home,x));
    if(!p)throw Error('fixture needs a valid sanctuary approach');
    z.hp=hp;ClassicMechanicalLord.reset(z,time,false);z.attacker=h;
    Object.assign(h,p,{hp:h.max,shield:0,cd:999,ult:999,aiPlan:{type:'fight',target:z},aiNext:999});
    for(let i=0;i<250&&!z.attackTelegraph;i++)update(.02);
    const l=z.attackTelegraph;if(!l)throw Error('no native Lord telegraph');
    const hpBefore=h.hp,at={x:h.x,y:h.y};
    while(time<l.hitAt+.04){bot(h,.02);update(.02);}
    return {kind:l.kind,damage:hpBefore-h.hp,expected:damage,step:D(h,at),dodge:Boolean(h.droneDodge?.goal)};
   }
   function blockedReturns(){
    const results=[];
    inMatch=true;mode='classic';menuOpen=exitOpen=rotateBlocked=false;devBots=true;
    for(let map=0;map<5;map++)for(let team=0;team<2;team++){
     reset(map);
     const base=bases[team],h=heroes.find(z=>z.team===team&&z.i===2&&z!==player);
     if(!h)throw Error('Non-player fixture needed');
     const angle=(team?.75:-.25)*Math.PI;
     const usual={x:base.x+110*Math.cos(angle),y:base.y+110*Math.sin(angle)};
     if(JSON.stringify(botHealPoint(h,base))!==JSON.stringify(usual))throw Error('Normal fountain slot changed');
     // Find a blocker whose unconstrained nearestFree point lies outside the heal ring.
     let found=false;
     for(let r=4;r<=28&&!found;r+=2)for(let k=0;k<12&&!found;k++){
      const a=angle+k*Math.PI/6;
      rocks.push({x:usual.x+8*Math.cos(a),y:usual.y+8*Math.sin(a),r});
      navIndex=null;
      const q=nearestFree(usual,heroRadius(h));
      if(!free(usual.x,usual.y,heroRadius(h))&&D(q,base)>=116&&free(q.x,q.y,heroRadius(h))){
       h.x=q.x;h.y=q.y;found=true;
      }else{rocks.pop();navIndex=null}
     }
     if(!found)throw Error('Could not reproduce destination outside ring: '+map+'/'+team);
     const start=D(h,base);h.hp=h.max*.2;
     for(const z of heroes)if(z!==h){z.hp=0;z.resp=999;}
     let lowEntered=Infinity,illegal=0,untilResume=-1;
     for(let k=0;k<450;k++){
      if(D(h,base)<115)lowEntered=Math.min(lowEntered,k);
      update(1/30);
      bot(h,1/30);
      if(!free(h.x,h.y,heroRadius(h)))illegal++;
      if(h.hp>=h.max*.88&&!h.aiHeal){untilResume=k;break}
     }
     results.push({map,team,start,end:D(h,base),untilResume,healed:h.hp/h.max,illegal,entered:Number.isFinite(lowEntered)});
    }
    return results;
   }
   return {frozen:fixture(false),ai:fixture(true),lord:[lordFixture('slam',1000,32),lordFixture('sweep',570,38),lordFixture('pulse',300,46)],returns:blockedReturns()};
  });
  assert.equal(out.frozen.delta,14);
  assert.equal(out.ai.delta,0);assert.ok(out.ai.evasive>0&&out.ai.step>15&&out.ai.legal);
  assert.deepEqual(out.lord.map(x=>x.kind),['slam','sweep','pulse']);
 for(const x of out.lord){assert.equal(x.damage,x.expected,JSON.stringify(x));assert.equal(x.dodge,false);}
 assert.equal(out.returns.length,10);
 for(const c of out.returns)assert.ok(c.entered&&c.untilResume>=0&&c.healed>=.88&&c.illegal===0,JSON.stringify(c));
 assert.deepEqual(issues,[]);console.log('bot dodge integration',JSON.stringify(out));
 }finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exit(1)});
