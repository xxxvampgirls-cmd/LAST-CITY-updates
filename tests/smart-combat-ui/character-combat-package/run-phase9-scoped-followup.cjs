'use strict';
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const root=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..'));
const out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const preflight=process.argv.includes('--verify-routes');
const base='70d7c08acb5720b9478b66968cc83d3004f6f43e';
const git=(args)=>spawnSync('git',args,{cwd:root,stdio:'inherit'});
if(git(['cat-file','-e',base+'^{commit}']).status!==0&&git(['fetch','--no-tags','--depth=1','origin',base]).status!==0)process.exit(1);
const tasks=['camera-drag','grip-retry'];let results={};
for(const task of tasks){
 const dir=path.join(out,task+(preflight?'-preflight':''));fs.mkdirSync(dir,{recursive:true});
 const file=path.join(__dirname,'run-phase9-'+task+'.cjs');
 const run=spawnSync(process.execPath,[file,...(preflight?['--verify-routes']:[])],{cwd:root,env:{...process.env,QA_REPO_ROOT:root,QA_ECONOMY_OUT:dir},stdio:'inherit'});
 results[task]={status:run.status,signal:run.signal,error:run.error?.message||null};
}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,preflight?'followup-preflight.json':'followup-native.json'),JSON.stringify({scope:'Independent exact Phase9 camera and grip only, prior lobby/notice/lifecycle evidence unchanged',results},null,2));
console.log(JSON.stringify(results));process.exit(Object.values(results).every(r=>r.status===0&&!r.error)?0:1);
