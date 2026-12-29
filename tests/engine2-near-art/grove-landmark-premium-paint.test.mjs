import {test} from 'node:test';import assert from 'node:assert/strict';
import {planLandmarkPaint,talusFragments} from './grove-landmark-premium-paint.mjs';
test('rejects entire pair on unsafe mirror and retains only bounded supported texture patches',()=>{
 const w={size:3000},v={},p=(x,kind='talus')=>({x,y:2100,r:30,rx:28,ry:15,angle:.2,kind,seed:17});
 const plan={groundPatches:[p(990,'bedrock'),p(1000),p(1200,'moss'),p(1250,'petals'),p(1300,'bad')]};
 const q=planLandmarkPaint(w,v,plan,(_w,_v,p)=>p.x!==2000);
 assert.deepEqual(q.map(x=>x.kind),['bedrock','moss','petals']);
 assert.ok(q.every(x=>x.rx<=x.r&&x.ry<=x.r));
});
test('talus fragments deterministic, asymmetrical, remain in normalized stamp radius',()=>{
 const a=talusFragments(17),b=talusFragments(17);assert.deepEqual(a,b);assert.ok(a.length>=5);
 for(const f of a)for(const p of f.points)assert.ok(Math.hypot(...p)<=.98);
 assert.ok(new Set(a.map(x=>Math.round(x.area*1000))).size>=4);
});
