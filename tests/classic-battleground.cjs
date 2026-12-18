const assert=require('node:assert/strict');
(async()=>{
const {buildBattleground,biomeAt,roadEdge}=await import('../arena/classic-battleground.mjs');
const size=3000,S=size,p=(x,y)=>({x,y});
const mid=[p(165,2835),p(1500,1500),p(2835,165)];
const world={size,index:0,paths:[mid,mid,mid],cross:[[p(700,1700),p(1400,1080)]],
 rocks:[{x:960,y:1380,r:58,zone:'blossom'},{x:2040,y:1620,r:58,zone:'blossom'}],
 bases:[p(165,2835),p(2835,165)],towers:[{...p(1300,1700),lane:1,team:0,kind:'tower'},{...p(1700,1300),lane:1,team:1,kind:'tower'}],
 camps:[{...p(720,1680),name:'Скарабей',kind:'camp'},{...p(2280,1320),name:'Скарабей',kind:'camp'}],bosses:[]};
world.cross.push(world.cross[0].map(o=>p(S-o.x,S-o.y)).reverse());
const river={bank:(x,y)=>(x-y)/2};
const pilot=buildBattleground(world,river,'pilot'),full=buildBattleground(world,river,'full');
assert.equal(buildBattleground({...world,index:1},river,'full'),null);
assert.equal(buildBattleground(world,river,'off'),null);
assert.equal(pilot.coverage(1500,1500),1);
assert.equal(pilot.coverage(160,2810),0);
assert.equal(full.coverage(160,2810),1);
assert.equal(pilot.coverage(720,1680),1);
for(const [x,y] of [[1040,1350],[990,1350],[1410,1590],[1500,1500],[720,1680],[1300,1700],[160,2810],[2700,1600]]){
 assert.ok(Math.abs(full.relief(x,y)-full.relief(S-x,S-y))<1e-8,'Mirrored elevation');
 assert.ok(Math.abs(pilot.relief(x,y)-pilot.relief(S-x,S-y))<1e-8,'Mirrored pilot');
}
for(const [x,y] of [[1500,1500],[720,1680],[1300,1700],[900,1500]]) assert.equal(full.relief(x,y),0,'No relief at water, lanes or combat pads');
assert.ok(full.relief(970,1325)>5,'Elevated forest terrace');
assert.equal(biomeAt(S,740,1710),-1);assert.equal(biomeAt(S,2260,1290),1);
assert.equal(biomeAt(S,1500,1500),0);
for(let t=0;t<20;t+=.05)assert.ok(Math.abs(roadEdge(t,1))<=6);
console.log('PASS authored battleground: isolated feature, mirror heights, safe lanes and camps');
})().catch(e=>{console.error(e);process.exitCode=1});
