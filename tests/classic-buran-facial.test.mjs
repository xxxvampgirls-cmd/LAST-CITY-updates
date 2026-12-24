import assert from 'node:assert/strict';
import {test} from 'node:test';
import {petFacePose} from '../arena/classic-pet-facial.mjs';
test('all influences bounded; deterministic and independent phases',()=>{
 let different=0,blinks=0;
 for(let i=0;i<1800;i++){let t=i/60;let a=petFacePose('buran',t,'idle',t,1),b=petFacePose('buran',t,'idle',t,2);
  for(const x of Object.values(a))assert.ok(Number.isFinite(x)&&x>=0&&x<=1);
  assert.deepEqual(a,petFacePose('buran',t,'idle',t,1));
  if(Math.abs(a.Blink-b.Blink)>.2)different++;if(a.Blink>.7)blinks++;
 }
 assert.ok(different>0&&blinks>0);
});
test('death relaxes face, no breathing or alert, no looping blink',()=>{
 assert.ok(petFacePose('buran',7,'death',.5,1).Blink>.99);
 const a=petFacePose('buran',9,'death',2.5,2);
 assert.equal(a.Breath,0);assert.equal(a.AlertBrow,0);assert.equal(a.SoftSmile,0);
});
test('combat and quiet expression differ, no gameplay/root changes',()=>{
 const idle=petFacePose('buran',.5,'idle',.5,1),attack=petFacePose('buran',.5,'attack',.5,1);
 assert.ok(idle.Breath>attack.Breath&&attack.AlertBrow>idle.AlertBrow);
 assert.deepEqual(Object.keys(idle).sort(),['AlertBrow','Blink','Breath','MouthOpen','SoftSmile']);
});

test('authored howl opens mouth, sleep closes eyes and breathing persists',()=>{let a=petFacePose('buran',1.1,'howl',1.1,1);assert.ok(a.MouthOpen>.9);assert.equal(petFacePose('buran',4,'sleep',4,1).Blink,1);assert.equal(petFacePose('buran',4,'sleep',4,1).MouthOpen,0);});

test('Buran uses connected anatomical deform bones, not independently translated paw controls', async()=>{
 const fs=await import('node:fs');const b=fs.readFileSync(new URL('../arena/classic/companions/buran.glb',import.meta.url));
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());const skin=j.skins[0];assert.equal(skin.joints.length,38);
 const jointSet=new Set(skin.joints),parents=new Map();for(let i=0;i<j.nodes.length;i++)for(const c of j.nodes[i].children||[])parents.set(c,i);
 for(const i of skin.joints)if(i!==skin.skeleton)assert.ok(jointSet.has(parents.get(i)));
 for(const side of ['L','R'])for(const name of ['Scapula','Humerus','Forearm','Metacarpus','ForeToe','Femur','Tibia','Metatarsus','HindToe'])assert.ok(j.nodes.some(n=>n.name===name+'.'+side));
 assert.equal(j.animations.length,35);for(const anim of j.animations)for(const ch of anim.channels)if(ch.target.path==='translation')assert.equal(ch.target.node,skin.skeleton);
 for(const m of j.meshes)assert.deepEqual(m.extras.targetNames,['Blink','SoftSmile','Breath','AlertBrow','MouthOpen']);
});
