'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {scopeFingerprint,validateFullJobs,readReuseReceipt,findRecentGenericReceipt}=require('../scripts/classic-ci-scope.cjs');
const H='a'.repeat(40),M='b'.repeat(40),A='c'.repeat(40),W='d'.repeat(40),X='e'.repeat(40),Y='f'.repeat(40),repo='xxxvampgirls-cmd/LAST-CITY-updates';
const row=(path,hash=X)=>'100644 blob '+hash+'\t'+path+'\0';
const fingerprints=(changes={},refs='')=>scopeFingerprint((...args)=>{
 if(args[0]==='ls-tree')return row('arena/index.html',changes.runtime??X)+row('tests/classic-browser.cjs',changes.test??X)+row('.github/workflows/classic-browser.yml',changes.workflow??X)+row('scripts/classic-ci-scope.cjs',changes.guard??X)+row('tests/smart-combat-ui/new/native.cjs',changes.target??X)+row('TASK_QUEUE.md',changes.doc??X);
 if(args[0]==='rev-parse')return args[1].endsWith(':arena')?A:W;
 if(args[0]==='grep')return refs;
 throw Error(args.join(' '));
},M);
test('fingerprint excludes only independent fixtures and known coordination notes; every actual generic input counts',()=>{
 const a=fingerprints();
 assert.equal(a.fingerprint,fingerprints({target:Y,doc:Y}).fingerprint);
 for(const key of ['runtime','test','workflow','guard'])assert.notEqual(a.fingerprint,fingerprints({[key]:Y}).fingerprint);
 assert.throws(()=>fingerprints({},M+':tests/classic-browser.cjs\0'),/references/i);
});
const required={
 'qa-scope':['Exact generic CI scope (fail closed to full)'],
 'browser':['Run node tests/classic-browser.cjs'],
 'browser-preflight':['Run node scripts/classic-hero-cache-manifest.cjs --check','Run node --test tests/classic-match-hero-cache.test.mjs tests/classic-archive-exclusion.test.cjs','Run node --test tests/classic-kickoff.test.cjs tests/classic-recall.test.cjs','Run node --test tests/classic-premium-mixer.cjs tests/classic-menu-music.test.cjs','Run node tests/classic-premium-browser.cjs','Run node --test tests/classic-lobby-maprail.cjs','Run node --test tests/classic-experiment-defaults.cjs tests/classic-nav-cost-prune.test.cjs','Run node tests/classic-lobby-maprail-browser.cjs','Run node --test tests/classic-ice-highlands.test.cjs tests/classic-ice-wind.test.cjs tests/classic-snow-tracks.test.mjs tests/ice-citadel-art.test.mjs tests/ice-summit-art.test.mjs','Run node tests/classic-map-strategy-browser.cjs','Run node --test tests/classic-recorded-contacts.cjs','Run node tests/classic-recorded-contact-browser.cjs','Run node --test tests/classic-frontline-audio.cjs','Run node tests/classic-frontline-audio-browser.cjs','Run node tests/classic-loader.cjs'],
 'classic-stage (audio)':['Combat and economy audio'],
 'classic-stage (lobby)':['Real lobby choreography','Bilingual mobile UI, gameplay and development status'],
 'classic-stage (behavior)':['Companions and neutral encounters'],
 'classic-stage (behavior-pets)':['Companion personality and rig regression'],
 'classic-stage (behavior-final04)':['Grounded hero death regression','Final04 Sakura model preview'],
 'classic-stage (frame-pacing)':['Night Hunt and squirrel presentation','Foreground frame timing'],
 'classic-stage (minion-readability)':['Readable minions in mobile Sakura combat','Actual shader lifetime and preflight','Third-person camera and MOBA default','Recorded 3D match footage','Earned companion cosmetic showcase','Unified progression and legacy reward presentation']
};
const jobs=Object.entries(required).map(([name,steps],i)=>({id:i+1,name,status:'completed',conclusion:'success',steps:steps.map(name=>({name,status:'completed',conclusion:'success'}))}));
test('all ten real jobs must pass with required actual step successes, not skipped/cancelled or synthetic green',()=>{
 assert.equal(validateFullJobs(jobs),true);
 for(const bad of [jobs.slice(0,-1),jobs.map((j,i)=>i===1?{...j,conclusion:'skipped'}:j),jobs.map((j,i)=>i===6?{...j,steps:j.steps.slice(0,-1)}:j),jobs.map((j,i)=>i===3?{...j,steps:j.steps.map(s=>({...s,conclusion:'skipped'}))}:j),jobs.concat(jobs[0])])assert.equal(validateFullJobs(bad),false);
});
const fp={fingerprint:'1'.repeat(64),arena:A,workflow:W};
const receipt={schema:2,mode:'full',runId:123,head:H,merge:M,...fp};
const run={id:123,event:'pull_request',head_branch:'dot/classic-1811-lab046-playable',head_sha:H,name:'Classic browser match',path:'.github/workflows/classic-browser.yml',status:'completed',conclusion:'success',repository:{full_name:repo},head_repository:{full_name:repo}};
test('only exact immutable full receipt from workflow log can be reused',()=>{
 const log='2027-01-01T00:00:00Z QA_REUSE_RECEIPT '+JSON.stringify(receipt);
 assert.deepEqual(readReuseReceipt(log,run,fp),receipt);
 for(const x of [{mode:'reused'},{runId:124},{fingerprint:'2'.repeat(64)},{head:Y},{merge:'bad'},{arena:Y},{workflow:Y}])assert.equal(readReuseReceipt('QA_REUSE_RECEIPT '+JSON.stringify({...receipt,...x}),run,fp),null);
 assert.equal(readReuseReceipt(log+'\n'+log,run,fp),null);
});
test('API selector checks exact same-repo run and full real jobs before reading receipt; fail closed on unavailable or fabricated data',async()=>{
 const api=async(path,mode)=>{if(path.includes('/runs?'))return {workflow_runs:[run]};if(path.endsWith('/jobs?filter=latest'))return {jobs};if(mode==='text')return 'QA_REUSE_RECEIPT '+JSON.stringify(receipt);throw Error(path)};
 const r=await findRecentGenericReceipt(api,fp,999);assert.equal(r.runId,123);
 for(const b of [async()=>{throw Error('offline')},async(path,mode)=>path.includes('/runs?')?{workflow_runs:[{...run,head_repository:{full_name:'other/repo'}}]}:api(path,mode),async(path,mode)=>path.endsWith('/jobs?filter=latest')?{jobs:jobs.slice(0,-1)}:api(path,mode)])assert.equal(await findRecentGenericReceipt(b,fp,999),null);
 assert.equal(await findRecentGenericReceipt(api,fp,123),null);
});
const {exactCurrentScope}=require('../scripts/classic-ci-scope.cjs');
const P='1'.repeat(40),MAIN='2'.repeat(40),STALE='3'.repeat(40);
function exactFixture({note='Scoped native fixture [CF-Pages-Skip] [skip render]',changes='A\0tests/smart-combat-ui/next.cjs\0',mainChanges='M\0TASK_QUEUE.md\0',base=STALE,comparison={status:'ahead',behind_by:0,merge_base_commit:{sha:STALE},base_commit:{sha:STALE}}}={}){
 const event={number:223,pull_request:{number:223,title:'TEST ONLY',body:'Preview only',head:{sha:H,ref:'dot/classic-1811-lab046-playable',repo:{full_name:repo}},base:{sha:base,ref:'main',repo:{full_name:repo}}}};
 const git=(...a)=>{
  if(a[0]==='rev-parse')return a[1]==='HEAD'?M:a[1]==='FETCH_HEAD'?MAIN:a[1].endsWith(':arena')?A:W;
  if(a[0]==='cat-file')return 'tree '+A+'\n'+(a[2]===M?[MAIN,H]:[P]).map(x=>'parent '+x).join('\n')+'\n\n';
  if(a[0]==='config')return 'https://github.com/'+repo;
  if(a[0]==='ls-remote')return MAIN+'\trefs/heads/main';
  if(a[0]==='fetch')return '';
  if(a[0]==='merge-base')throw Error('historic base beyond shallow history');
  if(a[0]==='ls-tree')return row('arena/index.html')+row('tests/classic-browser.cjs')+row('scripts/classic-ci-scope.cjs')+row('.github/workflows/classic-browser.yml')+row('TASK_QUEUE.md');
  if(a[0]==='grep')return '';
  if(a[0]==='show')return note;
  if(a[0]==='diff')return a.includes(P)?changes:mainChanges;
  throw Error(a.join(' '));
 };
 return {git,event,eventName:'pull_request',mergeSha:M,api:async()=>comparison};
}
test('stale event base requires authenticated exact ancestry, not merely an asserted parent; releases or runtime changes cannot reuse',async()=>{
 const a=await exactCurrentScope(exactFixture());assert.equal(a.eligible,true);assert.match(a.relation,/GitHub compare/);
 for(const x of [{changes:'M\0arena/index.html\0'},{note:'Release candidate [CF-Pages-Skip] [skip render]'},{note:'unmarked'},{mainChanges:'M\0unknown.txt\0'}])assert.equal((await exactCurrentScope(exactFixture(x))).eligible,false);
 for(const x of [{comparison:{status:'diverged',behind_by:1,merge_base_commit:{sha:Y},base_commit:{sha:STALE}}},{comparison:{status:'ahead',behind_by:0,merge_base_commit:{sha:Y},base_commit:{sha:STALE}}}])await assert.rejects(()=>exactCurrentScope(exactFixture(x)),/ancestry/);
 const e=exactFixture();e.event.pull_request.head.repo.full_name='other/repo';await assert.rejects(()=>exactCurrentScope(e),/not authorized/);
});

