// Exact same stock FAST AUTO QA A/B/A2: static lane segment geometry reuse, no render/FPS claim.
// Every non-index arena response remains the exact committed candidate source.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),http=require('node:http'),{execFileSync,spawn}=require('node:child_process');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const base='ed186c52f13551f4da40d36985b53e5649ff76d8',oldIndex='9d5dc471642b4688542c837a16e1fb609990d3ce',newIndex='5b12b886260c476d241e594fe91eefaa352a1fdb',runner='69af5e0976082098c702d21a8af1bf5923c0395e';
const execGit=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:20*1024*1024}),git=(...a)=>execGit(...a).toString(),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const source=fs.readFileSync(path.join(repo,'scripts/classic-fast-auto-qa.cjs')),old=execGit('show',base+':arena/index.html'),candidate=fs.readFileSync(path.join(root,'index.html'));
assert.equal(blob(source),runner);assert.equal(blob(old),oldIndex);assert.equal(blob(candidate),newIndex);assert.equal(git('diff','--name-only',base,'--','arena').trim(),'arena/index.html');
const replace=(src,a,b)=>{assert.equal(src.split(a).length,2,'exact runner anchor '+a.slice(0,50));return src.replace(a,b)};
let actual=source.toString();
actual=replace(actual," const res=await page.goto(origin+"," await page.route(/\\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\\?|$)/i,r=>r.abort('blockedbyclient'));\n const res=await page.goto(origin+");
actual=replace(actual,"(productionPreview==='1'?'&productionPreview=1':'')","(productionPreview==='1'?'&productionPreview=1&phase3=1&phase4=1&phase5=1&shoalSurface=1':'')");
if(process.argv.includes('--verify-routes')){console.log('exact A/B source, baseline tree, existing stock runner anchors verified');process.exit(0)}
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm'};
const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [m,n]=x.split('\t');return [n,m.split(' ')[2]]}));
let chosen=old,chosenHash=oldIndex;
const serve=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),n=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname).slice(1),f=path.resolve(root,n);if(media.test(n)){res.writeHead(403).end();return}if(!f.startsWith(root+path.sep)||!tree.has('arena/'+n)||!fs.existsSync(f)){res.writeHead(404).end();return}const b=n==='index.html'?chosen:fs.readFileSync(f);assert.equal(blob(b),n==='index.html'?chosenHash:tree.get('arena/'+n));res.writeHead(200,{'Content-Type':mime[path.extname(f).slice(1)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)}catch(e){res.writeHead(409).end()}});
(async()=>{const tmp=path.join(repo,'scripts','.next5-lane-geometry-ab.cjs');fs.mkdirSync(out,{recursive:true});const results=[];
 try{fs.writeFileSync(tmp,actual,{flag:'wx'});await new Promise(r=>serve.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+serve.address().port;
 for(const [label,b,h] of [['A',old,oldIndex],['B',candidate,newIndex],['A2',old,oldIndex]]){chosen=b;chosenHash=h;let log='';const code=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,[tmp,'0:0:137'],{cwd:repo,env:{...process.env,QA_ORIGIN:origin,EXPECT_INDEX:h,QA_NEXT_CONTROLS:'1',QA_PRODUCTION_PREVIEW:'1',QA_NIGHT_HUNT:'1',QA_SPEEDS:'30'}});p.stdout.on('data',v=>{log+=v;process.stdout.write(v)});p.stderr.on('data',v=>{log+=v;process.stderr.write(v)});p.on('error',reject);p.on('exit',resolve)});fs.writeFileSync(path.join(out,label+'.log'),log);assert.equal(code,0,'stock QA failed '+label);const r=log.split('\n').filter(x=>x.startsWith('{')).map(JSON.parse).find(x=>Object.hasOwn(x,'winner'));assert.ok(r?.over&&r.settled&&r.initial.teams.join()==='5,5'&&!r.metrics.damagedProtectedStructure);results.push({label,index:h,result:r});}
 const sig=({wallMs,qaHeap,...r})=>r;assert.deepEqual(sig(results[0].result),sig(results[1].result),'A/B stock authority differs');assert.deepEqual(sig(results[0].result),sig(results[2].result),'A/A2 stock authority not reproducible');
 const [a,b,a2]=results.map(x=>x.result.wallMs),fastest=Math.min(a,a2),pct=100*(1-b/fastest);
 const receipt={scope:'Same exact stock natural 5v5 simulation, real CPU wall not GPU or mobile FPS',base,oldIndex,newIndex,runner,results,wallMs:{a,b,a2},exactParity:true,relativeToFastestBaselinePercent:pct,materialGain:b<=fastest*.98,baselineProfileClosestFCalls:1592291,baselineProfileAlongCalls:1603485};
 fs.writeFileSync(path.join(out,'lane-geometry-ab-receipt.json'),JSON.stringify(receipt,null,2));console.log('LANE_GEOMETRY_AB',JSON.stringify({wallMs:receipt.wallMs,exactParity:true,materialGain:receipt.materialGain,relativeToFastestBaselinePercent:pct,time:results[0].result.time,score:results[0].result.score,baseHp:results[0].result.baseHp,navSearches:results[0].result.navSearches,navExpanded:results[0].result.navExpanded}));assert.ok(receipt.materialGain,'material CPU gain not proved against both baseline runs; HOLD');
 }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);await new Promise(r=>serve.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});

