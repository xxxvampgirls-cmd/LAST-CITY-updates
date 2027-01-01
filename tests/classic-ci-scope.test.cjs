'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {BASE,WORKFLOW,buildWorkflow,parseDiff,decide,targeted,EVENT_BASE_WITNESS}=require(fs.existsSync(path.join(__dirname,'classic-ci-scope.cjs'))?'./classic-ci-scope.cjs':'../scripts/classic-ci-scope.cjs');
const H='a'.repeat(40),M='b'.repeat(40),P='c'.repeat(40),B='d'.repeat(40),A='e'.repeat(40),G='f'.repeat(40);
const original=fs.existsSync(path.join(__dirname,'classic-browser.original.yml'))?fs.readFileSync(path.join(__dirname,'classic-browser.original.yml'),'utf8'):execFileSync('git',['show',BASE.merge+':'+WORKFLOW],{encoding:'utf8'}),expected=buildWorkflow(original);
const event={number:223,pull_request:{number:223,title:'TEST ONLY',body:'Preview only',head:{sha:H,repo:{full_name:'xxxvampgirls-cmd/LAST-CITY-updates'},ref:'dot/classic-1811-lab046-playable'},base:{sha:B,repo:{full_name:'xxxvampgirls-cmd/LAST-CITY-updates'},ref:'main'}}};
function fixture({headChanges='A\0tests/factory-real-production-new/run.cjs\0',baselineChanges='A\0tests/factory-real-production-new/run.cjs\0M\0'+WORKFLOW+'\0A\0scripts/classic-ci-scope.cjs\0A\0tests/classic-ci-scope.test.cjs\0',mergedChanges=baselineChanges,mainChanges='',message='Test [CF-Pages-Skip] [skip render]',arena=A,workflow=expected,headParent=P,mergedParents=[B,H],throws=false,refs='',actualMain=B,eventBase=B,ancestorPairs=[],remote='https://github.com/xxxvampgirls-cmd/LAST-CITY-updates',fetchHead=actualMain}={}){
 const git=(...x)=>{if(throws)throw Error('missing');
 if(x[0]==='cat-file')return 'tree '+A+'\n'+(x[2]===M?mergedParents:headParent.split(/\s+/)).map(y=>'parent '+y).join('\n')+'\n\nfixture';
 if(x[0]==='config')return remote;
 if(x[0]==='ls-remote')return actualMain+'\trefs/heads/main\n';
 if(x[0]==='fetch')return '';
 if(x[0]==='merge-base'){if(ancestorPairs.some(([a,b])=>x[2]===a&&x[3]===b))return '';throw Error('unrelated ancestor');}
 if(x[0]==='show'&&x[2]==='--format=%B')return message;
 if(x[0]==='show')return x[1].startsWith(BASE.merge+':')?original:workflow;
 if(x[0]==='rev-parse'){
  if(x[1]==='HEAD')return M;
  if(x[1]==='FETCH_HEAD')return fetchHead;
  if(x[1]===BASE.merge+':'+WORKFLOW)return BASE.workflow;
  if(x[1].endsWith(':arena/index.html'))return BASE.index;
  if(x[1].endsWith(':arena'))return x[1]===M+':arena'?arena:A;
  return G;
 }
 if(x[0]==='grep')return refs;
 if(x[0]==='diff'){const pair=x.slice(-3,-1).join(' ');
  if(pair===P+' '+H)return headChanges;if(pair===BASE.head+' '+H)return baselineChanges;if(pair===BASE.merge+' '+M)return mergedChanges;if(pair===H+' '+M)return mainChanges;
 }
 throw Error(x.join(' '));};
 const e=structuredClone(event);e.pull_request.base.sha=eventBase;return {git,event:e,eventName:'pull_request',mergeSha:M};
}
test('exact approved PR fixture-only, entire runtime same, prior 6/6 explicit reuse',()=>{const r=decide(fixture());assert.equal(r.run_full,false,JSON.stringify(r));assert.equal(r.baselineRun,52941149254);assert.equal(r.arenaTree,A);assert.match(r.reason,/NOT newly run/);});
test('every unknown, release, changed arena, generic tests or workflow, empty diff, missing parent, deletion runs full',()=>{for(const x of [
 {headChanges:''},{headChanges:'M\0arena/index.html\0'},{headChanges:'M\0tests/classic-browser.cjs\0'},{headChanges:'M\0'+WORKFLOW+'\0'},{headChanges:'D\0tests/smart-combat-ui/old.cjs\0'},
 {headChanges:'M\0tests/factory-real-production/run.cjs\0'},{headChanges:'M\0package-lock.json\0'},{message:'Release candidate [CF-Pages-Skip] [skip render]'},{message:'test fixtures only'},{arena:'1'.repeat(40)},{workflow:expected+'# changed'},{mergedChanges:'M\0scripts/classic-fast-auto-qa.cjs\0'},{mainChanges:'M\0arena/foo.js\0'},{baselineChanges:'M\0tests/classic-browser.cjs\0'},{mergedParents:[P,H]},{headParent:P+' '+B},{throws:true},{refs:M+':tests/classic-browser.cjs\0'}])assert.equal(decide(fixture(x)).run_full,true,JSON.stringify(x));});
