import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as motion from '../arena/classic-motion.mjs';
const words=fs.readFileSync(new URL('../arena/classic-ual.bin',import.meta.url));
const n=words.readUInt32LE(0),clips=JSON.parse(words.toString('utf8',4,n+4));
const raw=new Int16Array(Uint8Array.from(words.subarray(n+4)).buffer);
function armVariation(name){
 const [offset,start,end]=clips[name];
 const sample=i=>[5,6,7,11,12,13].flatMap(j=>Array.from(raw.subarray(offset+i*69+1+j*4,offset+i*69+5+j*4)));
 const fr=sample(0);
 let change=0;
 for(let i=1;i<=Math.ceil((end-start)/2);i++){
  const r=sample(i);
  for(let j=0;j<r.length;j+=4){
   let plus=0,minus=0;
   for(let k=j;k<j+4;k++){plus+=(r[k]+fr[k])**2;minus+=(r[k]-fr[k])**2;}
   change=Math.max(change,Math.sqrt(Math.min(plus,minus))/32767);
  }
 }
 return change;
}
test('Silver Ninja does not play frozen arm clips; other heroes keep their current presentation',()=>{
 const choose=motion.presentationClip??((id,name)=>name);
 for(const clip of ['Sword_Heavy_A','Sword_Heavy_B','OverhandThrow']){
  assert.ok(armVariation(clip)<.001,clip+' sample documents the shipped frozen placeholder');
  const chosen=choose(5,clip);
  assert.ok(armVariation(chosen)>.25,`Silver Ninja's ${clip} -> ${chosen} must animate real arm joints`);
  for(const id of [0,1,2,3,4,6,7,8,9])assert.equal(choose(id,clip),id===3&&clip==='OverhandThrow'?'Oni_Resonator_Burst':clip);
 }
 assert.equal(choose(5,'Sword_Regular_B'),'Sword_Regular_B');
 assert.deepEqual(motion.motionProfile(5).strikes,['Sword_Heavy_A','Sword_Attack_Standing','OverhandThrow']);
 for(const [sequence,phase] of [[1,.773],[2,.283],[3,.8]])assert.equal(motion.impactDelay({team:1,i:0,sequence,period:2}),phase*2);
});
