'use strict';
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..'));
const out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const preflight=process.argv.includes('--verify-routes'),scratch=process.env.RUNNER_TEMP||os.tmpdir();
const refs={ui:'806429f31ae19d00cc7bcf3a0cdfbd03ef4b1c37',baseline:'dcf2e39d13e5f6f13f022d7b3ce58e9958fbe0a5',candidate:'8333f989d1d065fa86c26c79b78e1844e01f45af'};
function git(args,cwd=root,inherit=true){return spawnSync('git',args,{cwd,stdio:inherit?'inherit':'pipe',encoding:'utf8'});}
function worktree(name,ref){
 if(git(['cat-file','-e',ref+'^{commit}'],root,false).status!==0&&git(['fetch','--no-tags','--depth=1','origin',ref]).status!==0)throw Error('exact immutable ref unavailable '+name);
 const w=path.join(scratch,'lc-phase9-scoped-'+name);
 if(!fs.existsSync(w)){if(git(['worktree','add','--detach',w,ref]).status!==0)throw Error('worktree setup failed '+name);}
 const h=git(['rev-parse','HEAD'],w,false);if(h.status!==0||h.stdout.trim()!==ref)throw Error('wrong isolated head '+name);
 const d=git(['status','--porcelain','--untracked-files=all','--','arena'],w,false);if(d.status!==0||d.stdout.trim())throw Error('dirty isolated arena '+name);
 return w;
}
const tasks=[
 {name:'ui-terrain-capture',ref:refs.ui,file:path.join(__dirname,'run-phase9-ui-terrain-capture.cjs')},
 {name:'shrine-baseline',ref:refs.baseline,file:path.join(root,'tests/factory-real-production-living-shrine/run-phase9-shrine-surface.cjs'),arm:'baseline'},
 {name:'shrine-candidate',ref:refs.candidate,file:path.join(root,'tests/factory-real-production-living-shrine/run-phase9-shrine-surface.cjs'),arm:'candidate'}
];
const results={};
const prior=preflight?null:JSON.parse(fs.readFileSync(path.join(out,'followup-preflight.json'),'utf8')).results;
for(const t of tasks){
 if(!preflight&&prior[t.name]?.status!==0){results[t.name]={status:1,error:'Independent source preflight HOLD; native not executed'};continue;}
 try{
  const w=worktree(t.name,t.ref),dir=path.join(out,t.name+(preflight?'-preflight':''));fs.mkdirSync(dir,{recursive:true});
  const run=spawnSync(process.execPath,[t.file,...(preflight?['--verify-routes']:[])],{cwd:root,env:{...process.env,QA_REPO_ROOT:w,QA_ECONOMY_OUT:dir,QA_SHRINE_OUT:dir,...(t.arm?{QA_SHRINE_ARM:t.arm}:{})},stdio:'inherit'});
  results[t.name]={status:run.status,signal:run.signal,error:run.error?.message||null};
 }catch(e){results[t.name]={status:1,error:String(e.message)};}
}
if(!preflight&&prior['shrine-baseline']?.status===0&&prior['shrine-candidate']?.status===0){
 const c=spawnSync(process.execPath,[path.join(root,'tests/factory-real-production-living-shrine/compare-phase9-shrine-surface.cjs'),path.join(out,'shrine-baseline/receipt.json'),path.join(out,'shrine-candidate/receipt.json')],{cwd:root,stdio:'inherit'});
 results['shrine-compare']={status:c.status,signal:c.signal,error:c.error?.message||null};
}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,preflight?'followup-preflight.json':'followup-native.json'),JSON.stringify({scope:'Independent exact combined UI terrain capture and corrected shrine native A/B. Prior camera and grip unchanged, not repeated.',results},null,2));console.log(JSON.stringify(results));process.exit((preflight?Object.values(results).some(r=>r.status===0&&!r.error):Object.values(results).every(r=>r.status===0&&!r.error))?0:1);