test('other branch, repo, PR, workflow_dispatch, malformed event always full',()=>{for(const f of [x=>x.event.number=224,x=>x.event.pull_request.head.ref='other',x=>x.event.pull_request.head.repo.full_name='other/repo',x=>x.eventName='workflow_dispatch',x=>x.mergeSha='bad',x=>x.event.pull_request.title='Final release']){const x=fixture();f(x);assert.equal(decide(x).run_full,true)}});
test('guard injection preserves exact original CRLF workflow and all existing generic steps',()=>{assert.equal(expected.includes('\r\n'),true);const raw=expected.replace(/  qa-scope:\r\n[\s\S]*?(?=  browser:\r\n)/,'').replaceAll('    needs: qa-scope\r\n    if: ${{ always() && needs.qa-scope.outputs.run_full != \'false\' }}\r\n','');assert.equal(raw,original);assert.equal((expected.match(/needs: qa-scope/g)||[]).length,2);});
test('real Git NUL diff verified without pathname ambiguity, malformed and out-of-scope are rejected',()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'classic-ci-scope-'));const g=(...a)=>execFileSync('git',a,{cwd:d,encoding:'utf8'});try{g('init','-q');g('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','base');const C=g('rev-parse','HEAD').trim();fs.mkdirSync(path.join(d,'tests/smart-combat-ui'),{recursive:true});fs.writeFileSync(path.join(d,'tests/smart-combat-ui','a b.cjs'),'test');g('add','.');g('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','candidate');const rows=parseDiff(g('diff','--name-status','-z','--no-renames',C,'HEAD','--'));assert.deepEqual(rows,[{status:'A',path:'tests/smart-combat-ui/a b.cjs'}]);assert.equal(targeted(rows[0].path),true);assert.throws(()=>parseDiff('A\0truncated'));assert.throws(()=>parseDiff('R100\0old\0new\0'));}finally{fs.rmSync(d,{recursive:true,force:true})}});

test('old baseline legacy fixture and main-only tracked notes may differ, but new legacy head change is full',()=>{const historical='M\0tests/factory-real-production/old-fixture.cjs\0',doc='M\0TASK_QUEUE.md\0';const r=decide(fixture({baselineChanges:historical,mergedChanges:historical+doc,mainChanges:doc}));assert.equal(r.run_full,false);assert.equal(decide(fixture({headChanges:historical})).run_full,true)});
test('real Git verified merge + later fixture-only branch: exact tree gate reuses, real runtime change runs full',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'classic-ci-scope-merge-')),remote=fs.mkdtempSync(path.join(os.tmpdir(),'classic-ci-scope-remote-'));const g=(...args)=>{try{return execFileSync('git',args,{cwd:d,encoding:'utf8'});}catch(e){if(args[0]==='grep'&&e.status===1&&!String(e.stdout||''))return '';throw e;}},write=(n,v)=>{const p=path.join(d,n);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,v)};
 const commit=(msg)=>{g('add','.');g('commit','-qm',msg);return g('rev-parse','HEAD').trim()};
 const sha=()=>g('rev-parse','HEAD').trim();
 try{
  g('init','-q','-b','main');g('config','user.name','Fixture');g('config','user.email','x@example.invalid');
  write(WORKFLOW,original);write('arena/index.html','original');write('TASK_QUEUE.md','initial notes');write('tests/classic-browser.cjs','// generic test no fixture or notes refs');const main0=commit('initial');
  g('checkout','-qb','head');write('arena/index.html','verified runtime');const verifiedHead=commit('runtime');
  g('checkout','-q','main');g('merge','--no-ff','-qm','verified synthetic merge','head');const verifiedMerge=sha();
  const b={head:verifiedHead,merge:verifiedMerge,index:g('rev-parse',verifiedMerge+':arena/index.html').trim(),workflow:g('rev-parse',verifiedMerge+':'+WORKFLOW).trim(),run:42};
  // Recreate main independently. This is a temporary test repository only.
  g('reset','--hard',main0);write('TASK_QUEUE.md','new main-only notes');const main1=commit('notes');
  execFileSync('git',['init','--bare','-q',remote]);g('push',remote,main1+':refs/heads/main');g('remote','add','origin','https://github.com/xxxvampgirls-cmd/LAST-CITY-updates');g('config','url.file://'+remote+'.insteadOf','https://github.com/xxxvampgirls-cmd/LAST-CITY-updates');
  g('checkout','-q','head');write(WORKFLOW,expected);write('scripts/classic-ci-scope.cjs','// guard');write('tests/classic-ci-scope.test.cjs','// guard test');commit('guard installer [CF-Pages-Skip] [skip render]');
  write('tests/smart-combat-ui/next.cjs','fixture');const H=commit('fixture [CF-Pages-Skip] [skip render]');
  g('checkout','-q','main');g('merge','--no-ff','-qm','new synthetic merge','head');const M=sha();
  const e=structuredClone(event);e.pull_request.head.sha=H;e.pull_request.base.sha=main0;
  const r=decide({git:g,event:e,eventName:'pull_request',mergeSha:M,base:b});assert.equal(r.run_full,false,JSON.stringify(r));assert.equal(r.identity.eventBaseRelation,'verified-ancestor');
  g('checkout','-q','head');write('arena/index.html','changed runtime');const H2=commit('new runtime [CF-Pages-Skip] [skip render]');g('checkout','-q','main');g('reset','--hard',main1);g('merge','--no-ff','-qm','new runtime merge','head');e.pull_request.head.sha=H2;
  assert.equal(decide({git:g,event:e,eventName:'pull_request',mergeSha:sha(),base:b}).run_full,true);
 }finally{fs.rmSync(d,{recursive:true,force:true});fs.rmSync(remote,{recursive:true,force:true})}
});

