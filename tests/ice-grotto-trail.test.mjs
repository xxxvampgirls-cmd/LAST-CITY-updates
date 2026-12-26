import test from 'node:test';import assert from 'node:assert/strict';import * as M from '../arena/ice-surface.mjs';
const cave={x:1000,y:1000,r:102,angle:0,posts:[{x:1100,y:1036,r:24},{x:900,y:964,r:24}]};
const w={size:3000,rocks:cave.posts};
test('grotto entrances have a continuous but feathered natural worn trail through arena',()=>{
 const p=M.iceGrottoTrailPlan(w,cave);
 for(let u=-125;u<=125;u+=5){
  const a=p.sample(u,p.center(u));
  assert.ok(a[0]+a[1]>.27,`broken path at ${u}`);
 }
 assert.equal(p.sample(-p.extent,0)[0]+p.sample(-p.extent,0)[1],0);
 assert.equal(p.sample(p.extent,0)[0]+p.sample(p.extent,0)[1],0);
 assert.equal(p.sample(100,36)[0]+p.sample(100,36)[1],0);
 assert.equal(p.sample(-100,-36)[0]+p.sample(-100,-36)[1],0);
 assert.ok(p.sample(30,15)[0]+p.sample(30,15)[1]<p.sample(30,p.center(30))[0]+p.sample(30,p.center(30))[1]);
});
test('all trail weights are bounded, respect rock disks and mirror by local orientation',()=>{
 const a=M.iceGrottoTrailPlan(w,cave),other={...cave,x:2000,y:2000,angle:Math.PI,posts:cave.posts.map(z=>({...z,x:3000-z.x,y:3000-z.y}))},b=M.iceGrottoTrailPlan({...w,rocks:other.posts},other);
 for(let u=-160;u<=160;u+=8)for(let v=-44;v<=44;v+=4){const f=a.sample(u,v),g=b.sample(u,v);assert.ok(f.every(v=>v>=0&&v<=1));assert.ok(f[0]+f[1]<=1.0000001);assert.ok(f.every((v,i)=>Math.abs(v-g[i])<1e-8));}
});
