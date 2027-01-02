'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const BASE={head:'a71a22d0096f517f996798521b1166415fde208f',merge:'1d053c68431cbe978305767bbcbf58ea2fc68cea',index:'83397b461b8577d65e9062e89f90149a3b590367',workflow:'7537d2f01fdae0b34c0c2c99ce5f833057eb30df',run:52941149254};
// Connector independently verified 408470f… is 417 commits behind b047563…
// on this exact repository (GitHub compare status behind, ahead=0).
// Reuse ONLY this exact ancestry witness, with fresh local anchor→actual ancestry.
const EVENT_BASE_WITNESS={ancestor:'408470f55b718a719e9db4dd7512177d6461bf32',anchor:'b047563453c6781f074c0f52d8d42bf9f29a8990',behind:417};
const WORKFLOW='.github/workflows/classic-browser.yml';
const guardFiles=new Set(['scripts/classic-ci-scope.cjs','tests/classic-ci-scope.test.cjs']);
const docs=new Set(['AI_STUDIO_COORDINATION.md','AI_QA_REPORT.md','AI_ENGINE_REPORT.md','AI_WORLD_REPORT.md','AI_ARCHITECT_REPORT.md','ART_DIRECTOR_REVIEW.md','ART_REVIEW_INBOX.md','BRANCH_REGISTRY.md','LAST_CITY_TECH_KNOWLEDGE.md','PROJECT_MEMORY.md','TASK_QUEUE.md','STARGLADE_FX_INDEX.csv','FACTORY_CI_72H_20261231.csv','FACTORY_REAL_PERFORMANCE_AUDIT_72H_20261231.md','PLAYER_SPY_CODEX_TASK.md','RESEARCH_REGISTRY.md']);
// Docs are not whitelisted in the PR head delta. Only named coordination docs
// independently changed on the base side may differ from the old merge.
const targeted=p=>p==='.github/workflows/classic-pr229-targeted.yml'||/^tests\/(?:factory-real-production-[A-Za-z0-9_-]+|smart-combat-ui)\/.+/.test(p);
const historicalFixture=p=>targeted(p)||/^tests\/factory-real-production\/.+/.test(p);
const sha=s=>/^[a-f0-9]{40}$/.test(s||'');
const scopeYaml=`  qa-scope:
    runs-on: ubuntu-24.04
    timeout-minutes: 5
    outputs:
      run_full: \${{ steps.scope.outputs.run_full }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 3
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Exact generic CI scope (fail closed to full)
        id: scope
        env:
          QA_EVENT_PATH: \${{ github.event_path }}
          QA_EVENT_NAME: \${{ github.event_name }}
          QA_MERGE_SHA: \${{ github.sha }}
        run: |
          git cat-file -e 1d053c68431cbe978305767bbcbf58ea2fc68cea^{commit} 2>/dev/null || git fetch --no-tags --depth=1 origin 1d053c68431cbe978305767bbcbf58ea2fc68cea || true
          git cat-file -e a71a22d0096f517f996798521b1166415fde208f^{commit} 2>/dev/null || git fetch --no-tags --depth=1 origin a71a22d0096f517f996798521b1166415fde208f || true
          node --test tests/classic-ci-scope.test.cjs
          node scripts/classic-ci-scope.cjs
`;
const guardNeeds=`    needs: qa-scope
    if: \${{ always() && needs.qa-scope.outputs.run_full != 'false' }}
`;
function buildWorkflow(old){
 const eol=old.includes('\r\n')?'\r\n':'\n',nl=s=>s.replace(/\n/g,eol),a=nl('jobs:\n  browser:\n'),b=nl('\n  classic-stage:\n');
 if(old.split(a).length!==2||old.split(b).length!==2)throw Error('unknown existing workflow structure');
 return old.replace(a,nl('jobs:\n'+scopeYaml+'  browser:\n'+guardNeeds)).replace(b,nl('\n  classic-stage:\n'+guardNeeds));
}
function parseDiff(raw){
 if(!raw)return [];
 const entries=raw.split('\0');if(entries.pop()!=='')throw Error('truncated Git diff');
 const rows=[];
 while(entries.length){const status=entries.shift(),path=entries.shift();if(!/^[AMDT]$/.test(status)||!path||path.includes('\\')||path.startsWith('/')||path.split('/').includes('..'))throw Error('invalid Git diff row');rows.push({status,path});}
 return rows;
}
const releaseMarker=s=>/\[(?:release|publish|deploy|promote|rc)(?:[ :\-][^\]]*)?\]|\b(?:release candidate|final release|publish (?:test|preview|build|release)|promote to|production release)\b/i.test(s||'');
function rawParents(git,hash){
 const raw=git('cat-file','-p',hash),header=raw.split('\n\n',1)[0];
 const parents=header.split('\n').filter(l=>l.startsWith('parent ')).map(l=>l.slice(7));
 if(!header.startsWith('tree ')||!parents.every(sha))throw Error('invalid raw commit object');
 return parents;
}
function verifiedMain(git,actualBase){
 const origin=git('config','--get','remote.origin.url').trim();
 if(!/^https:\/\/github\.com\/xxxvampgirls-cmd\/LAST-CITY-updates(?:\.git)?\/?$/i.test(origin))throw Error('unexpected origin remote');
 const ls=git('ls-remote','--exit-code','origin','refs/heads/main').trim().split(/\s+/);
 if(ls.length!==2||!sha(ls[0])||ls[1]!=='refs/heads/main')throw Error('origin main tip unavailable');
 if(actualBase===ls[0])return {tip:ls[0],relation:'exact-tip',historyLoaded:false};
 // Main can advance between event and runner startup. Fetch only bounded
 // recent main history, and require actual merge base is its proven ancestor.
 git('fetch','--no-tags','--depth=64','origin','refs/heads/main');
 if(git('rev-parse','FETCH_HEAD').trim()!==ls[0])throw Error('origin main moved during verification');
 git('merge-base','--is-ancestor',actualBase,ls[0]);
 return {tip:ls[0],relation:'verified-ancestor',historyLoaded:true};
}
function verifiedEventBase(git,eventBase,actualBase,main,witness=EVENT_BASE_WITNESS){
 if(eventBase===actualBase)return 'exact-parent';
 if(eventBase===witness.ancestor&&actualBase===witness.anchor)return 'pinned-exact-ancestor';
 if(!main.historyLoaded){
  git('fetch','--no-tags','--depth=64','origin','refs/heads/main');
  if(git('rev-parse','FETCH_HEAD').trim()!==main.tip)throw Error('origin main moved during event ancestry verification');
 }
 if(eventBase===witness.ancestor){git('merge-base','--is-ancestor',witness.anchor,actualBase);return 'pinned-ancestor-plus-verified-chain';}
 git('merge-base','--is-ancestor',eventBase,actualBase);return 'verified-ancestor';
}
function decide({git,event,eventName,mergeSha,base=BASE}){
 const identity={};const full=reason=>({run_full:true,reason,baselineRun:base.run,identity});
 try{
  const pr=event?.pull_request;
  if(eventName!=='pull_request'||event?.number!==223||pr?.number!==223||pr.head?.repo?.full_name!=='xxxvampgirls-cmd/LAST-CITY-updates'||pr.base?.repo?.full_name!==pr.head.repo.full_name||pr.head.ref!=='dot/classic-1811-lab046-playable'||pr.base.ref!=='main')return full('not authorized exact PR223 scope');
  const head=pr.head.sha,eventBase=pr.base.sha;
  if(![head,eventBase,mergeSha,base.merge,base.head].every(sha))return full('missing or invalid exact Git identities');
  if(git('rev-parse','HEAD').trim()!==mergeSha)return full('checkout not exact PR merge');
  Object.assign(identity,{eventHead:head,eventBase,actualMerge:mergeSha});
  const parents=rawParents(git,mergeSha);identity.actualParents=parents;
  if(parents.length!==2||parents[1]!==head)return full('synthetic merge head parent mismatch');
  const actualBase=parents[0];identity.actualBase=actualBase;identity.eventBaseMatchesActual=eventBase===actualBase;
  // Event base SHA can be a historic PR pointer, not the concrete merge parent.
  // Independently authenticate concrete parent1 against origin/main, always.
  const main=verifiedMain(git,actualBase);identity.mainTip=main.tip;identity.mainRelation=main.relation;identity.eventBaseRelation=verifiedEventBase(git,eventBase,actualBase,main);
  const hp=rawParents(git,head);if(hp.length!==1||!sha(hp[0]))return full('head does not have exact single parent');
  const note=git('show','-s','--format=%B',head);
  if(releaseMarker(note)||releaseMarker(pr.title)||releaseMarker(pr.body)||!/\[CF-Pages-Skip\]/i.test(note)||!/\[skip render\]/i.test(note))return full('publication/release or unmarked head');
  const rows=parseDiff(git('diff','--name-status','-z','--no-renames',hp[0],head,'--'));
  if(!rows.length||rows.some(r=>!['A','M'].includes(r.status)||!targeted(r.path)))return full('head diff missing or outside narrow fixture scope');
  if(git('rev-parse',base.merge+':'+WORKFLOW).trim()!==base.workflow||git('rev-parse',base.head+':arena/index.html').trim()!==base.index||git('rev-parse',base.merge+':arena/index.html').trim()!==base.index)return full('known successful baseline identity mismatch');
  const arena=git('rev-parse',base.merge+':arena').trim();
  if(!sha(arena)||[base.head,head,mergeSha].some(h=>git('rev-parse',h+':arena').trim()!==arena))return full('whole runtime tree changed');
  const original=git('show',base.merge+':'+WORKFLOW),expected=buildWorkflow(original);
  if([head,mergeSha].some(h=>git('show',h+':'+WORKFLOW)!==expected))return full('generic workflow changes beyond exact scope wrapper');
  for(const g of guardFiles){const H=git('rev-parse',head+':'+g).trim(),M=git('rev-parse',mergeSha+':'+g).trim();if(!sha(H)||H!==M)return full('guard source mismatch');}
  const baselineDelta=parseDiff(git('diff','--name-status','-z','--no-renames',base.head,head,'--'));
  if(!baselineDelta.length||baselineDelta.some(r=>!['A','M'].includes(r.status)||!(historicalFixture(r.path)||r.path===WORKFLOW||guardFiles.has(r.path))))return full('head accumulated unknown generic input changes');
  const mergeDelta=parseDiff(git('diff','--name-status','-z','--no-renames',base.merge,mergeSha,'--'));
  if(!mergeDelta.length||mergeDelta.some(r=>!['A','M'].includes(r.status)||!(historicalFixture(r.path)||r.path===WORKFLOW||guardFiles.has(r.path)||docs.has(r.path))))return full('actual merged generic input changed');
  // Any named coordination doc delta is accepted only if it is on the base side
  // and the branch's copy is still identical to its already-verified head.
  const mainDelta=parseDiff(git('diff','--name-status','-z','--no-renames',head,mergeSha,'--'));
  if(mainDelta.some(r=>!['A','M'].includes(r.status)||!docs.has(r.path)))return full('merge adds unknown file change beyond coordination notes');
  // The historical fixture family and any main-only note are excluded only
  // when no generic source refers to their paths. Search the exact merged tree;
  // any grep failure is unknown and forces the generic run.
  const noteNames=mainDelta.map(r=>r.path),needles=['tests/factory-real-production/','tests/factory-real-production-','tests/smart-combat-ui/','.github/workflows/classic-pr229-targeted.yml',...noteNames];
  for(const needle of needles){
   const refs=git('grep','-I','-l','-z','-F','-e',needle,mergeSha,'--','scripts','tests','.github/workflows').split('\0').filter(Boolean).map(x=>x.slice(x.indexOf(':')+1));
   if(refs.some(p=>!historicalFixture(p)&&!guardFiles.has(p)&&p!==WORKFLOW))return full('generic input references scoped fixture or coordination note: '+needle);
  }
  return {run_full:false,reason:'Only scoped test fixtures changed; exact prior generic QA source reused, NOT newly run',baselineRun:base.run,baselineHead:base.head,baselineMerge:base.merge,actualHead:head,actualMerge:mergeSha,arenaTree:arena,identity,changed:rows};
 }catch(e){return full('unverifiable Git evidence: '+String(e.message).slice(0,180));}
}
// Same existing guard, but a moving exact baseline instead of a pinned old
// runtime. A previous complete run is reusable only with its own CI receipt
// and ten genuinely executed successful generic jobs. Unknown => full.
const REPO='xxxvampgirls-cmd/LAST-CITY-updates',HEAD_REF='dot/classic-1811-lab046-playable';
const HEAD260='dot/qa-190-next6-combined',BASE260='dot/release-190-unified',REPO260_ID=1494990920;
const fixture260=p=>/^tests\/(?:factory-real-production(?:-[A-Za-z0-9_-]+)?|smart-combat-ui)\/.+/.test(p);
const sha256=s=>/^[a-f0-9]{64}$/.test(s||'');
const allGuardFiles=new Set([...guardFiles,'tests/classic-ci-reuse.test.cjs']);
const REQUIRED_REAL_STEPS=Object.freeze({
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
});
function scopeFingerprint(git,merge,scope){
 if(!sha(merge))throw Error('invalid exact merge for fingerprint');
 const data=git('ls-tree','-r','-z',merge),rows=data.split('\0');if(rows.pop()!=='')throw Error('incomplete generic tree');
 const entries=[];for(const row of rows){const i=row.indexOf('\t'),p=row.slice(i+1),m=row.slice(0,i);if(i<1||!p||p.includes('\\')||p.startsWith('/')||p.split('/').includes('..')||!/^\d{6} (?:blob|commit) [a-f0-9]{40}$/.test(m))throw Error('invalid fingerprint tree entry');if(scope==='pr260'?!fixture260(p):!historicalFixture(p)&&!docs.has(p))entries.push(row);}
 // The excluded paths are only test-only families and known coordination
 // notes. If any generic input references them, we cannot assume isolation.
 const findRefs=needles=>git('grep','-I','-l','-z','-F',...needles.flatMap(q=>['-e',q]),merge,'--','scripts','tests','.github/workflows',':(glob)arena/**/*.js',':(glob)arena/**/*.mjs',':(glob)arena/**/*.html',':(glob)arena/**/*.css').split('\0').filter(Boolean).map(x=>x.slice(x.indexOf(':')+1)).filter(p=>!historicalFixture(p)&&!allGuardFiles.has(p)&&!docs.has(p));
 if(findRefs(['smart-combat-ui','factory-real-production','.github/workflows/classic-pr229-targeted.yml',...[...docs].filter(p=>p!=='TASK_QUEUE.md')]).length)throw Error('generic input references fixture or coordination note');
 // TASK_QUEUE is an external hyperlink in the exact viewer, and an input
 // only to the unused status generation utility. Never exempt other sources
 // or changes to these exact reviewed content hashes.
 const linkRefs=findRefs(['TASK_QUEUE.md']),linkOnly={
  'arena/classic-development-status.js':'11b572e9c32ee90bec97b49915d2acd147e1be22',
  'scripts/generate-development-status.cjs':'3c3ba42246c9e4dc43cbd27213369455e981e1f1'
 };
 if(linkRefs.some(p=>!Object.hasOwn(linkOnly,p)||git('rev-parse',merge+':'+p).trim()!==linkOnly[p]))throw Error('generic input references mutable coordination note');
 if(linkRefs.length&&/generate-development-status(?:\.cjs|\s)|classic-development-status-snapshot/.test(git('show',merge+':'+WORKFLOW)))throw Error('generic build runs mutable queue generator');
 const arena=git('rev-parse',merge+':arena').trim(),workflow=git('rev-parse',merge+':'+WORKFLOW).trim();
 if(!sha(arena)||!sha(workflow)||entries.length<4)throw Error('generic fingerprint identity missing');
 return {fingerprint:require('node:crypto').createHash('sha256').update(entries.join('\0')+'\0').digest('hex'),arena,workflow,entries:entries.length};
}
function validateFullJobs(jobs,why=()=>{}){
 if(!Array.isArray(jobs)||jobs.length!==Object.keys(REQUIRED_REAL_STEPS).length){why('jobs-count-or-shape');return false;}
 return Object.entries(REQUIRED_REAL_STEPS).every(([name,steps])=>{
  const j=jobs.filter(q=>q.name===name);
  if(j.length!==1){why('jobs-name');return false;}
  if(!Number.isSafeInteger(j[0].id)){why('jobs-id');return false;}
  if(j[0].status!=='completed'||j[0].conclusion!=='success'){why('jobs-not-success');return false;}
  if(!steps.every(n=>j[0].steps?.some(s=>s.name===n&&s.status==='completed'&&s.conclusion==='success'))){why('jobs-required-step');return false;}
  return true;
 });
}
function readReuseReceipt(log,run,fp,why=()=>{}){
 const reject=code=>{why(code);return null;};
 try{
  if(typeof log!=='string')return reject('receipt-log-shape');
  const rows=log.split('\n').filter(l=>l.includes('QA_REUSE_RECEIPT '));if(rows.length!==1)return reject('receipt-line-count');
  const q=JSON.parse(rows[0].slice(rows[0].indexOf('QA_REUSE_RECEIPT ')+17).trim());
  if(q.schema!==2||q.mode!=='full')return reject('receipt-schema-or-mode');
  if(q.runId!==run.id)return reject('receipt-run-id');
  if(q.head!==run.head_sha||!sha(q.head))return reject('receipt-head');
  if(!sha(q.merge))return reject('receipt-merge');
  if(!sha256(q.fingerprint)||q.fingerprint!==fp.fingerprint)return reject('receipt-fingerprint');
  if(q.arena!==fp.arena)return reject('receipt-arena');
  if(q.workflow!==fp.workflow)return reject('receipt-workflow');
  return q;
 }catch{return reject('receipt-parse');}
}
// Diagnostic rows are enum-like local literals and optional numeric public run
// IDs only. Never include API payloads, URLs, token, headers, errors or log text.
function noteReuse(diag,code,runId){
 if(!diag||!Array.isArray(diag.events)||diag.events.length>=20)return;
 const row={code};if(Number.isSafeInteger(runId))row.runId=runId;diag.events.push(row);
}
async function findRecentGenericReceipt(api,fp,runId,scope,diag){
 const note=(code,id)=>noteReuse(diag,code,id);
 if(!api){note('api-unavailable');return null;}
 try{
  const deadline=Date.now()+45000;
  let list;try{list=await api('/actions/workflows/classic-browser.yml/runs?branch='+encodeURIComponent(scope==='pr260'?HEAD260:HEAD_REF)+'&event=pull_request&status=success&per_page=8');}catch{note('run-list-request-failed');return null;}
  if(!Array.isArray(list?.workflow_runs)){note('run-list-shape');return null;}
  if(!list.workflow_runs.length){note('run-list-empty');return null;}
  for(const run of list.workflow_runs.slice(0,8)){
   if(Date.now()>deadline){note('deadline');return null;}
   if(!run){note('run-shape-error');return null;}
   if(!Number.isSafeInteger(run.id)){note('run-id');continue;}
   const id=run.id;
   if(id===runId){note('self-run',id);continue;}
   if(run.status!=='completed'||run.conclusion!=='success'){note('run-not-success',id);continue;}
   if(run.event!=='pull_request'){note('run-event',id);continue;}
   if(run.name!=='Classic browser match'){note('run-workflow-name',id);continue;}
   if(run.path!==WORKFLOW){note('run-workflow-path',id);continue;}
   if(run.head_branch!==(scope==='pr260'?HEAD260:HEAD_REF)){note('run-head-branch',id);continue;}
   if(run.repository?.full_name!==REPO){note('run-repository',id);continue;}
   if(run.head_repository?.full_name!==REPO){note('run-head-repository',id);continue;}
   if(!sha(run.head_sha)){note('run-head-sha',id);continue;}
   if(scope==='pr260'){
    const prs=run.pull_requests;
    if(!Array.isArray(prs)||prs.length!==1){note('pr-count-or-shape',id);continue;}
    if(prs[0].number!==260){note('pr-number',id);continue;}
    if(prs[0].head?.ref!==HEAD260){note('pr-head-ref',id);continue;}
    // GitHub updates the associated PR's head SHA when the PR advances, even
    // in old immutable workflow run records (verified run 53290908165).
    // Only allow the exact authenticated current head OR the old run head.
    // run.head_sha and exact direct parent + full receipt remain mandatory.
    const associationHead=prs[0].head?.sha;
    if(typeof associationHead!=='string'||!sha(associationHead)||(associationHead!==run.head_sha&&(typeof fp.head!=='string'||!sha(fp.head)||associationHead!==fp.head))){note('pr-head-sha',id);continue;}
    if(prs[0].base?.ref!==BASE260){note('pr-base-ref',id);continue;}
    if(!sha(prs[0].base?.sha)){note('pr-base-sha',id);continue;}
    if(fp.parent!==run.head_sha){note('receipt-not-direct-parent',id);continue;}
    if(fp.base!==prs[0].base.sha){note('receipt-different-base',id);continue;}
    const repoMatches=r=>r?.id===REPO260_ID&&(r?.full_name===REPO||r?.url==='https://api.github.com/repos/'+REPO);
    if(run.repository?.id!==REPO260_ID||run.head_repository?.id!==REPO260_ID){note('run-repo-id',id);continue;}
    if(!repoMatches(prs[0].head.repo)){note('pr-head-repo',id);continue;}
    if(!repoMatches(prs[0].base.repo)){note('pr-base-repo',id);continue;}
    if(associationHead!==run.head_sha)note('pr-head-current-authenticated',id);
   }
   let r;try{r=await api('/actions/runs/'+id+'/jobs?filter=latest');}catch{note('jobs-request-failed',id);continue;}
   try{if(!validateFullJobs(r.jobs,code=>note(code,id)))continue;}catch{note('jobs-shape-error',id);continue;}
   const j=r.jobs.find(x=>x.name==='qa-scope');let log;
   try{log=await api('/actions/jobs/'+j.id+'/logs','text');}catch{note('logs-request-failed',id);continue;}
   const receipt=readReuseReceipt(log,run,fp,code=>note(code,id));if(!receipt)continue;
   if(scope==='pr260'&&receipt.scope!=='pr260'){note('receipt-scope',id);continue;}
   if(scope==='pr260'&&(receipt.base!==fp.base||!sha(receipt.base))){note('receipt-base',id);continue;}
   note('accepted',id);return receipt;
  }
 }catch{note('selector-shape-error');}
 return null;
}
function actionsReader(token){
 if(!token)return null;
 return async function api(path,mode='json'){
  if(!path.startsWith('/actions/')&&!path.startsWith('/compare/'))throw Error('outside read-only QA endpoints');
  const u='https://api.github.com/repos/'+REPO+path,r=await fetch(u,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('GitHub QA evidence unavailable '+r.status);return mode==='text'?r.text():r.json();
 };
}
// PR260 only: a fresh full receipt under this guard is required before any
// reuse. No workflow, guard, doc, runtime or asset deltas are excluded.
async function exact260Scope({git,pr,mergeSha,api}){
 const head=pr.head.sha,eventBase=pr.base.sha;
 if(![head,eventBase,mergeSha].every(sha)||git('rev-parse','HEAD').trim()!==mergeSha)throw Error('invalid exact PR260 identity');
 const parents=rawParents(git,mergeSha);
 if(parents.length!==2||parents[1]!==head||parents[0]!==eventBase)throw Error('PR260 exact merge parents mismatch');
 const actualBase=parents[0],origin=git('config','--get','remote.origin.url').trim();
 if(!/^https:\/\/github\.com\/xxxvampgirls-cmd\/LAST-CITY-updates(?:\.git)?\/?$/i.test(origin))throw Error('unexpected PR260 origin');
 const ls=git('ls-remote','--exit-code','origin','refs/heads/'+BASE260).trim().split(/\s+/);
 if(ls.length!==2||ls[0]!==actualBase||ls[1]!=='refs/heads/'+BASE260)throw Error('PR260 release tip mismatch');
 const hp=rawParents(git,head);
 if(hp.length!==1)throw Error('PR260 requires single head parent');
 const parent=hp[0];
 if(parent!==actualBase){
  try{git('merge-base','--is-ancestor',actualBase,parent);}
  catch(e){
   if(!api)throw e;
   const q=await api('/compare/'+actualBase+'...'+parent);
   if(q.merge_base_commit?.sha!==actualBase||q.base_commit?.sha!==actualBase||q.behind_by!==0||!['ahead','identical'].includes(q.status))throw Error('PR260 parent ancestry unverified');
  }
 }
 if(git('rev-parse',mergeSha+'^{tree}').trim()!==git('rev-parse',head+'^{tree}').trim()||parseDiff(git('diff','--name-status','-z','--no-renames',head,mergeSha,'--')).length)throw Error('PR260 merge differs from exact head tree');
 const fp=scopeFingerprint(git,mergeSha,'pr260'),note=git('show','-s','--format=%B',head);
 const rows=parseDiff(git('diff','--name-status','-z','--no-renames',parent,head,'--'));
 const eligible=!releaseMarker(note)&&!releaseMarker(pr.title)&&!releaseMarker(pr.body)&&/\[CF-Pages-Skip\]/i.test(note)&&/\[skip render\]/i.test(note)&&rows.length>0&&rows.every(r=>['A','M'].includes(r.status)&&fixture260(r.path));
 const ineligibleReason=eligible?null:releaseMarker(note)||releaseMarker(pr.title)||releaseMarker(pr.body)?'release-marker':!/\[CF-Pages-Skip\]/i.test(note)||!/\[skip render\]/i.test(note)?'missing-skip-markers':!rows.length?'empty-head-diff':'outside-fixture-scope';
 return {head,parent,base:actualBase,merge:mergeSha,...fp,scope:'pr260',eligible,ineligibleReason,relation:'exact authenticated release parent and head tree'};
}
async function exactCurrentScope({git,event,eventName,mergeSha,api}){
 const pr=event?.pull_request;
 const is260=eventName==='pull_request'&&event?.number===260&&pr?.number===260&&pr.head?.repo?.full_name===REPO&&pr.base?.repo?.full_name===REPO&&pr.head.ref===HEAD260&&pr.base.ref===BASE260&&pr.head.repo.id===REPO260_ID&&pr.base.repo.id===REPO260_ID;
 if(is260)return exact260Scope({git,pr,mergeSha,api});
 if(eventName!=='pull_request'||event?.number!==223||pr?.number!==223||pr.head?.repo?.full_name!==REPO||pr.base?.repo?.full_name!==REPO||pr.head.ref!==HEAD_REF||pr.base.ref!=='main')throw Error('not authorized exact PR223 scope');
 const head=pr.head.sha,eventBase=pr.base.sha;if(![head,eventBase,mergeSha].every(sha)||git('rev-parse','HEAD').trim()!==mergeSha)throw Error('invalid exact merge identity');
 const parents=rawParents(git,mergeSha);if(parents.length!==2||parents[1]!==head)throw Error('actual merge head mismatch');
 const actualBase=parents[0],main=verifiedMain(git,actualBase);
 let relation;try{relation=verifiedEventBase(git,eventBase,actualBase,main)}catch(e){
  if(!api)throw e;
  const q=await api('/compare/'+eventBase+'...'+actualBase);
  if(q.merge_base_commit?.sha!==eventBase||q.base_commit?.sha!==eventBase||q.behind_by!==0||!['ahead','identical'].includes(q.status))throw Error('GitHub compare does not establish event base ancestry');
  relation='exact authenticated GitHub compare';
 }
 const fp=scopeFingerprint(git,mergeSha),hp=rawParents(git,head),note=git('show','-s','--format=%B',head);
 const mainDelta=parseDiff(git('diff','--name-status','-z','--no-renames',head,mergeSha,'--'));
 const rows=hp.length===1?parseDiff(git('diff','--name-status','-z','--no-renames',hp[0],head,'--')):[];
 const eligible=hp.length===1&&!releaseMarker(note)&&!releaseMarker(pr.title)&&!releaseMarker(pr.body)&&/\[CF-Pages-Skip\]/i.test(note)&&/\[skip render\]/i.test(note)&&rows.length>0&&rows.every(r=>['A','M'].includes(r.status)&&targeted(r.path))&&mainDelta.every(r=>['A','M'].includes(r.status)&&docs.has(r.path));
 return {head,merge:mergeSha,...fp,eligible,relation};
}
async function main(){
 let result={run_full:true,reason:'scope initialization failed',baselineRun:BASE.run},current=null;
 try{
  const event=JSON.parse(fs.readFileSync(process.env.QA_EVENT_PATH,'utf8'));const git=(...args)=>{try{return execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});}catch(e){if(args[0]==='grep'&&e.status===1&&String(e.stdout||'')==='')return '';throw e;}};
  const context={git,event,eventName:process.env.QA_EVENT_NAME,mergeSha:process.env.QA_MERGE_SHA},api=actionsReader(process.env.QA_ACTIONS_TOKEN),id=Number(process.env.QA_RUN_ID);
  result=decide(context);
  try{
   current=await exactCurrentScope({...context,api});
   const diag=current.scope==='pr260'?{scope:'pr260',eligible:current.eligible,events:[]}:null;
   if(current.eligible&&Number.isSafeInteger(id)){
    const prior=await findRecentGenericReceipt(api,current,id,current.scope,diag);
    if(prior)result={run_full:false,reason:'Exact immutable generic input fingerprint and all ten executed prior jobs verified; fixture only, NOT newly run',baselineRun:prior.runId,baselineHead:prior.head,baselineMerge:prior.merge,actualHead:current.head,actualMerge:current.merge,arenaTree:current.arena,identity:{relation:current.relation},fingerprint:current.fingerprint};
   }else if(diag)noteReuse(diag,current.eligible?'invalid-current-run-id':current.ineligibleReason);
   if(diag){
    if(result.run_full)result.reason='PR260 exact scope recognized; full run required (see QA_REUSE_DIAGNOSTIC)';
    console.log('QA_REUSE_DIAGNOSTIC '+JSON.stringify(diag));
   }
   if(Number.isSafeInteger(id))console.log('QA_REUSE_RECEIPT '+JSON.stringify({schema:2,mode:result.run_full?'full':'reused',runId:id,scope:current.scope,base:current.base,head:current.head,merge:current.merge,fingerprint:current.fingerprint,arena:current.arena,workflow:current.workflow}));
  }catch(e){console.log('QA exact moving receipt unavailable; existing fail-closed guard retained: '+String(e.message).slice(0,200));}
 }catch(e){result.reason='scope initialization failed: '+e.message;}
 console.log(JSON.stringify(result));
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'run_full='+String(result.run_full)+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Generic Classic QA scope\n'+(result.run_full?'FULL RUN REQUIRED':'REUSED PRIOR VERIFIED GENERIC QA; tests not rerun')+'\n\n'+result.reason+'\n\nPrior evidence: https://github.com/'+REPO+'/actions/runs/'+result.baselineRun+'\n');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={BASE,WORKFLOW,buildWorkflow,parseDiff,decide,targeted,releaseMarker,rawParents,verifiedMain,verifiedEventBase,EVENT_BASE_WITNESS,scopeFingerprint,validateFullJobs,readReuseReceipt,findRecentGenericReceipt,exactCurrentScope};