test('known stale event base pinned ancestor exact witness and bounded verified continuation',()=>{
 const w=EVENT_BASE_WITNESS;
 let r=decide(fixture({eventBase:w.ancestor,mergedParents:[w.anchor,H],actualMain:w.anchor}));assert.equal(r.run_full,false,JSON.stringify(r));assert.equal(r.identity.eventBaseRelation,'pinned-exact-ancestor');
 r=decide(fixture({eventBase:w.ancestor,mergedParents:[B,H],actualMain:B,ancestorPairs:[[w.anchor,B]]}));assert.equal(r.run_full,false,JSON.stringify(r));assert.equal(r.identity.eventBaseRelation,'pinned-ancestor-plus-verified-chain');
});
test('forged unrelated base, forged merge head, unverified current main or remote race MUST run full',()=>{
 for(const x of [{eventBase:'9'.repeat(40)},{eventBase:EVENT_BASE_WITNESS.ancestor},{mergedParents:[B,P]},{actualMain:P},{actualMain:P,ancestorPairs:[[B,P]],fetchHead:H},{remote:'https://github.com/other/repo'}])assert.equal(decide(fixture(x)).run_full,true,JSON.stringify(x));
 const ok=decide(fixture({actualMain:P,ancestorPairs:[[B,P]]}));assert.equal(ok.run_full,false,JSON.stringify(ok));assert.equal(ok.identity.mainRelation,'verified-ancestor');
});

test('exact newly verified base-side PLAYER SPY and research notes only; unknown docs, head docs and generic references still full',()=>{
 const notes='M\0PLAYER_SPY_CODEX_TASK.md\0A\0RESEARCH_REGISTRY.md\0';
 const known='M\0tests/factory-real-production/old-fixture.cjs\0';
 const r=decide(fixture({baselineChanges:known,mergedChanges:known+notes,mainChanges:notes}));assert.equal(r.run_full,false,JSON.stringify(r));
 for(const x of [{baselineChanges:known,mergedChanges:known+notes,mainChanges:notes,refs:M+':tests/classic-browser.cjs\0'},{headChanges:'M\0PLAYER_SPY_CODEX_TASK.md\0'},{headChanges:'M\0RESEARCH_REGISTRY.md\0'},{baselineChanges:known,mergedChanges:known+'M\0UNREVIEWED.md\0',mainChanges:'M\0UNREVIEWED.md\0'},{baselineChanges:known,mergedChanges:known+'M\0docs/RESEARCH_REGISTRY.md\0',mainChanges:'M\0docs/RESEARCH_REGISTRY.md\0'}])assert.equal(decide(fixture(x)).run_full,true,JSON.stringify(x));
});
