const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const modulePath=path.resolve(__dirname,'../arena/classic-night-hunt.js');
const hasNight=fs.existsSync(modulePath);
const runner=require('../scripts/classic-fast-auto-qa.cjs');
test('sample uses actual exposed wolf state; flags dry/terrain and overlap, not hidden wolves',{skip:!hasNight},()=>{
 const {createNightHunt,dryFootprint}=require(modulePath);
 const hunt=createNightHunt();
 hunt.step(340,.05,[],true);hunt.step(342,.05,[],true);
 const visible=hunt.wolves.filter(w=>w.exposed&&w.hp>0);
 assert.equal(visible.length,10);
 const metrics={},stats={}; const river={bank:()=>100,bridges:[]};
 runner.sampleNightHunt(visible,()=>true,w=>dryFootprint(river,w.x,w.y,w.bodyRadius),metrics,stats);
 assert.equal(stats.samples,1);assert.equal(stats.maxActive,10);
 assert.deepEqual(stats.maxPacks,[5,5]);assert.deepEqual(metrics,{});
 visible[0].x=visible[1].x;visible[0].y=visible[1].y;
 runner.sampleNightHunt(visible,w=>w!==visible[2],w=>w!==visible[3],metrics,stats);
 assert.equal(metrics.wolfBlockedTerrain,2);assert.equal(metrics.wolfOverlap,1);
 assert.equal(stats.samples,2);
});
test('sample excludes hidden/dead wolves, reports pack caps and dry/terrain independently',()=>{
 const wolves=Array.from({length:12},(_,i)=>({x:i*50,y:0,hp:i===11?0:10,exposed:i!==10,bodyRadius:14,packId:i<5?0:1}));
 const m={},s={};
 runner.sampleNightHunt(wolves,w=>w!==wolves[2],w=>w!==wolves[3],m,s);
 assert.equal(s.maxActive,10);assert.deepEqual(s.maxPacks,[5,5]);
 assert.equal(m.wolfBlockedTerrain,2);
 assert.equal(m.wolfOverlap,undefined);
});
test('only confirmed wolf to hero damage counts protected contact; both teams measured',()=>{
 const m={},s={};const w={kind:'nightWolf'},h={kind:'hero',team:0,hp:80},h2={kind:'hero',team:1,hp:90};
 runner.recordNightDamage(w,h,100,true,m,s);
 runner.recordNightDamage(w,h2,100,false,m,s);
 runner.recordNightDamage(w,{...h,hp:100},100,true,m,s);
 runner.recordNightDamage(h,w,100,false,m,s);
 assert.equal(m.wolfProtectedHeroDamage,1);
 assert.deepEqual(s.damageByTeam,[20,10]);
 assert.equal(s.heroContacts,2);
});
