import test from 'node:test';import assert from 'node:assert/strict';import {iceCitadelPlan} from '../arena/ice-citadel-art.mjs';
test('two identical footprint castles with independent team palette, finite batched geometry and daylight windows',()=>{const a=iceCitadelPlan(0),b=iceCitadelPlan(1);assert.deepEqual(a.parts.map(z=>z.positions),b.parts.map(z=>z.positions));assert.ok(a.parts.length<=6);assert.ok(a.parts.some(z=>z.kind==='snow')&&a.parts.some(z=>z.kind==='windows')&&a.parts.some(z=>z.kind==='team'));assert.notDeepEqual(a.parts.find(z=>z.kind==='team').colors,b.parts.find(z=>z.kind==='team').colors);let r=0,high=0,triangles=0;for(const z of a.parts){assert.equal(z.positions.length%3,0);assert.equal(z.colors.length/4,z.positions.length/3);assert.ok(z.positions.every(Number.isFinite));assert.ok(z.indices.every(i=>i>=0&&i<z.positions.length/3));triangles+=z.indices.length/3;for(let i=0;i<z.positions.length;i+=3){r=Math.max(r,Math.hypot(z.positions[i],z.positions[i+2]));high=Math.max(high,z.positions[i+1]);assert.ok(z.positions[i+1]>=0);}}assert.ok(r<=96,'keep inside live base obstacle: '+r);assert.ok(high>110&&high<190);assert.ok(triangles<22000,'bounded geometry: '+triangles);assert.ok(a.crest>high&&a.crest<=195);});
test('snow shrine uses textured UVs on all geometry and a layered Japanese roof with warm glazing',()=>{
 const a=iceCitadelPlan(0);
 assert.match(a.name,/Snow Shrine/);
 assert.ok(a.parts.find(p=>p.kind==='roof').indices.length/3>800);
 assert.ok(a.parts.find(p=>p.kind==='windows').indices.length/3>=28);
 for(const p of a.parts)assert.equal(p.uvs?.length,p.positions.length/3*2);
});
