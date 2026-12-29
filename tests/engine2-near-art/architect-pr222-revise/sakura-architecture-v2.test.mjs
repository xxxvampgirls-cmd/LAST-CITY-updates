import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const dir=resolve(process.argv[2]||'exact-pr222-fixture');
const {makeValley}=await import(pathToFileURL(resolve(dir,'classic-terrain.mjs')));
// Classic's browser script declares riverLayout at top level.
import vm from 'node:vm';
const browser={};
vm.runInNewContext(readFileSync(resolve(dir,'classic-river.js'),'utf8'),browser);
globalThis.window=browser;
const xy=([x,y])=>({x:x*3000,y:y*3000});
const top=[[.055,.945],[.1,.9],[.1,.48],[.14,.18],[.24,.1],[.9,.1],[.945,.055]].map(xy);
const paths=[top,[[.055,.945],[.1,.9],[.32,.68],[.5,.5],[.68,.32],[.9,.1],[.945,.055]].map(xy),
  top.map(p=>({x:3000-p.x,y:3000-p.y})).reverse()];
// Reduced fixture: real mobile terrain code and lanes, no live tactical objects.
const w={size:3000,index:0,paths,cross:[],rocks:[],camps:[],bosses:[],towers:[],bases:[]};
const valley=makeValley(w,true,'full');

import {build} from './sakura-architecture-v2-build.mjs';
import {architecture} from './sakura-architecture-v2.mjs';
import {reviewGLB} from './sakura-review-glb.mjs';
export {valley};
const terrain={height:valley.height,allow:(x,z,r)=>Math.abs(valley.bank(x,z))>r+65};
export const recipes=['house','temple','ruin'].map((kind,i)=>({kind,x:1750+i*440,z:628,seed:411+i}));
if(process.argv[1].endsWith('architecture-v2.test.mjs')){
  const flat={height:()=>0,allow:()=>true};
  const seen=new Set();
  for(const base of recipes){
    const spec={...base,...terrain};
    const model=architecture(spec),glb=reviewGLB(model);
    assert.deepEqual(glb,reviewGLB(architecture(spec)));
    assert.equal(glb.readUInt32LE(8),glb.length);
    assert.throws(()=>architecture({...spec,budget:8}),/budget/);
    assert.throws(()=>architecture({...spec,height:x=>x}),/slope/);
    assert.throws(()=>architecture({...spec,allow:()=>false}),/occupied/);
    for(const seed of [base.seed,1,2,3,5,12,42,180,713]){
      const m=seed===base.seed?model:architecture({...base,...flat,seed,yaw:seed*.45});
      const {positions,indices,uvs,colors}=m.mesh,info=m.accepted[0];
      assert.equal(info.hero,48);
      assert.equal(positions.length/3,uvs.length/2);
      assert.equal(colors.length/4,positions.length/3);
      assert(indices.length/3<=6500);
      assert([...uvs,...colors].every(v=>v>=0&&v<=1));
      for(let i=0;i<positions.length;i+=3)assert(Math.hypot(positions[i]-info.x,positions[i+2]-info.z)<=info.radius+.0001);
      const pos=i=>positions.slice(i*3,i*3+3);
      for(let j=0;j<indices.length;j+=3){
        const [a,b,c]=indices.slice(j,j+3).map(pos);
        const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i]);
        assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-6);
      }
      seen.add(JSON.stringify([info.kind,info.bay,info.wall,info.age]));
      if(globalThis.BABYLON){
        const B=globalThis.BABYLON;
        Object.assign(new B.VertexData(),m.mesh)._validate();
      }
    }
  }
  assert.equal(seen.size,27);
  console.log('27 variants passed. Babylon:',globalThis.BABYLON?.Engine.Version);
  const selected=process.argv[4]?JSON.parse(readFileSync(process.argv[4],'utf8').replace(/^\uFEFF/,'')):recipes;
  if(process.argv[3])console.table(build(process.argv[3],selected,terrain).map(({kind,counts,bytes,low,high})=>({kind,bytes,low,high,triangles:Object.values(counts).reduce((a,b)=>a+b)})));
}

