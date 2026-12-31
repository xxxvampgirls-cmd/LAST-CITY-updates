// One worker sequentially executes identical pinned source on three fresh browser processes.
// Never launches parallel jobs that could distort load measurements.
const cp=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.env.QA_MASS_OUT||'qa-fastqa-pine-benchmark');
fs.mkdirSync(out,{recursive:true});
const runs=[];for(const pass of ['A','B','H']){
 const d=path.join(out,pass);if(fs.existsSync(path.join(d,'receipt.json')))throw Error('refusing to overwrite prior benchmark receipt');
 const start=performance.now(),q=cp.spawnSync(process.execPath,[path.join(__dirname,'run.cjs')],{stdio:'inherit',env:{...process.env,FACTORY_PASS:pass,QA_MASS_OUT:d},timeout:540000});
 runs.push({pass,exit:q.status,signal:q.signal,processWallMs:performance.now()-start,error:q.error?.message??null});fs.writeFileSync(path.join(out,'process-timing.json'),JSON.stringify(runs,null,2));
 if(!fs.existsSync(path.join(d,'receipt.json')))break;
}
const args=['A','B','H'].map(x=>path.join(out,x,'receipt.json'));const cmp=cp.spawnSync(process.execPath,[path.join(__dirname,'compare-benchmark.mjs'),...args,path.join(out,'comparison.json')],{stdio:'inherit'});process.exitCode=cmp.status??1;