const HEAD260='dot/qa-190-next6-combined',BASE260='dot/release-190-unified',REPO260_ID=1494990920;
function exact260({opts={},parent=MAIN,mergeTree=A,headTree=A,remote=MAIN,base=MAIN,changes='A\0tests/smart-combat-ui/next.cjs\0',mainChanges='',note='Scoped native fixture [CF-Pages-Skip] [skip render]'}={}){
 const ctx=exactFixture({base,changes,mainChanges,note,...opts});
 const p=ctx.event.pull_request;p.number=ctx.event.number=260;p.head.ref=HEAD260;p.base.ref=BASE260;p.head.repo.id=p.base.repo.id=REPO260_ID;
 const git=ctx.git;
 ctx.git=(...a)=>{
  if(a[0]==='ls-remote')return remote+'\trefs/heads/'+BASE260;
  if(a[0]==='cat-file'&&a[2]===H)return 'tree '+headTree+'\nparent '+parent+'\n\n';
  if(a[0]==='rev-parse'&&a[1]===M+'^{tree}')return mergeTree;
  if(a[0]==='rev-parse'&&a[1]===H+'^{tree}')return headTree;
  if(a[0]==='diff')return a.includes(parent)&&a.includes(H)?changes:mainChanges;
  return git(...a);
 };return ctx;
}
test('PR260 separately authorized: exact remote branch, exact direct parent and immutable merge tree, only scoped test additions/modifications',async()=>{
 const x=await exactCurrentScope(exact260());assert.equal(x.eligible,true);assert.equal(x.scope,'pr260');
 const child=exact260({parent:P,opts:{comparison:{status:'ahead',behind_by:0,merge_base_commit:{sha:MAIN},base_commit:{sha:MAIN}}}});
 assert.equal((await exactCurrentScope(child)).eligible,true);

 for(const changes of ['M\0arena/index.html\0','M\0arena/assets/test.glb\0','M\0.github/workflows/classic-browser.yml\0','M\0.github/workflows/classic-pr229-targeted.yml\0','M\0scripts/classic-ci-scope.cjs\0','M\0tests/classic-ci-reuse.test.cjs\0','M\0TASK_QUEUE.md\0','D\0tests/smart-combat-ui/next.cjs\0','M\0tests/classic-browser.cjs\0',''])assert.equal((await exactCurrentScope(exact260({changes}))).eligible,false);
 for(const args of [{parent:P},{mergeTree:Y},{remote:Y},{base:STALE},{mainChanges:'M\0TASK_QUEUE.md\0'}])await assert.rejects(()=>exactCurrentScope(exact260(args)));
 for(const note of ['unmarked','[release] [CF-Pages-Skip] [skip render]'])assert.equal((await exactCurrentScope(exact260({note}))).eligible,false);
 for(const [side,key,value] of [['base','ref','main'],['head','ref','anything'],['head','repo',{full_name:'other/repo'}],['base','repo',{full_name:'other/repo'}]]){const e=exact260();e.event.pull_request[side][key]=value;await assert.rejects(()=>exactCurrentScope(e),/not authorized/);}
});
test('PR260 fingerprint never excludes workflows, guard, or notes; excludes only targeted test files',()=>{
 const make=(change={})=>scopeFingerprint((...a)=>{
  if(a[0]==='ls-tree')return row('arena/index.html')+row('tests/classic-browser.cjs')+row('scripts/classic-ci-scope.cjs',change.guard??X)+row('.github/workflows/classic-browser.yml')+row('.github/workflows/classic-pr229-targeted.yml',change.workflow??X)+row('TASK_QUEUE.md',change.doc??X)+row('tests/smart-combat-ui/a.cjs',change.target??X);
  if(a[0]==='rev-parse')return a[1].endsWith(':arena')?A:W;if(a[0]==='grep')return '';throw Error(a.join(' '));
 },M,'pr260');
 const a=make();assert.equal(a.fingerprint,make({target:Y}).fingerprint);
 for(const key of ['workflow','guard','doc'])assert.notEqual(a.fingerprint,make({[key]:Y}).fingerprint);
});
test('PR260 receipt requires exact branch, PR identity, run metadata, full real all-ten jobs and scope-specific receipt',async()=>{
 const pr={number:260,head:{ref:HEAD260,sha:H,repo:{id:REPO260_ID,full_name:repo}},base:{ref:BASE260,sha:MAIN,repo:{id:REPO260_ID,full_name:repo}}};
 const r={...run,head_branch:HEAD260,pull_requests:[pr],repository:{id:REPO260_ID,full_name:repo},head_repository:{id:REPO260_ID,full_name:repo}}, q={...receipt,scope:'pr260',base:MAIN};
 const fn=(r0=r,q0=q,j0=jobs)=>async(path,mode)=>{if(path.includes('/runs?')){assert.match(path,/dot%2Fqa-190-next6-combined/);return {workflow_runs:[r0]};}if(path.endsWith('/jobs?filter=latest'))return {jobs:j0};if(mode==='text')return 'QA_REUSE_RECEIPT '+JSON.stringify(q0);throw Error(path);};
 assert.equal((await findRecentGenericReceipt(fn(),{...fp,parent:H,base:MAIN},999,'pr260')).runId,123);
 for(const r0 of [{...r,pull_requests:[]},{...r,head_branch:run.head_branch},{...r,pull_requests:[{...pr,number:223}]},{...r,pull_requests:[{...pr,base:{...pr.base,ref:'main'}}]},{...r,pull_requests:[{...pr,head:{...pr.head,sha:Y}}]}])assert.equal(await findRecentGenericReceipt(fn(r0),{...fp,parent:H,base:MAIN},999,'pr260'),null);
 for(const q0 of [{...q,scope:undefined},{...q,scope:'pr223'},{...q,base:STALE},{...q,mode:'reused'},{...q,fingerprint:'2'.repeat(64)}])assert.equal(await findRecentGenericReceipt(fn(r,q0),{...fp,parent:H,base:MAIN},999,'pr260'),null);
 assert.equal(await findRecentGenericReceipt(fn(r,q,jobs.slice(0,-1)),{...fp,parent:H,base:MAIN},999,'pr260'),null);
 assert.equal(await findRecentGenericReceipt(fn(),{...fp,parent:Y,base:MAIN},999,'pr260'),null);
 assert.equal(await findRecentGenericReceipt(fn(),{...fp,parent:H,base:STALE},999,'pr260'),null);
});

