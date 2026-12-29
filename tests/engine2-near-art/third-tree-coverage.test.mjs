import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';
import {decodeNaturePack} from './nature-pack.mjs';
import {thirdTreeOccludes} from './third-tree-occlusion.mjs';
import {buildTreeCoverage,rayTreeCoverage,thirdTreeCoverageOccludes,thirdTreeCoverageStable} from './third-tree-coverage.mjs';
const pack=decodeNaturePack(zlib.gunzipSync(fs.readFileSync(new URL('./classic-nature-hybrid-pack.bin.gz',import.meta.url))));
const report=JSON.parse(fs.readFileSync(new URL('./rendered-occlusion-targeted/report.json',import.meta.url)));
const tree=report.fixture.tree,hero=report.rows[0].player,eye=report.rows[0].eye,ground=report.fixture.heroGround,pine=pack.pine;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Independent brute-force reference for tests only; actual runtime never uses this.
function brute(positions,indices,M,hero,eye,ground){
 const points=[];for(let i=0;i<positions.length;i+=3){const x=positions[i],y=positions[i+1],z=positions[i+2];points.push([M[0]*x+M[4]*y+M[8]*z+M[12],M[2]*x+M[6]*y+M[10]*z+M[14],M[1]*x+M[5]*y+M[9]*z+M[13]])}
 const o=[eye.x,eye.y,eye.z],dx=hero.x-eye.x,dy=hero.y-eye.y,dist=Math.hypot(dx,dy);
 for(const [height,side] of [[35,0],[20,0],[35,-8],[35,8]]){const d=sub([hero.x-dy/dist*side,hero.y+dx/dist*side,ground+height],o);
  for(let i=0;i<indices.length;i+=3){const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]],e1=sub(b,a),e2=sub(c,a),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-9)continue;
   const inv=1/det,s=sub(o,a),u=inv*dot(s,h);if(u<0||u>1)continue;const q=cross(s,e1),v=inv*dot(d,q);if(v<0||u+v>1)continue;const t=inv*dot(e2,q);if(t>=.035&&t<=.985)return true;
  }
 }return false;
}
test('actual 043 false positive rejected by every source LOD; known mesh-hit positive retained',()=>{
 const index=buildTreeCoverage(pine.positions,pine.levels);assert.ok(index);
 assert.equal(thirdTreeOccludes(tree,hero,eye,ground),true);
 // Translate actual observed sightline 10 units east; deterministic triangle-positive test,
 // not a native camera fixture or gameplay/legal-coordinate proof.
 const h2={...hero,x:hero.x+10},e2={...eye,x:eye.x+10};
 assert.equal(thirdTreeOccludes(tree,h2,e2,ground),true);
 const result=[];
 for(let l=0;l<pine.levels.length;l++){
  const negative=thirdTreeCoverageOccludes(index,l,tree.matrix,hero,eye,ground),positive=thirdTreeCoverageOccludes(index,l,tree.matrix,h2,e2,ground);
  assert.equal(brute(pine.positions,pine.levels[l],tree.matrix,hero,eye,ground),false);
  assert.equal(brute(pine.positions,pine.levels[l],tree.matrix,h2,e2,ground),true);
  assert.equal(negative.hit,false);assert.equal(positive.hit,true);
  assert.ok(!negative.capped&&!positive.capped&&negative.tests<=192&&positive.tests<=192&&negative.cells<=72&&positive.cells<=72);
  result.push({lod:l,negative,positive});
 }
 console.log('ACTUAL_043_AND_POSITIVE',JSON.stringify(result));
});
test('bounded grid agrees with brute force around observed canopy and inverse rotated/nonuniform matrix',()=>{
 const index=buildTreeCoverage(pine.positions,pine.levels);let comparisons=0;
 for(let shift=-20;shift<=20;shift+=4)for(let dy=-8;dy<=8;dy+=8){
  const h={...hero,x:hero.x+shift,y:hero.y+dy},e={...eye,x:eye.x+shift,y:eye.y+dy};
  for(let l=0;l<pine.levels.length;l++){
   const a=thirdTreeCoverageOccludes(index,l,tree.matrix,h,e,ground),b=brute(pine.positions,pine.levels[l],tree.matrix,h,e,ground);
   if(!a.capped)assert.equal(a.hit,b);else if(a.hit)assert.equal(b,true);
   comparisons++;
  }
 }
 console.log('BRUTE_COMPARISONS',comparisons);
});
test('budget, invalid matrix, empty inputs and no-hit fail safely',()=>{
 const index=buildTreeCoverage(pine.positions,pine.levels);const h2={...hero,x:hero.x+10},e2={...eye,x:eye.x+10};
 assert.equal(thirdTreeCoverageOccludes(index,0,tree.matrix,h2,e2,ground,{maxTests:0}).hit,false);
 assert.equal(thirdTreeCoverageOccludes(index,0,tree.matrix,h2,e2,ground,{maxCells:0}).hit,false);
 assert.equal(thirdTreeCoverageOccludes(index,0,Array(16).fill(0),h2,e2,ground).hit,false);
 assert.equal(thirdTreeCoverageOccludes(null,0,tree.matrix,h2,e2,ground).hit,false);
 assert.equal(buildTreeCoverage(pine.positions,pine.levels,{maxReferences:1}),null);
 assert.equal(rayTreeCoverage(index,99,tree.matrix,eye,{...hero,z:ground+35}).hit,false);
});
test('actual original tree sources all build without new geometry allocation',()=>{
 const keys=['sakura','sakura-rich','sakura-landmark','maple','maple-rich','pine','bamboo'];let bytes=0,refs=0;
 const start=performance.now(),rows=[];
 for(const key of keys){const asset=pack[key],a=buildTreeCoverage(asset.positions,asset.levels);assert.ok(a,key);
  assert.equal(a.positions,asset.positions);for(let i=0;i<asset.levels.length;i++)assert.equal(a.grids[i].indices,asset.levels[i]);
  bytes+=a.report.bytes;refs+=a.report.references;rows.push({key,...a.report});
 }
 console.log('TREE_INDEX_BUDGET',JSON.stringify({bytes,refs,ms:performance.now()-start,rows}));
 assert.ok(bytes<2_000_000,'spatial index budget');
});

test('all-LOD stable gate rejects 043 and accepts deterministic actual geometry hit within single shared budget',()=>{
 const index=buildTreeCoverage(pine.positions,pine.levels),h2={...hero,x:hero.x+10},e2={...eye,x:eye.x+10};
 const n=thirdTreeCoverageStable(index,0,tree.matrix,hero,eye,ground),p=thirdTreeCoverageStable(index,0,tree.matrix,h2,e2,ground);
 assert.equal(n.hit,false);assert.equal(p.hit,true);assert.equal(p.levelsChecked,4);
 assert.ok(p.tests<=192&&p.cells<=128&&!p.capped);
 assert.equal(thirdTreeCoverageStable(index,0,tree.matrix,h2,e2,ground,{maxTests:2}).hit,false);
 console.log('STABLE_GATE',JSON.stringify({negative:n,positive:p}));
});
