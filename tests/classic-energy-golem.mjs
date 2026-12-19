import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {isEnergyGolem,energyGolemClip} from '../arena/classic-energy-golem-view.mjs';

test('only the named neutral Energy Golem replaces the turtle',()=>{
 const camp={kind:'camp',name:'Энергоголем'};
 assert.equal(isEnergyGolem(camp),true);
 assert.equal(isEnergyGolem({...camp,kind:'hero'}),false);
 assert.equal(isEnergyGolem({...camp,name:'Черепаха'}),false);
 assert.equal(isEnergyGolem(null),false);
});
test('visual states map to authored clips without creating gameplay signals',()=>{
 assert.equal(energyGolemClip({hp:0},8,null),'Death');
 assert.equal(energyGolemClip({hp:10,flash:10,swing:9},8,{phase:.2}),'HitReaction');
 assert.equal(energyGolemClip({hp:10,swing:8.3},8,{phase:.2}),'Attack');
 assert.equal(energyGolemClip({hp:10,monsterAction:'Run'},8,{phase:.2}),'Respawn');
 assert.equal(energyGolemClip({hp:10,monsterAction:'Run'},8,null),'Run');
 assert.equal(energyGolemClip({hp:10,monsterAction:'Attack'},8,null),'Idle');
 assert.equal(energyGolemClip({hp:10,warning:{until:9}},8,null),'Warning');
 assert.equal(energyGolemClip({hp:10,devMonsterClip:'Warning'},8,null),'Warning');
});
test('original GLB has complete skinned authored camp actions within mesh and download budgets',()=>{
 const packed=fs.readFileSync(new URL('../arena/classic-monsters/energygolem.glb.gz',import.meta.url));
 const glb=gunzipSync(packed);
 assert.equal(glb.toString('ascii',0,4),'glTF');
 assert.ok(packed.length<500000);
 const g=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.ok(g.skins[0].joints.length>=12);
 for(const name of ['Idle','Walk','Run','Warning','Attack','HitReaction','Death','Respawn']){
  const animation=g.animations.find(a=>a.name===name);
  assert.ok(animation?.channels.length>=12,name);
 }
 const primitives=g.meshes.flatMap(m=>m.primitives);
 assert.ok(primitives.every(p=>Number.isInteger(p.attributes.JOINTS_0)));
 assert.ok(primitives.reduce((n,p)=>n+g.accessors[p.indices].count/3,0)<8500);
});
