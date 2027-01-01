// Exact stock gameplay CPU diagnostic using the existing FAST AUTO QA runner.
// No runtime/editor changes, no rendered FPS claim, no protected media fetch.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{execFileSync,spawn}=require('node:child_process');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const base='ed186c52f13551f4da40d36985b53e5649ff76d8',index='9d5dc471642b4688542c837a16e1fb609990d3ce',runner='69af5e0976082098c702d21a8af1bf5923c0395e';
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:20*1024*1024}).toString(),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const source=fs.readFileSync(path.join(repo,'scripts/classic-fast-auto-qa.cjs'));assert.equal(blob(source),runner);assert.equal(blob(fs.readFileSync(path.join(root,'index.html'))),index);assert.equal(git('diff','--name-only',base,'--','arena').trim(),'');
const replace=(src,a,b)=>{assert.equal(src.split(a).length,2,'exact existing runner anchor '+a.slice(0,50));return src.replace(a,b)};
let instrumented=source.toString();
instrumented=replace(instrumented,"window.requestAnimationFrame=()=>0;Object.defineProperty(performance,'now',{value:()=>0});","window.requestAnimationFrame=()=>0;window.__qaNavWallNow=performance.now.bind(performance);Object.defineProperty(performance,'now',{value:()=>0});");
instrumented=replace(instrumented," const res=await page.goto(origin+"," await page.route(/\\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\\?|$)/i,r=>r.abort('blockedbyclient'));\n const res=await page.goto(origin+");
instrumented=replace(instrumented,"(productionPreview==='1'?'&productionPreview=1':'')","(productionPreview==='1'?'&productionPreview=1&phase3=1&phase4=1&phase5=1&shoalSurface=1':'')");
const setup=`
  // All original calls still execute. Inclusive timing and exclusive nested timing are software diagnostics.
  const qaClock=window.__qaNavWallNow,navProfile={scope:'stock game CPU, inclusive and self wall sampling, not GPU or actual device FPS',functions:{},nearestFree:{insideNavigate:{calls:0,probes:0,radialProbes:0},outsideNavigate:{calls:0,probes:0,radialProbes:0}}};
  const started=qaClock(),stack=[];
  const original={nearestFree,closestF,along,near,navigate,minionLineClear,direct,bridgeBuilderStep,bridgeWaitStep,free};
  let navigationDepth=0,nearestBucket=null,nearestProbes=0;
  const wrap=(name,fn)=>function(...args){
   const q=navProfile.functions[name]??=( {calls:0,inclusive:0,self:0,max:0} );
   q.calls++;const a={child:0,start:qaClock()},parent=stack.at(-1);stack.push(a);
   let oldBucket=nearestBucket,oldProbes=nearestProbes;
   if(name==='navigate')navigationDepth++;
   if(name==='nearestFree'){nearestBucket=navigationDepth?'insideNavigate':'outsideNavigate';nearestProbes=0;}
   try{return fn.apply(this,args)}finally{
    if(name==='nearestFree'){const b=navProfile.nearestFree[nearestBucket];b.calls++;b.probes+=nearestProbes;b.radialProbes+=Math.max(0,nearestProbes-1);nearestBucket=oldBucket;nearestProbes=oldProbes;}
    if(name==='navigate')navigationDepth--;
    const elapsed=Math.max(0,qaClock()-a.start);stack.pop();q.inclusive+=elapsed;q.self+=Math.max(0,elapsed-a.child);q.max=Math.max(q.max,elapsed);if(parent)parent.child+=elapsed;
   }
  };
  free=function(...args){if(nearestBucket)nearestProbes++;return original.free.apply(this,args)};
  nearestFree=wrap('nearestFree',original.nearestFree);closestF=wrap('closestF',original.closestF);along=wrap('along',original.along);near=wrap('near',original.near);navigate=wrap('navigate',original.navigate);minionLineClear=wrap('minionLineClear',original.minionLineClear);direct=wrap('direct',original.direct);bridgeBuilderStep=wrap('bridgeBuilderStep',original.bridgeBuilderStep);bridgeWaitStep=wrap('bridgeWaitStep',original.bridgeWaitStep);
`;
instrumented=replace(instrumented,"  const metrics={},hits={},kills={},damage={},commands={},damageByCamp={},distanceByHero=heroes.map(()=>0),stuck={},positions=[],deathsByHero={},warns={},nearRivalTeamCombat={};",setup+"\n  const metrics={},hits={},kills={},damage={},commands={},damageByCamp={},distanceByHero=heroes.map(()=>0),stuck={},positions=[],deathsByHero={},warns={},nearRivalTeamCombat={};");
instrumented=replace(instrumented,"  out.finalProfileChanged=beforePets!==JSON.stringify(profile.pets);","  navProfile.wall=qaClock()-started;out.navProfile=navProfile;nearestFree=original.nearestFree;closestF=original.closestF;along=original.along;near=original.near;navigate=original.navigate;minionLineClear=original.minionLineClear;direct=original.direct;bridgeBuilderStep=original.bridgeBuilderStep;bridgeWaitStep=original.bridgeWaitStep;free=original.free;out.finalProfileChanged=beforePets!==JSON.stringify(profile.pets);");
if(process.argv.includes('--verify-routes')){console.log('exact read-only runner/profile anchors verified');process.exit(0)}
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm'};
const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [m,n]=x.split('\t');return [n,m.split(' ')[2]]}));
const serve=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),n=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname).slice(1),f=path.resolve(root,n);if(media.test(n)){res.writeHead(403).end();return}if(!f.startsWith(root+path.sep)||!tree.has('arena/'+n)||!fs.existsSync(f)){res.writeHead(404).end();return}const bytes=fs.readFileSync(f);assert.equal(blob(bytes),tree.get('arena/'+n));res.writeHead(200,{'Content-Type':mime[path.extname(f).slice(1)]||'application/octet-stream','Content-Length':bytes.length});res.end(bytes)}catch(e){res.writeHead(409).end()}});
(async()=>{const tmp=path.join(repo,'scripts','.next5-nav-profile-run.cjs');fs.mkdirSync(out,{recursive:true});try{
 fs.writeFileSync(tmp,instrumented,{flag:'wx'});await new Promise(r=>serve.listen(0,'127.0.0.1',r));
 let log='';const code=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,[tmp,'0:0:137'],{cwd:repo,env:{...process.env,QA_ORIGIN:'http://127.0.0.1:'+serve.address().port,EXPECT_INDEX:index,QA_NEXT_CONTROLS:'1',QA_PRODUCTION_PREVIEW:'1',QA_NIGHT_HUNT:'1',QA_SPEEDS:'30'}});p.stdout.on('data',b=>{log+=b;process.stdout.write(b)});p.stderr.on('data',b=>{log+=b;process.stderr.write(b)});p.on('error',reject);p.on('exit',resolve)});
 fs.writeFileSync(path.join(out,'nav-profile.log'),log);assert.equal(code,0,'stock QA failed');const r=log.split('\n').filter(x=>x.startsWith('{')).map(JSON.parse).find(x=>x.navProfile);assert.ok(r?.over&&r.settled&&r.initial.teams.join()==='5,5'&&!r.metrics.damagedProtectedStructure);assert.ok(r.navProfile.nearestFree.insideNavigate.calls>0&&r.navProfile.functions.navigate.calls>0);fs.writeFileSync(path.join(out,'nav-profile-receipt.json'),JSON.stringify({base,index,runner,result:r},null,2));console.log('NAV_PROFILE',JSON.stringify(r.navProfile))
 }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);await new Promise(r=>serve.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});

