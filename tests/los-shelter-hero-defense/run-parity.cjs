// Fixture orchestrator for exact existing FAST AUTO QA; no game edits and no rendered-loop performance claim.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const here=__dirname,cfg=require('./pins.json'),{transform}=require('./transform.cjs'),repo=path.resolve(process.env.QA_REPO_ROOT||path.join(here,'../..')),arena=path.join(repo,'arena'),out=path.resolve(process.env.QA_PARITY_OUT||'los-shelter-hero-defense-parity-evidence');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),git=(...a)=>cp.execFileSync('git',a,{cwd:repo,maxBuffer:64*1024*1024}).toString();
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i,mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.wasm':'application/wasm','.woff2':'font/woff2','.ktx2':'image/ktx2'};
fs.mkdirSync(out,{recursive:true});const report={status:'HOLD',scope:'exact dual vs triple Sakura authority, new natural tower defense witness inside same full FAST match; existing shelter witness conserved after terminal retry; RAF disabled/want3D false, no renderer/device FPS claim',commit:cfg.base,workload:cfg.workload,runs:[],errors:[]};
const save=()=>{fs.writeFileSync(path.join(out,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(out,'receipt.json.tmp'),path.join(out,'receipt.json'))};
let server,current;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base).trim(),cfg.base);report.tree=git('rev-parse',cfg.base+'^{tree}').trim();assert.equal(report.tree,cfg.tree,'exact published base tree');
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','exact arena base required');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 for(const [name,pin]of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(here,name))),pin,name);
 const actualFast=fs.readFileSync(path.join(repo,'scripts/classic-fast-auto-qa.cjs'));assert.equal(sha(actualFast),cfg.originalFast.sha256);assert.equal(blob(actualFast),cfg.originalFast.blob);
 const pristine=fs.readFileSync(path.join(arena,'index.html')),base=require('./dual-transform.cjs').transform(pristine),candidate=transform(pristine);
 for(const [b,pin]of [[pristine,cfg.baseIndex],[base,cfg.dualIndex],[candidate,cfg.candidateIndex]]){assert.equal(sha(b),pin.sha256);assert.equal(blob(b),pin.blob);assert.equal(b.length,pin.bytes)}
 const entries=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(s=>{const [m,p]=s.split('\t');return[p,m.split(' ')[2]]}));
 server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
 if(media.test(name)){current.blockedMedia++;res.writeHead(403).end();return}
 let data;if(name==='/index.html')data=current.variant==='baseline'?base:candidate;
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
 for(const [variant,pin]of [['baseline',cfg.dualIndex],['candidate',cfg.candidateIndex]]){
 current={variant,status:'RUNNING',sources:{},missing:[],errors:[],blockedMedia:0};report.runs.push(current);report.status='RUNNING';save();
 const log=path.join(out,variant+'.log'),chunks=[],stream=fs.createWriteStream(log);
 const env={...process.env,QA_ORIGIN:origin,EXPECT_INDEX:pin.blob,QA_SPEEDS:cfg.workload.QA_SPEEDS,QA_SECONDS:cfg.workload.QA_SECONDS,QA_NIGHT_HUNT:cfg.workload.QA_NIGHT_HUNT,QA_FINAL04:cfg.workload.QA_FINAL04,QA_TEAM_COMBO:cfg.workload.QA_TEAM_COMBO,QA_HERO_SLOT:cfg.workload.QA_HERO_SLOT,PET:cfg.workload.PET,QA_SCENARIO:cfg.workload.QA_SCENARIO,QA_MEMORY:'0'};
 // Remove inherited optional scenario overrides to guarantee identical run inputs.
 delete env.QA_EVOLUTION;delete env.QA_PET_ROSTER;delete env.CLASSIC_VENDOR_DIR;
 const child=cp.spawn(process.execPath,[path.join(here,'classic-fast-auto-qa-parity.cjs'),cfg.workload.args],{cwd:repo,env,stdio:['ignore','pipe','pipe']});
 const started=Date.now();const status=await new Promise((resolve,reject)=>{child.stdout.on('data',b=>{chunks.push(b);stream.write(b);process.stdout.write(b)});child.stderr.on('data',b=>{stream.write(b);process.stderr.write(b)});child.on('error',reject);child.on('close',(code,signal)=>{stream.end();resolve({code,signal})})});
 current.child=status;current.wallMs=Date.now()-started;
 const lines=Buffer.concat(chunks).toString('utf8').split('\n'),rows=lines.filter(l=>l.startsWith('{')).map(JSON.parse).filter(r=>Object.hasOwn(r,'winner'));
 current.routeEvidence=lines.filter(l=>l.startsWith('ROUTE_EVIDENCE ')).map(l=>JSON.parse(l.slice(15)));
 current.result=rows[0];current.status=status.code===0&&rows.length===1&&rows[0]?.over&&rows[0]?.settled&&rows[0]?.authority?.sha256&&!current.errors.length?'OBSERVED':'HOLD';save();
 assert.equal(current.status,'OBSERVED',variant+' full match not verified');
 assert.equal(current.result.initial.teams.join(','),'5,5');assert.ok(current.result.baseHp.some(x=>x<=0));
 assert.ok(Object.entries(current.sources).some(([name,row])=>name.startsWith('/index.html?')&&row.blob===pin.blob),'exact actual index response absent');
 }
 const [a,b]=report.runs;
 // Compare every existing FAST field, plus new authority and sequence digest; no timing/heap claim.
 const normalized=r=>{const {wallMs,qaHeap,defenseWitness,...rest}=r;return rest;};
 const A=normalized(a.result),B=normalized(b.result),wa=a.result.shelterWitness,wb=b.result.shelterWitness,da=a.result.defenseWitness,db=b.result.defenseWitness;
 report.defenseWitness={dual:da,triple:db};
 report.gates={
  shelterObserved:wa?.observed===true&&wb?.observed===true&&wa.start.optionCount>=8&&wb.start.optionCount>=8,
  shelterCountsConserved:wa?.selectionDirectCalls===wb?.selectionDirectCalls&&wa?.totalShelterDirectCalls===wb?.totalShelterDirectCalls&&Number.isInteger(wa?.selectionDirectCalls),
  terminalBoth:a.result.over&&b.result.over&&a.result.settled&&b.result.settled,sourceExact:!report.errors.length,
  authoritySHA:A.authority.sha256===B.authority.sha256,traceSHA:A.authority.traceSha256===B.authority.traceSha256,
  targetEventCount:A.authority.targetTrace.count===B.authority.targetTrace.count,hitEventCount:A.authority.hitTrace.count===B.authority.hitTrace.count,
  naturalEligibleAndContacts:da?.eligibleCalls>0&&db?.eligibleCalls===da.eligibleCalls&&da.contacts>0&&db.contacts===da.contacts&&da.rows===da.eligibleCalls&&db.rows===db.eligibleCalls,
  orderedEligibleSHA:typeof da?.orderedEligibleSha256==='string'&&da.orderedEligibleSha256===db?.orderedEligibleSha256,
  farWorkRemoved:da?.farCalls>0&&db?.farCalls===0&&da.calls===da.eligibleCalls+da.farCalls&&db.calls===db.eligibleCalls,
  heroSubsetAndWorkReduced:db?.nonHeroListCalls===0&&da?.nonHeroListCalls>0&&db.listLengths<da.listLengths
 };
 try{assert.deepEqual(A,B);report.gates.allExistingAndAuthorityFields=true}catch(e){report.gates.allExistingAndAuthorityFields=false;report.diff=e.message.slice(0,20000)}
 report.status=Object.values(report.gates).every(Boolean)?'TRIPLE_AUTHORITY_AND_HERO_DEFENSE_WITNESS_PASS_HOLD_RENDER_PHONE':'HOLD';save();console.log(report.status,JSON.stringify(report.gates));
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{if(server)await new Promise(r=>server.close(r));if(report.status!=='TRIPLE_AUTHORITY_AND_HERO_DEFENSE_WITNESS_PASS_HOLD_RENDER_PHONE')process.exitCode=1}
})()
