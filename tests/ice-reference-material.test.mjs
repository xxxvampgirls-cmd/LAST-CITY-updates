import test from 'node:test';import assert from 'node:assert/strict';import * as M from '../arena/ice-surface.mjs';
const w={size:3000,bases:[{x:165,y:2835},{x:2835,y:165}]};
test('winter painted material reference is mirrored and feathered only near the existing bases',()=>{
 assert.equal(M.iceMaterialReference?.(w,165,2835),1);
 assert.equal(M.iceMaterialReference?.(w,2835,165),1);
 assert.equal(M.iceMaterialReference?.(w,1500,1500),0);
 assert.ok(M.iceMaterialReference(w,425,2835)>0&&M.iceMaterialReference(w,425,2835)<1);
 assert.equal(M.iceMaterialReference(w,425,2835),M.iceMaterialReference(w,2575,165));
});
test('real material weights separate powder, compacted path and rock slope smoothly',()=>{
 const f=M.iceMaterialWeights;assert.equal(typeof f,'function');
 for(const [road,slope] of [[0,0],[1,0],[0,.8],[.5,.2]]){const a=f(road,slope);assert.ok(a.every(v=>v>=0&&v<=1));assert.ok(Math.abs(a.reduce((s,x)=>s+x,0)-1)<1e-8);}
 assert.ok(f(1,0)[1]>.9);assert.ok(f(0,.8)[2]>.9);assert.ok(f(0,0)[0]>.9);
});
test('radial paving remains flat and fades into existing snow',()=>{
 assert.equal(M.icePlazaBlend(100),1);assert.equal(M.icePlazaBlend(167),0);
 let previous=1;for(let r=143;r<=167;r++){let x=M.icePlazaBlend(r);assert.ok(x<=previous&&x>=0);previous=x;}
});
