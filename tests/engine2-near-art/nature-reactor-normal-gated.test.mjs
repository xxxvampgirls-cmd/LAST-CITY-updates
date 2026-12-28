import assert from 'node:assert/strict';import {buildReactor as original} from './classic-plasma-reactor.mjs';import {buildReactor as corrected} from './classic-plasma-reactor-nature-normal.mjs';
const actor={x:100,y:100},opts={height:()=>0,entryAngle:0,anchor:{x:0,y:0,r:35}},a=original(actor,opts),b=corrected(actor,{...opts,outwardNormals:true});
assert.deepEqual(a.floor,b.floor);for(const prop of ['positions','indices','colors'])assert.deepEqual(a.details[prop],b.details[prop]);
assert.equal(b.details.positions.length/3,668);assert.equal(b.details.indices.length,966);
const dot=(v,w)=>v.reduce((z,q,i)=>z+q*w[i],0);
for(let i=324;i<452;i+=4){
 const p=b.details.positions.slice(i*3,i*3+3),n=b.details.normals.slice(i*3,i*3+3);
 assert.ok(n[1]>=0,JSON.stringify({i,p,n}));if(i<420)assert.ok(dot(n,[p[0],0,p[2]])>0,JSON.stringify({i,p,n}));
}
assert.deepEqual(b.details.normals.slice(0,324*3),a.details.normals.slice(0,324*3));for(let i=324*3;i<b.details.normals.length;i++)assert.equal(b.details.normals[i],-a.details.normals[i]);
assert.deepEqual(corrected(actor,opts),original(actor,opts));assert.deepEqual(corrected(actor,{...opts,anchor:null,outwardNormals:true}),original(actor,{...opts,anchor:null}));
console.log('PASS exact 668 vertices / 966 indices / original colors; 344 anchored normals corrected, base floor preserved');
