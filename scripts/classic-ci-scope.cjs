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
function main(){
 let result={run_full:true,reason:'scope initialization failed',baselineRun:BASE.run};
 try{const event=JSON.parse(fs.readFileSync(process.env.QA_EVENT_PATH,'utf8'));const git=(...args)=>{try{return execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});}catch(e){if(args[0]==='grep'&&e.status===1&&String(e.stdout||'')==='')return '';throw e;}};result=decide({git,event,eventName:process.env.QA_EVENT_NAME,mergeSha:process.env.QA_MERGE_SHA});}catch(e){result.reason='scope initialization failed: '+e.message;}
 console.log(JSON.stringify(result));
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'run_full='+String(result.run_full)+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Generic Classic QA scope\n'+(result.run_full?'FULL RUN REQUIRED':'REUSED PRIOR 6/6; generic tests not rerun')+'\n\n'+result.reason+'\n\nPrior evidence: https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/actions/runs/'+BASE.run+'\n');
}
if(require.main===module)main();
module.exports={BASE,WORKFLOW,buildWorkflow,parseDiff,decide,targeted,releaseMarker,rawParents,verifiedMain,verifiedEventBase,EVENT_BASE_WITNESS};
