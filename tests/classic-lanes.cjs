const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8798,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8798/')&&!/\.(glb|zip|webp|png|jpg|woff)/.test(r.request().url())?r.continue():r.abort());
 p.on('console',m=>{if(m.text().startsWith('LANE'))console.log(m.text())});
 await p.goto('http://127.0.0.1:8798/?ronin=1',{waitUntil:'domcontentloaded'});
 const result=await p.evaluate(limit=>{
 selected=ROSTER.findIndex(h=>h.name==='Ронин');begin('classic',1);reset(0);
 const raw=hit,stats={};
 hit=function(a,b,...args){const hp=b.hp;raw(a,b,...args);if(b.hp<hp){const k=a.kind+'>'+b.kind;stats[k]=(stats[k]||0)+1}};
 for(let i=0;i<limit*20&&!over;i++){
 update(.05);if(alive(player)&&!over)bot(player,.05);
 if(i%2400===2399){
 const state={t:time|0,score,hp:towers.map(t=>t.hp|0),base:bases.map(b=>b.hp),bots:heroes.map(h=>[h.lane,h.x|0,h.y|0,h.hp|0,h.aiHeal?'heal':h.aiPlan?.target?.kind||h.aiPlan?.type]),wave:paths.map((_,l)=>[0,1].map(team=>Math.max(0,...minions.filter(m=>m.lane===l&&m.team===team).map(m=>Math.round(100*(team?1-m.f:m.f)))))),stats};
 console.log('LANE '+JSON.stringify(state))
 }
 }
 return {time,over,score,base:bases.map(b=>b.hp),stats};
 },Number(process.argv[2]||3600));console.log(result);
 assert.ok(result.over && result.base.some(hp=>hp<=0),'No base destroyed');
 for(const event of ['minion>tower','tower>minion','hero>tower'])assert.ok(result.stats[event],event);
 assert.ok(result.stats['hero>base']||result.stats['minion>base']||result.stats['siege>base']);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
