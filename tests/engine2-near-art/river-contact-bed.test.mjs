import test from 'node:test';import assert from 'node:assert/strict';
import {makeContactBed,tessellateContactTile,makeContactWater} from './river-contact-bed.mjs';
const S=3000,n=176,step=S/n,bank=(x,z)=>(x-z)/2,land=(x,z)=>Math.min(8,-8+Math.abs(bank(x,z))*.35),bridge={x:1500,y:1500},v={S,n,step,bank,land,stream:t=>({x:t,y:t}),bridges:[bridge]},w={index:0,river:{blocked:(x,z)=>Math.abs(bank(x,z))<38&&Math.abs(x+z-3000)>100}};
test('same render-only continuous bed and water contact; never touches walkable or bridge area',()=>{
 const b=makeContactBed(w,v,bridge,'B');let count=0;
 for(let z=1100;z<1900;z+=2)for(let x=z-90;x<z+90;x+=2){const old=land(x,z),now=b.height(x,z);if(now!==old){count++;assert.ok(w.river.blocked(x,z));assert.ok(Math.hypot(x-1500,z-1500)>108);assert.ok(Math.abs(bank(x,z))<34);assert.ok(Math.abs(now-old)<12)}}
 assert.ok(count>1000);assert.equal(b.height(1800,1700),land(1800,1700));assert.equal(b.height(1500,1500),land(1500,1500));
});
test('tessellation preserves the exact original grid outside active cells, consistent edges',()=>{
 const b=makeContactBed(w,v,bridge,'B'), tile={positions:[],normals:[],uvs:[],indices:[]},i=78,j=65,wp=17,hp=17;
 for(let z=0;z<hp;z++)for(let x=0;x<wp;x++){const X=(i+x)*step,Z=(j+z)*step,k=z*wp+x;tile.positions.push(X,land(X,Z),Z);tile.normals.push(0,1,0);tile.uvs.push(X/S,Z/S);if(x<wp-1&&z<hp-1)tile.indices.push(k,k+wp,k+1,k+1,k+wp,k+wp+1)}
 const d=tessellateContactTile(tile,wp,hp,b);assert.ok(d.positions.length>tile.positions.length);assert.ok(d.indices.length>tile.indices.length);assert.equal(d.uvs.length,d.positions.length/3*2);
 for(let k=0;k<d.positions.length;k+=3){const [x,y,z]=d.positions.slice(k,k+3);assert.ok(Math.abs(y-b.height(x,z))<1e-6);if(!w.river.blocked(x,z))assert.equal(y,land(x,z))}
});
test('only focal ribbon changes, with actual depth and unchanged topology',()=>{
 const b=makeContactBed(w,v,bridge,'B'),d={positions:[1100,3,1100,1250,4,1250,1500,5,1500,1750,4,1750,2000,2,2000],indices:[0,1,2,2,3,4],normals:Array(15).fill(0),uvs:Array(10).fill(0)};
 const p=makeContactWater(d,b);assert.deepEqual(p.indices,d.indices);assert.deepEqual(p.positions.slice(0,3),d.positions.slice(0,3));assert.deepEqual(p.positions.slice(6,9),d.positions.slice(6,9));assert.ok(p.positions[4]<d.positions[4]);assert.ok(p.depthField[1]>0);assert.equal(p.depthField[2],0);assert.deepEqual(d.positions,[1100,3,1100,1250,4,1250,1500,5,1500,1750,4,1750,2000,2,2000]);
});