test('PR260 diagnostics distinguish exact rejection stages without raw API data or widening predicates',async()=>{
 const pr={number:260,head:{ref:HEAD260,sha:H,repo:{id:REPO260_ID,full_name:repo}},base:{ref:BASE260,sha:MAIN,repo:{id:REPO260_ID,full_name:repo}}};
 const r={...run,head_branch:HEAD260,pull_requests:[pr],repository:{id:REPO260_ID,full_name:repo},head_repository:{id:REPO260_ID,full_name:repo}},q={...receipt,scope:'pr260',base:MAIN},f={...fp,parent:H,base:MAIN};
 const secret='PRIVATE_TOKEN_SHOULD_NEVER_APPEAR',normalLog='QA_REUSE_RECEIPT '+JSON.stringify(q);
 const mk=(list=[r],jobRows=jobs,log=normalLog,stage='')=>async(path,mode)=>{
  if(path.includes('/runs?')){if(stage==='list')throw Error(secret);return {workflow_runs:list};}
  if(path.endsWith('/jobs?filter=latest')){if(stage==='jobs')throw Error(secret);return {jobs:jobRows};}
  if(mode==='text'){if(stage==='logs')throw Error(secret);return log;}throw Error(secret);
 };
 const check=async(code,api,fp0=f,id=999)=>{const d={events:[]};assert.equal(await findRecentGenericReceipt(api,fp0,id,'pr260',d),null);assert.ok(d.events.some(x=>x.code===code),JSON.stringify(d));assert.ok(!JSON.stringify(d).includes(secret));assert.ok(d.events.every(x=>Object.keys(x).every(k=>['code','runId'].includes(k))));};
 await check('api-unavailable',null);await check('run-list-request-failed',mk([r],jobs,normalLog,'list'));await check('run-list-shape',async()=>({workflow_runs:{secret}}));await check('run-list-empty',mk([]));await check('run-shape-error',mk([null,r]));
 await check('self-run',mk(),f,123);await check('run-id',mk([{...r,id:secret}]));
 for(const [key,value,code] of [['status','queued','run-not-success'],['event','push','run-event'],['name','unknown','run-workflow-name'],['path',secret,'run-workflow-path'],['head_branch','main','run-head-branch'],['repository',{full_name:secret},'run-repository'],['head_repository',null,'run-head-repository'],['head_sha','bad','run-head-sha']])await check(code,mk([{...r,[key]:value}]));
 await check('pr-count-or-shape',mk([{...r,pull_requests:[]}]));
 for(const [p0,code] of [[{...pr,number:223},'pr-number'],[{...pr,head:{...pr.head,ref:'main'}},'pr-head-ref'],[{...pr,head:{...pr.head,sha:Y}},'pr-head-sha'],[{...pr,base:{...pr.base,ref:'main'}},'pr-base-ref'],[{...pr,base:{...pr.base,sha:'bad'}},'pr-base-sha'],[{...pr,head:{...pr.head,repo:{url:secret}}},'pr-head-repo'],[{...pr,base:{...pr.base,repo:null}},'pr-base-repo']])await check(code,mk([{...r,pull_requests:[p0]}]));
 await check('receipt-not-direct-parent',mk(),{...f,parent:Y});await check('receipt-different-base',mk(),{...f,base:STALE});
 await check('jobs-request-failed',mk([r],jobs,normalLog,'jobs'));await check('jobs-count-or-shape',mk([r],jobs.slice(0,-1)));
 await check('jobs-required-step',mk([r],jobs.map((j,i)=>i===0?{...j,steps:[]}:j)));
 await check('jobs-not-success',mk([r],jobs.map((j,i)=>i===0?{...j,conclusion:'skipped'}:j)));
 await check('logs-request-failed',mk([r],jobs,normalLog,'logs'));await check('receipt-line-count',mk([r],jobs,secret));await check('receipt-parse',mk([r],jobs,'QA_REUSE_RECEIPT '+secret));await check('receipt-log-shape',mk([r],jobs,{secret}));
 for(const [key,value,code] of [['mode','reused','receipt-schema-or-mode'],['runId',124,'receipt-run-id'],['head',Y,'receipt-head'],['merge','bad','receipt-merge'],['fingerprint','2'.repeat(64),'receipt-fingerprint'],['arena',Y,'receipt-arena'],['workflow',Y,'receipt-workflow'],['scope','pr223','receipt-scope'],['base',STALE,'receipt-base']])await check(code,mk([r],jobs,'QA_REUSE_RECEIPT '+JSON.stringify({...q,[key]:value})));
 const yes={events:[]};assert.equal((await findRecentGenericReceipt(mk(),f,999,'pr260',yes)).runId,123);assert.deepEqual(yes.events,[{code:'accepted',runId:123}]);
});
test('recognized PR260 eligibility diagnostics do not relax scope or release checks',async()=>{
 for(const [opts,why] of [[{note:'unmarked'},'missing-skip-markers'],[{note:'[release] [CF-Pages-Skip] [skip render]'},'release-marker'],[{changes:''},'empty-head-diff'],[{changes:'M\0arena/index.html\0'},'outside-fixture-scope']]){
  const q=await exactCurrentScope(exact260(opts));assert.equal(q.eligible,false);assert.equal(q.ineligibleReason,why);
 }
 const a=await exactCurrentScope(exact260());assert.equal(a.eligible,true);assert.equal(a.ineligibleReason,null);
});

