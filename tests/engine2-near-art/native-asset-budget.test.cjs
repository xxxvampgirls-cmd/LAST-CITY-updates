const test=require('node:test'),assert=require('node:assert/strict');
let report;try{report=require('./native-asset-budget.cjs')}catch{}
const row=(uid,rootUid,rootName,pass,indices,mesh='node0')=>({meshUid:uid,root:{uid:rootUid,name:rootName},mesh,pass,indices,calls:3});
test('identical GLTF node names remain separate by root; multiple render passes stay distinct',()=>{
 assert.equal(typeof report?.summarizeFrame,'function');
 const f={label:'fixture',totals:[{indices:360,calls:3},{indices:360,calls:3},{indices:360,calls:3}],rows:[row(5,1,'hero-a','target:sun_shadowMap',270),row(5,1,'hero-a','target:PostProcessRTT-highlights',270),row(6,2,'hero-b','target:sun_shadowMap',270)]};
 const a=report.summarizeFrame(f);
 assert.equal(a.roots.length,2);assert.equal(a.roots[0].triangles,60);assert.equal(a.roots[0].shadowTriangles,30);assert.equal(a.roots[0].colorTriangles,30);assert.equal(a.roots[1].triangles,30);assert.equal(a.unattributedTriangles,30);
 assert.deepEqual(a.ambiguousNames,[{mesh:'node0',roots:2}]);
});
test('missing identity is explicitly unattributed, not merged by mesh label',()=>{
 assert.equal(typeof report?.summarizeFrame,'function');
 const f={totals:[{indices:90,calls:2}],rows:[{mesh:'node0',pass:'main',indices:45,calls:1},row(2,2,'hero-b','main',45)]};
 const a=report.summarizeFrame(f);assert.equal(a.roots.length,1);assert.equal(a.unattributedTriangles,15);
});
test('negative accounting residual exposes over-attribution instead of hiding it',()=>{
 assert.equal(typeof report?.summarizeFrame,'function');
 const a=report.summarizeFrame({totals:[{indices:30,calls:1}],rows:[row(1,1,'tree','main',60)]});
 assert.equal(a.unattributedTriangles,-10);
});
