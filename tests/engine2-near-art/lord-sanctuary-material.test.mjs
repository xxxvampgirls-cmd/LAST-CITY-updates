import {test} from 'node:test';import assert from 'node:assert/strict';
import {buildLordSanctuary as oldBuild} from './classic-lord-sanctuary-original.mjs';
import {buildLordSanctuary as newBuild,shrineAtlasSlot} from './classic-lord-sanctuary-textured.mjs';
const home={x:72,y:100},river={bank:(x,z)=>x,blocked:(x,z)=>Math.abs(x)<36,bridges:[]},height=(x,z)=>2+.002*x,params={height,river,entryAngle:.5};
test('original shrine footprint and full render geometry remain identical',()=>{
 const a=oldBuild(home,params);assert.ok(a);
 for(const mode of ['off','A','B']){
  const b=newBuild(home,{...params,artMode:mode});
  assert.deepEqual(b.anchor,a.anchor);
  for(const k of ['floor','details'])for(const stream of ['positions','normals','indices'])assert.deepEqual(b[k][stream],a[k][stream]);
  if(mode==='off'||mode==='A'){assert.deepEqual(b.floor.colors,a.floor.colors);assert.deepEqual(b.details.colors,a.details.colors)}
  if(mode!=='off')for(const k of ['floor','details']){
   assert.equal(b[k].uvs.length,b[k].positions.length/3*2);
   assert.ok(b[k].uvs.every(Number.isFinite));
   assert.ok(b[k].uvs.every(u=>u>=0&&u<=1));
  }
 }
});
test('authored material groups use existing roofing, timber, stone and neutral slots',()=>{
 assert.equal(shrineAtlasSlot('202f42'),0);assert.equal(shrineAtlasSlot('604244'),1);assert.equal(shrineAtlasSlot('75888d'),2);assert.equal(shrineAtlasSlot('c2a870'),4);
});
test('render-only sun seal never moves floor or old architecture and has bounded added geometry',async()=>{
 const {buildLordSanctuary}=await import('./classic-lord-sanctuary-seal.mjs');
 const b=buildLordSanctuary(home,{...params,artMode:'B'}),c=buildLordSanctuary(home,{...params,artMode:'C'});
 assert.deepEqual(c.anchor,b.anchor);assert.deepEqual(c.floor,b.floor);
 // The crest is inserted after rim and before monument, so compare old prefix and suffix.
 const extra=c.details.positions.length-b.details.positions.length;assert.ok(extra>0&&extra<1800);
 const p=b.details.positions,q=c.details.positions;
 let at=0;while(p[at]===q[at]&&at<p.length)at++;
 assert.deepEqual(q.slice(at+extra),p.slice(at));
 assert.ok(c.details.uvs.length===c.details.positions.length/3*2);
 assert.ok((c.details.indices.length-b.details.indices.length)/3<=240);
});
test('final shared emissive mask changes only original lamp UVs, never geometry or colors',async()=>{
 const {buildLordSanctuary:seal}=await import('./classic-lord-sanctuary-seal.mjs');
 const {buildLordSanctuary:final}=await import('./classic-lord-sanctuary-final.mjs');
 const a=seal(home,{...params,artMode:'C'}),b=final(home,{...params,artMode:'C'});
 assert.deepEqual(b.floor,a.floor);assert.deepEqual(b.anchor,a.anchor);
 for(const stream of ['positions','normals','indices','colors'])assert.deepEqual(b.details[stream],a.details[stream]);
 const changed=[];for(let i=0;i<a.details.uvs.length;i+=2)if(a.details.uvs[i]!==b.details.uvs[i]||a.details.uvs[i+1]!==b.details.uvs[i+1])changed.push([b.details.uvs[i],b.details.uvs[i+1]]);
 assert.ok(changed.length>0&&changed.length<120);assert.ok(changed.every(([u,v])=>u===.94&&v===.017));
});
