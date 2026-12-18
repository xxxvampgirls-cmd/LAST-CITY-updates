/* Playwright runs the actual Classic entrypoint with RAF suppressed.
 * Usage: CHROMIUM=/path/to/browser node classic-match-matrix.cjs /path/to/checkout [seeds] [workers] [limit] [map:side]
 * seeds and optional map:side subsets are comma-separated. Default 5 maps x 2 sides x 2 seeds. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const [dir='.',seedArg='1,137',workersArg='5',limitArg='3600',subsetArg='']=process.argv.slice(2);
const root=path.join(path.resolve(dir),'arena'),seeds=seedArg.split(',').map(Number),workers=Math.max(1,Number(workersArg)),limit=Number(limitArg);
const subset=new Set(subsetArg.split(',').filter(Boolean));const cases=[];
for(const seed of seeds)for(let map=0;map<5;map++)for(let side=0;side<2;side++)if(!subset.size||subset.has(`${map}:${side}`))cases.push({map,side,seed,limit});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||null,args:['--no-sandbox','--disable-gpu','--disable-renderer-backgrounding']});
 const results=[];let cursor=0;
 async function worker(){
  while(cursor<cases.length){
   const c=cases[cursor++],started=Date.now(),p=await browser.newPage({viewport:{width:1280,height:720}}),issues=[];
   p.on('pageerror',e=>issues.push(String(e)));
   if(process.env.MATRIX_PROGRESS==='1')p.on('console',m=>{if(m.text().startsWith('MATRIX_TICK'))console.log(m.text())});
   await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
   await p.route('**/*',r=>{const u=r.request().url(),kind=r.request().resourceType();return u.startsWith(origin)&&!['image','font','media'].includes(kind)&&!(/\.(glb|zip|bin)([?#]|$)/.test(u))?r.continue():r.abort()});
   try {
    await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:20});
    const result=await p.evaluate(({map,side:team,seed,limit})=>{
     let rng=seed>>>0;Math.random=()=>{rng=(rng+0x6d2b79f5)>>>0;let x=rng;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296};
     selected=team*5+1;mapPick=map;begin('classic',1); 
     if(side!==team||idx!==map||!inMatch||!validate()||heroes.length!==10)throw Error('invalid match setup');
     const baseOriginal=bases.map(b=>b.hp),raw=hit,stats={},laneHits=[0,0,0],towerByTeam=[0,0],last={tower:null,base:null,ko:null};let towerKills=0,minionsPeak=0;
     hit=function(a,b,...rest){
      const hp=b.hp;raw(a,b,...rest);
      if(b.hp<hp){const key=a.kind+'>'+b.kind;stats[key]=(stats[key]||0)+1;if(b.kind==='tower'){
       laneHits[b.lane]++;if(a.team<2)towerByTeam[a.team]++;last.tower=time;if(b.hp===0)towerKills++;
      }if(b.kind==='base')last.base=time;if(b.kind==='hero'&&b.hp===0)last.ko=time;}
     };
     function progress(){
      const waves=paths.map((_,l)=>[0,1].map(team=>Math.max(0,...minions.filter(m=>m.lane===l&&m.team===team).map(m=>Math.round(100*(team?1-m.f:m.f))))));
      return {time:+time.toFixed(2),bases:bases.map(b=>+b.hp.toFixed(2)),towers:towers.filter(alive).length,score:score.slice(),laneHits:laneHits.slice(),waves,
       heal:heroes.filter(h=>h.aiHeal).length,plans:heroes.map(h=>[h.team,h.i,Math.round(h.x),Math.round(h.y),Math.round(h.hp),h.aiHeal?'heal':h.aiPlan?.target?.kind||h.aiPlan?.type||null])};
     }
     const check=[];
     for(let i=0;i<Math.ceil(limit/.05)&&!over;i++){
      update(.05);if(alive(player)&&!over)bot(player,.05);
      minionsPeak=Math.max(minionsPeak,minions.length);
      if((i+1)%12000===0){const q=progress();check.push(q);console.log('MATRIX_TICK '+JSON.stringify({map,team,seed,time:q.time,bases:q.bases,towers:q.towers,score:q.score,heal:q.heal,laneHits:q.laneHits}));}
     }
     const end=progress(),destroyed=bases.find(b=>b.hp<=0),failed=!over||!destroyed||!laneHits.some(Boolean)||!stats['tower>minion'];
     return {map,mapName:M.name,team,seed,baseOriginal,over,passed:!failed,winner:destroyed?1-destroyed.team:null,end,stats,towerKills,towerByTeam,minionsPeak,last,check:failed?check:undefined};
    },c);
    if(issues.length){result.issues=issues;result.passed=false}
    result.wallMs=Date.now()-started;results.push(result);console.log(JSON.stringify(result));
   }catch(e){const result={...c,passed:false,error:String(e),issues,wallMs:Date.now()-started};results.push(result);console.log(JSON.stringify(result));}
   finally{await p.close()}
  }
 }
 try{await Promise.all(Array.from({length:Math.min(workers,cases.length)},worker));}finally{await browser.close();server.close()}
 const bad=results.filter(r=>!r.passed);console.log('MATRIX_SUMMARY '+JSON.stringify({cases:cases.length,passed:results.length-bad.length,failed:bad.length,stalled:bad.filter(r=>r.over===false).map(r=>[r.map,r.team,r.seed])}));if(bad.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
