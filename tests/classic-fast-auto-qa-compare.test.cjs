const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const runner=path.join(__dirname,'../scripts/classic-fast-auto-qa.cjs');
const A='a'.repeat(40), B='b'.repeat(40);
const base={map:0,team:0,seed:137,speed:30,scenario:'start',dt:1/60,initial:{teams:[5,5],towers:18,base:[1900,1900],pos:[[10,10]],profileMatches:0},over:true,settled:true,winner:0,time:600,wallMs:40000,baseHp:[100,0],score:[5,4],towersDown:10,navSearches:1000,navExpanded:4000,metrics:{},records:{maxBlockedStreak:{s:3},maxPairOverlapStreak:{s:0}},final:{xp:18,level:2,coins:100},finalProfileChanged:false,reset:{time:0,xp:0,level:1,summoned:false}};
function compare(before=base,after=base,{oldHash=A,newHash=B,expected=B,missingPass=false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'classic-qa-compare-'));
 try{const p=path.join(dir,'before.log'),q=path.join(dir,'after.log');
  const run=(hash,r)=>'HTML '+hash+'\n'+JSON.stringify(r)+'\n';
  fs.writeFileSync(p,run(oldHash,before)+'PASS fixed-step Classic 5v5 QA\n');
  fs.writeFileSync(q,run(newHash,after)+(missingPass?'':'PASS fixed-step Classic 5v5 QA\n'));
  return spawnSync(process.execPath,[runner,'--compare',p,q],{encoding:'utf8',env:{...process.env,QA_BASELINE_INDEX:A,EXPECT_INDEX:expected}});
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
test('compare uses same exact build, reports time/nav and intentional winner changes',()=>{const x=compare(base,{...base,winner:1,time:660,wallMs:44000,navExpanded:3900});assert.equal(x.status,0,x.stderr);const r=JSON.parse(x.stdout);assert.equal(r.baselineIndex,A);assert.equal(r.candidateIndex,B);assert.equal(r.pairs[0].delta.time,60);assert.equal(r.pairs[0].delta.navExpanded,-100);assert.equal(r.pairs[0].winnerChanged,true);assert.equal(r.regressions.length,0)});
test('fail if newly blocked terrain/protected tower or persistent stuck',()=>{const x=compare(base,{...base,metrics:{blockedTerrainSamples:1,damagedProtectedStructure:1},records:{maxBlockedStreak:{s:20},maxPairOverlapStreak:{s:0}}});assert.equal(x.status,1);const r=JSON.parse(x.stdout);assert.ok(r.regressions.some(s=>s.includes('blockedTerrainSamples')));assert.ok(r.regressions.some(s=>s.includes('damagedProtectedStructure')));assert.ok(r.regressions.some(s=>s.includes('maxBlockedStreak')))});
test('reject missing or mismatching evidence',()=>{for(const x of [compare(base,{...base,seed:211}),compare(base,base,{expected:A}),compare(base,base,{missingPass:true}),compare(base,{...base,initial:{...base.initial,base:[100,1900]}})]){assert.notEqual(x.status,0);assert.match(x.stderr,/QA compare:/)}});
test('new failure to complete or loss of persistence guard fails',()=>{const x=compare(base,{...base,over:false,settled:false,winner:null,finalProfileChanged:true,reset:{time:1}});assert.equal(x.status,1);const r=JSON.parse(x.stdout);assert.ok(r.regressions.some(s=>s.includes('completion')));assert.ok(r.regressions.some(s=>s.includes('profile')))});
test('night mode changes remain diagnostic but exceeding pack size or protected damage fails',()=>{
 const disabled={...base,nightAudit:{supported:true,enabled:false,maxActive:0,maxPacks:[0,0]}};
 const enabled={...base,nightAudit:{supported:true,enabled:true,maxActive:10,maxPacks:[5,5]}};
 let x=compare(disabled,enabled);
 assert.equal(x.status,0,x.stderr);
 const p=JSON.parse(x.stdout).pairs[0];
 assert.equal(p.baseline.nightAudit.enabled,false);
 assert.equal(p.candidate.nightAudit.enabled,true);
 x=compare(disabled,{...enabled,nightAudit:{...enabled.nightAudit,maxActive:11,maxPacks:[6,5]},metrics:{wolfProtectedHeroDamage:1,wolfBlockedTerrain:2,wolfOverlap:1}});
 assert.equal(x.status,1);
 const errors=JSON.parse(x.stdout).regressions;
 for(const k of ['nightPackLimit','wolfProtectedHeroDamage','wolfBlockedTerrain','wolfOverlap']) assert.ok(errors.some(s=>s.includes(k)),k);
});
