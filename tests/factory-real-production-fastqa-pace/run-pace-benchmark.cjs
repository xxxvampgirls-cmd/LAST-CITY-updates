// Fixture orchestrator for exact existing FAST AUTO QA; no game edits and no rendered-loop performance claim.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const here=__dirname,cfg=require('./pins.json'),repo=path.resolve(process.env.QA_REPO_ROOT||path.join(here,'../..')),arena=path.join(repo,'arena'),out=path.resolve(process.env.QA_PACE_OUT||'fast-pace-benchmark-evidence');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),git=(...a)=>cp.execFileSync('git',a,{cwd:repo,maxBuffer:64*1024*1024}).toString();
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i,mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.wasm':'application/wasm','.woff2':'font/woff2','.ktx2':'image/ktx2'};
fs.mkdirSync(out,{recursive:true});const report={status:'HOLD',scope:'same exact .11.6, same seed and fixed ticks, five unpaced group sizes; RAF disabled/want3D false, wall throughput vs game time, not physical FPS or real-time x1',commit:cfg.base,workload:cfg.workload,runs:[],errors:[]};
const save=()=>{fs.writeFileSync(path.join(out,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(out,'receipt.json.tmp'),path.join(out,'receipt.json'))};
let server,current;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base).trim(),cfg.base);report.tree=git('rev-parse',cfg.base+'^{tree}').trim();assert.equal(report.tree,cfg.tree,'exact published base tree');
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','exact arena base required');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 for(const [name,pin]of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(here,name))),pin,name);
 const actualFast=fs.readFileSync(path.join(repo,'scripts/classic-fast-auto-qa.cjs'));assert.equal(sha(actualFast),cfg.originalFast.sha256);assert.equal(blob(actualFast),cfg.originalFast.blob);
 const pristine=fs.readFileSync(path.join(arena,'index.html')),pin=cfg.baseIndex;assert.equal(sha(pristine),pin.sha256);assert.equal(blob(pristine),pin.blob);assert.equal(pristine.length,pin.bytes);
 const entries=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(s=>{const [m,p]=s.split('\t');return[p,m.split(' ')[2]]}));
 server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
 if(media.test(name)){current.blockedMedia++;res.writeHead(403).end();return}
 let data;if(name==='/index.html')data=pristine;
 else{const rel=path.posix.normalize(name).replace(/^\/+/,''),file=path.resolve(arena,rel),expected=entries.get('arena/'+rel);
  if(!file.startsWith(arena+path.sep)||!expected||!fs.existsSync(file)||!fs.statSync(file).isFile()){current.missing.push(name+u.search);res.writeHead(404).end();return}
  data=fs.readFileSync(file);assert.equal(blob(data),expected,'exact base tree source mismatch '+rel);
 }
 const key=name+u.search,old=current.sources[key];current.sources[key]={sha256:sha(data),blob:blob(data),bytes:data.length,served:(old?.served||0)+1};
 const type=mime[path.extname(name)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 if(range){const start=+range[1],end=range[2]?Math.min(+range[2],data.length-1):data.length-1;if(start>end||start>=data.length){res.writeHead(416).end();return}const body=data.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':body.length,'Content-Range':`bytes ${start}-${end}/${data.length}`,'Accept-Ranges':'bytes'});res.end(body);return}
 res.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'Cache-Control':'no-store'});res.end(data)
 }catch(e){current.errors.push(String(e));report.errors.push(String(e));save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 {const variant='same-source-five-speeds';
 current={variant,status:'RUNNING',sources:{},missing:[],errors:[],blockedMedia:0};report.runs.push(current);report.status='RUNNING';save();
 const log=path.join(out,variant+'.log'),chunks=[],stream=fs.createWriteStream(log);
 const env={...process.env,QA_ORIGIN:origin,EXPECT_INDEX:pin.blob,QA_SPEEDS:cfg.workload.QA_SPEEDS,QA_SECONDS:cfg.workload.QA_SECONDS,QA_NIGHT_HUNT:cfg.workload.QA_NIGHT_HUNT,QA_FINAL04:cfg.workload.QA_FINAL04,QA_TEAM_COMBO:cfg.workload.QA_TEAM_COMBO,QA_HERO_SLOT:cfg.workload.QA_HERO_SLOT,PET:cfg.workload.PET,QA_SCENARIO:cfg.workload.QA_SCENARIO,QA_MEMORY:'0'};
 // Remove inherited optional scenario overrides to guarantee identical run inputs.
 delete env.QA_EVOLUTION;delete env.QA_PET_ROSTER;delete env.CLASSIC_VENDOR_DIR;
 const child=cp.spawn(process.execPath,[path.join(here,'classic-fast-auto-qa-pace.cjs'),cfg.workload.args],{cwd:repo,env,stdio:['ignore','pipe','pipe']});
 const started=Date.now();const status=await new Promise((resolve,reject)=>{child.stdout.on('data',b=>{chunks.push(b);stream.write(b);process.stdout.write(b)});child.stderr.on('data',b=>{stream.write(b);process.stderr.write(b)});child.on('error',reject);child.on('close',(code,signal)=>{stream.end();resolve({code,signal})})});
 current.child=status;current.wallMs=Date.now()-started;
 const lines=Buffer.concat(chunks).toString('utf8').split('\n'),rows=lines.filter(l=>l.startsWith('{')).map(JSON.parse).filter(r=>Object.hasOwn(r,'winner'));
 current.routeEvidence=lines.filter(l=>l.startsWith('ROUTE_EVIDENCE ')).map(l=>JSON.parse(l.slice(15)));
 current.results=rows;current.paceEnvironment=lines.find(l=>l.startsWith('PACE_ENV '))?JSON.parse(lines.find(l=>l.startsWith('PACE_ENV ')).slice(9)):null;current.caseTimings=lines.filter(l=>l.startsWith('PACE_CASE ')).map(l=>JSON.parse(l.slice(10)));
 current.status=status.code===0&&rows.length===5&&rows.every(r=>r.over&&r.settled&&r.authority?.sha256&&r.initial.teams.join(',')==='5,5'&&r.baseHp.some(x=>x<=0))&&!current.errors.length?'OBSERVED':'HOLD';save();
 assert.equal(current.status,'OBSERVED','five full matches not verified');
 assert.ok(Object.entries(current.sources).some(([name,row])=>name.startsWith('/index.html?')&&row.blob===pin.blob),'exact actual index response absent');
 }
 const run=report.runs[0],rows=run.results,expected=[1,3,8,15,30],normalize=r=>{const {initial,profileMatches,wallMs,speed,qaHeap,...rest}=r;return rest};
 report.gates={sourceExact:!report.errors.length&&!run.errors.length&&!run.missing.length,fullMatchAll:rows.every(r=>r.over&&r.settled&&r.initial.teams.join(',')==='5,5'&&r.baseHp.some(x=>x<=0)),groupOrder:JSON.stringify(rows.map(r=>r.speed))===JSON.stringify(expected),authoritySHA:rows.every(r=>r.authority.sha256===rows[0].authority.sha256&&r.authority.traceSha256===rows[0].authority.traceSha256&&r.authority.targetTrace.count===rows[0].authority.targetTrace.count&&r.authority.hitTrace.count===rows[0].authority.hitTrace.count),caseTimings:run.caseTimings.length===5&&run.caseTimings.every((m,i)=>m.speed===rows[i].speed&&m.simulatedSeconds===rows[i].time&&m.matchWallMs===rows[i].wallMs&&m.wallMs>=m.matchWallMs&&m.matchWallMs>0),observedEnvironment:!!run.paceEnvironment?.browser&&!!run.paceEnvironment?.cpu,orderedDefenseSHA:rows.every(r=>r.defenseWitness?.orderedEligibleSha256===rows[0].defenseWitness?.orderedEligibleSha256)};
 try{for(const r of rows.slice(1))assert.deepEqual(normalize(r),normalize(rows[0]));report.gates.allAuthorityFields=true}catch(e){report.gates.allAuthorityFields=false;report.diff=e.message.slice(0,20000)}
 report.measurements=rows.map((r,i)=>({group:r.speed,gameSeconds:r.time,matchWallMs:r.wallMs,caseWallMs:run.caseTimings[i]?.wallMs??null,gameSecondsPerWallSecond:r.time/(r.wallMs/1000),groupWallRelativeToUnpaced1:rows[0].wallMs/r.wallMs}));
 const cacheIdentity={base:cfg.base,tree:cfg.tree,baseIndex:cfg.baseIndex,files:cfg.files,workload:cfg.workload,environment:run.paceEnvironment,external:cfg.external,sources:Object.entries(run.sources).sort(([a],[b])=>a.localeCompare(b)).map(([path,{sha256,blob,bytes}])=>({path,sha256,blob,bytes}))};
 report.functionalCacheKey=sha(Buffer.from(JSON.stringify(cacheIdentity)));report.timingCachePolicy='Do not reuse old elapsed times as a new benchmark; exact unchanged source/environment functional receipt only.';
 report.status=Object.values(report.gates).every(Boolean)?'PACE_GROUP_AUTHORITY_PASS_NO_RENDER_DEVICE_CLAIM':'HOLD';save();console.log(report.status,JSON.stringify({gates:report.gates,measurements:report.measurements}));
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{if(server)await new Promise(r=>server.close(r));if(report.status!=='PACE_GROUP_AUTHORITY_PASS_NO_RENDER_DEVICE_CLAIM')process.exitCode=1}
})()