test('PR260 actual moving associated head is accepted only as exact authenticated current head, never as the tested old run head', async()=>{
 const current=Y, pr={number:260,head:{ref:HEAD260,sha:current,repo:{id:REPO260_ID,url:'https://api.github.com/repos/'+repo}},base:{ref:BASE260,sha:MAIN,repo:{id:REPO260_ID,url:'https://api.github.com/repos/'+repo}}};
 const r={...run,head_branch:HEAD260,pull_requests:[pr],repository:{id:REPO260_ID,full_name:repo},head_repository:{id:REPO260_ID,full_name:repo}};
 const q={...receipt,scope:'pr260',base:MAIN}, f={...fp,head:current,parent:H,base:MAIN};
 const mk=(run0=r,q0=q,jobRows=jobs)=>async(path,mode)=>path.includes('/runs?')?{workflow_runs:[run0]}:path.endsWith('/jobs?filter=latest')?{jobs:jobRows}:mode==='text'?'QA_REUSE_RECEIPT '+JSON.stringify(q0):null;
 const d={events:[]};assert.equal((await findRecentGenericReceipt(mk(),f,999,'pr260',d))?.head,H);assert.deepEqual(d.events,[{code:'pr-head-current-authenticated',runId:123},{code:'accepted',runId:123}]);
 for(const v of [undefined,null,'bad',X,[current]])assert.equal(await findRecentGenericReceipt(mk({...r,pull_requests:[{...pr,head:{...pr.head,sha:v}}]}),f,999,'pr260'),null);
 for(const head of [undefined,null,X])assert.equal(await findRecentGenericReceipt(mk(),{...f,head},999,'pr260'),null);
 for(const key of ['repository','head_repository'])for(const id of [undefined,0,123])assert.equal(await findRecentGenericReceipt(mk({...r,[key]:{id,full_name:repo}}),f,999,'pr260'),null);
 for(const key of ['head','base'])for(const id of [undefined,0,123])assert.equal(await findRecentGenericReceipt(mk({...r,pull_requests:[{...pr,[key]:{...pr[key],repo:{...pr[key].repo,id}}}]}),f,999,'pr260'),null);
 for(const patch of [{head:current},{base:STALE},{mode:'reused'},{fingerprint:'2'.repeat(64)},{arena:X},{workflow:X}])assert.equal(await findRecentGenericReceipt(mk(r,{...q,...patch}),f,999,'pr260'),null);
 assert.equal(await findRecentGenericReceipt(mk(),{...f,parent:X},999,'pr260'),null);
 assert.equal(await findRecentGenericReceipt(mk(r,q,jobs.slice(0,-1)),f,999,'pr260'),null);
 for(const key of ['head','base']){const ctx=exact260();ctx.event.pull_request[key].repo.id=123;await assert.rejects(()=>exactCurrentScope(ctx),/not authorized/);}
});
