import test from 'node:test';import assert from 'node:assert/strict';
let m;try{m=await import('./village-courtyard-paint.mjs')}catch{}
test('irregular stone outlines deterministic and within authorized footprint',()=>{
 assert.equal(typeof m?.paverOutline,'function');const a=m.paverOutline(123,12),b=m.paverOutline(123,12);assert.deepEqual(a,b);assert.ok(a.length>=5&&a.length<=8);assert.ok(a.every(([x,y])=>Math.hypot(x,y)<=12+1e-8));assert.notDeepEqual(a,m.paverOutline(124,12));
});
test('reusable atlas bounds within only existing rock/moss tiles',()=>{
 assert.equal(typeof m?.stoneSource,'function');const a=m.stoneSource(117,4,1024,512);assert.ok(a.x>=0&&a.y>=256&&a.x+a.w<=256&&a.y+a.h<=512);assert.ok(a.w>50);
});
