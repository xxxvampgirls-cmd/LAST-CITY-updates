'use strict';
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const preflight=process.argv.includes('--verify-routes'),scratch=process.env.RUNNER_TEMP||os.tmpdir();
function git(args,cwd=root,inherit=true){return spawnSync('git',args,{cwd,stdio:inherit?'inherit':'pipe',encoding:'utf8'});}
function getRef(ref){if(git(['cat-file','-e',ref+'^{commit}'],root,false).status!==0&&git(['fetch','--no-tags','--depth=1','origin',ref]).status!==0)throw Error('exact immutable ref unavailable '+ref);}
function wt(name,ref){getRef(ref);const w=path.join(scratch,'lc-phase9-'+name);if(!fs.existsSync(w)&&git(['worktree','add','--detach',w,ref]).status!==0)throw Error('worktree setup '+name);const h=git(['rev-parse','HEAD'],w,false),d=git(['status','--porcelain','--untracked-files=all','--','arena'],w,false);if(h.status!==0||h.stdout.trim()!==ref||d.status!==0||d.stdout.trim())throw Error('wrong/dirty exact arm '+name);return w;}
const results={},prior=preflight?null:JSON.parse(fs.readFileSync(path.join(out,'followup-preflight.json'),'utf8')).results;
function run(name,prepare){if(!preflight&&prior[name]?.status!==0){results[name]={status:1,error:'Independent source preflight HOLD; native not executed'};return;}
try{const {file,repo,extra}=prepare(),dir=path.join(out,name+(preflight?'-preflight':''));fs.mkdirSync(dir,{recursive:true});
const c=spawnSync(process.execPath,[file,...(preflight?['--verify-routes']:[])],{cwd:root,env:{...process.env,NODE_PATH:path.join(root,'node_modules'),QA_REPO_ROOT:repo,QA_ECONOMY_OUT:dir,QA_SHRINE_OUT:dir,...extra},stdio:'inherit'});results[name]={status:c.status,signal:c.signal,error:c.error?.message||null};}catch(e){results[name]={status:1,error:String(e.message)};}}
const refA='0b0ef2821201b0bee0fda9f9f32f912c35fbde4c',refB='172688250e82fc4d29395164c02ef39ff2ff4eb1';
if(preflight){const u=spawnSync(process.execPath,['--test',path.join(__dirname,'water-ab.test.cjs')],{cwd:root,stdio:'inherit'});if(u.status!==0)throw Error('water A/B source test failure');}
getRef(refA);getRef(refB);
run('A',()=>({file:path.join(__dirname,'run-phase9-water-ab-leg.cjs'),repo:wt('water-A',refA),extra:{QA_WATER_VARIANT:'A'}}));
run('B',()=>({file:path.join(__dirname,'run-phase9-water-ab-leg.cjs'),repo:wt('water-B',refB),extra:{QA_WATER_VARIANT:'B',QA_WATER_A_RECEIPT:path.join(out,'A','receipt.json')}}));
if(!preflight){try{const p=spawnSync(process.execPath,[path.join(__dirname,'compare-phase9-water-ab.cjs'),path.join(out,'A','receipt.json'),path.join(out,'B','receipt.json'),path.join(out,'paired.json')],{cwd:root,stdio:'inherit'});results.compare={status:p.status,signal:p.signal,error:p.error?.message||null};}catch(e){results.compare={status:1,error:String(e.message)};}}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,preflight?'followup-preflight.json':'followup-native.json'),JSON.stringify({scope:'Exact water local contrast A/B isolated source; actual stock controlled water warning/impact and comparative native frames, no release/runtime or unrelated repeats.',results},null,2));console.log(JSON.stringify(results));process.exit((Object.values(results).every(r=>r.status===0&&!r.error))?0:1);
