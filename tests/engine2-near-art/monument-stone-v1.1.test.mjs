import {test} from 'node:test';import assert from 'node:assert/strict';
import {stoneSurface} from './monument-stone-v1.1.mjs';
import {buildScarabRuins} from './classic-scarab-ruins-normal.mjs';
const g=buildScarabRuins({x:100,y:100},{height:()=>0,entryAngle:0,anchor:{x:270,y:100,r:32},outwardNormals:true}).details;
test('stone UVs only on original 31*9 block faces, neutral accents, geometry exact',()=>{
 const old=JSON.stringify(g);const s=stoneSurface(g,'B');assert.equal(JSON.stringify(g),old);assert.deepEqual(s.positions,g.positions);assert.deepEqual(s.normals,g.normals);assert.deepEqual(s.indices,g.indices);assert.equal(s.uvs.length,g.positions.length/3*2);assert.equal(s.texturedFaces,279);
 for(const i of [0,83,1200,1271]){if(i>=g.positions.length/3)continue;assert.deepEqual(s.uvs.slice(i*2,i*2+2),[.875,.25]);assert.deepEqual(s.colors.slice(i*4,i*4+4),g.colors.slice(i*4,i*4+4));}
 assert.deepEqual(s,stoneSurface(g,'B'));assert.ok(s.uvs.every(x=>x>=0&&x<=1));assert.ok(s.colors.every(x=>x>=0&&x<=1));
});
