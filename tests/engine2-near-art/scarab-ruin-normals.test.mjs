import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildScarabRuins} from './classic-scarab-ruins-normal.mjs';
const anchor={x:625,y:1875,r:32},camp={x:750,y:1730},params={height:()=>0,entryAngle:0,anchor};
test('existing block wall normals point out and bevel up; exact geometry unchanged',()=>{
 const old=buildScarabRuins(camp,params),fixed=buildScarabRuins(camp,{...params,outwardNormals:true});
 for(const name of ['floor','details'])for(const key of ['positions','indices','colors'])assert.deepEqual(fixed[name][key],old[name][key]);
 assert.deepEqual(fixed.floor.normals,old.floor.normals);
 const a=fixed.details;
 assert.equal(a.positions.length/3,1272);
 for(let i=88;i<120;i+=4){
  const n=a.normals.slice(i*3,i*3+3);
  const dx=Array.from({length:4},(_,j)=>a.positions[(i+j)*3]-anchor.x).reduce((a,b)=>a+b,0)/4;
  const dz=Array.from({length:4},(_,j)=>a.positions[(i+j)*3+2]-anchor.y).reduce((a,b)=>a+b,0)/4;
  assert.ok(dx*n[0]+dz*n[2]>0,'wall should face outward');
  if(i%8===4)assert.ok(n[1]>0,'bevel should face up');
 }
 // 31 blocks, each 4 top vertices + 8 side/bevel quads.
 for(let b=0;b<31;b++){
  const base=84+b*36,center=[0,0];
  for(let j=0;j<4;j++){center[0]+=a.positions[(base+j)*3]/4;center[1]+=a.positions[(base+j)*3+2]/4;}
  for(let j=4;j<36;j+=4){const i=base+j,n=a.normals.slice(i*3,i*3+3);let dx=0,dz=0;
   for(let k=0;k<4;k++){dx+=(a.positions[(i+k)*3]-center[0])/4;dz+=(a.positions[(i+k)*3+2]-center[1])/4;}
   assert.ok(dx*n[0]+dz*n[2]>0,'block '+b+' side '+j);
   if(j%8===0)assert.ok(n[1]>0);
  }
 }
 assert.deepEqual(a.normals.slice(0,88*3),old.details.normals.slice(0,88*3));
 assert.deepEqual(a.normals.slice((84+31*36)*3),old.details.normals.slice((84+31*36)*3));
});
