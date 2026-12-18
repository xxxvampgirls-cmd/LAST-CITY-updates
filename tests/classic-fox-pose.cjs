const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../arena/classic-fox-pose.js');
const flat=(f)=>P.channels.map(k=>Math.round(f[k]*1e5)/1e5);
test('every companion pose contributes its own bounded animation, not an aliased clip',()=>{
 const poses=new Set();
 for(const pose of P.poses){
   const f={pose,phase:.35,poseIntensity:.9},keys=[];
   for(let i=1;i<=17;i++){
     f.poseAge=P.duration(pose)*i/19;f.phase=i/19;
     const q=P.sample(f);
     assert(P.channels.every(k=>Number.isFinite(q[k])&&Math.abs(q[k])<=1.6),pose);
     keys.push(flat(q).join(','));
   }
   assert(!poses.has(keys.join(';')),pose);poses.add(keys.join(';'));
 }
 assert.equal(poses.size,26);
});
test('motion, danger and reunion interrupt an autonomous sleep or idle',()=>{
 let f={ownerId:1,gait:'idle',phase:0,state:'follow',ownerSpeed:0};
 let h={alive:true};
 P.advance(f,h,.02,0);f.pose='sleep';f.poseAge=1;
 f.gait='run';f.moving=true;f.speed=225;f.ownerSpeed=225;
 P.advance(f,h,.02,.02);assert.equal(f.pose,'run');assert.equal(f.previousPose,'sleep');
 h.danger=true;f.moving=false;P.advance(f,h,.02,.04);assert.equal(f.pose,'startled');
 h.danger=false;h.alive=false;f.state='return';P.advance(f,h,.02,.06);assert.equal(f.pose,'whimper');
 h.alive=true;f.state='follow';P.advance(f,h,.02,.08);assert.equal(f.pose,'reunion');
 f.state='victory';P.advance(f,h,.02,.1);assert.equal(f.pose,'victory');
});
test('ten personality profiles have distinct frequencies and autonomous habits',()=>{
 const traits=new Set(),signatures=new Set();
 for(let n=0;n<10;n++){
   let f={ownerId:n,phase:0,gait:'idle',state:'follow',ownerSpeed:0};
   let series=new Set();
   for(let i=0;i<840;i++){P.advance(f,{alive:true},.05,i*.05);series.add(f.pose);}
   assert(series.size>=4);
   traits.add(f.temperament);signatures.add([...series].sort().join('/'));
 }
 assert.equal(traits.size,10);assert(signatures.size>=8);
});
test('transitions from rest to sprint preserve rig continuity and offer reusable outputs',()=>{
 const f={pose:'sleep',poseAge:1.4,phase:.25,poseIntensity:1};
 const before=P.sample(f),cache={};assert.equal(P.sample(f,cache),cache);
 P.advance(f,{alive:true},.001,0);
 // The behavior later requests a legitimate interruption from sleep.
 Object.assign(f,{gait:'run',moving:true,speed:174,ownerSpeed:174});
 P.advance(f,{alive:true},.001,.001);
 const next=P.sample(f);
 assert(Math.max(...P.channels.map(k=>Math.abs(next[k]-before[k])))<.03);
});
