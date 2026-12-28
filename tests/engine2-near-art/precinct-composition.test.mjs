import {test} from 'node:test';
import assert from 'node:assert/strict';
import {precinctAnchors,precinctPigment,tintScarabGeometry} from './precinct-composition.mjs';
const w={size:3000,index:0,camps:[{species:'scarab',home:{x:750,y:1730}},{species:'scarab',home:{x:2250,y:1270}},{species:'energygolem',home:{x:1200,y:540}},{species:'energygolem',home:{x:1800,y:2460}},{species:'x',x:100,y:100}],bush:[{x:800,y:1730,r:20}]};
const marks=new Map([[w.camps[0],{x:625,y:1875,r:32}],[w.camps[1],{x:2375,y:1125,r:32}]]);
const v={bank:()=>100};
test('authoritative anchors, deterministic and no gameplay mutation',()=>{
 const before=JSON.stringify(w),a=precinctAnchors(w,marks);
 assert.equal(a.length,6);assert.equal(JSON.stringify(w),before);
 assert.equal(precinctAnchors({...w,index:1},marks).length,0);
 const p=precinctPigment(648,1850,a,w,v,'B');
 assert.ok(p.alpha>.08);assert.deepEqual(p,precinctPigment(648,1850,a,w,v,'B'));
 assert.deepEqual(p,precinctPigment(2352,1150,a,w,v,'B'));
});
test('exact zero outside support, water and stealth safety',()=>{
 const a=precinctAnchors(w,marks);
 assert.equal(precinctPigment(1500,1500,a,w,v,'B').alpha,0);
 assert.equal(precinctPigment(648,1850,a,w,{bank:()=>20},'B').alpha,0);
 assert.equal(precinctPigment(800,1730,a,w,v,'B').alpha,0);
 assert.equal(precinctPigment(648,1850,a,w,v,'off').alpha,0);
});
test('geometry untouched, deterministic local stone weathering, preserve bronze/lapis accent',()=>{
 const g={positions:[625,2,1875,626,2,1876,627,12,1877],normals:[0,1,0,0,1,0,0,1,0],colors:[.73,.70,.60,1,.7,.6,.3,1,.3,.5,.6,1],indices:[0,1,2]};
 const before=JSON.stringify(g);
 const q=tintScarabGeometry(g,{x:625,y:1875},()=>0,'B');
 assert.equal(JSON.stringify(g),before);assert.deepEqual(q.positions,g.positions);assert.deepEqual(q.normals,g.normals);assert.deepEqual(q.indices,g.indices);
 assert.notEqual(q.colors[0],g.colors[0]);assert.deepEqual(q.colors.slice(4),g.colors.slice(4));
 assert.deepEqual(q,tintScarabGeometry(g,{x:625,y:1875},()=>0,'B'));
 assert.equal(tintScarabGeometry(g,{x:625,y:1875},()=>0,'off'),g);
});
