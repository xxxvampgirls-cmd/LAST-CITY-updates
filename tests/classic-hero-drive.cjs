const test=require('node:test');
const {strict:assert}=require('node:assert');
const {step,reset}=require('../arena/classic-hero-drive.js');
const tick=1/60,H=()=>({});
test('analog acceleration ramps to old cap and braking settles promptly',()=>{
 const h=H();
 let s=step(h,1,0,tick);assert.ok(s.x>0&&s.x<45);
 for(let i=0;i<16;i++)s=step(h,1,0,tick);
 assert.equal(s.x,190);
 let distance=0;
 for(let i=0;i<16;i++){s=step(h,0,0,tick);distance+=s.x*tick}
 assert.equal(s.x,0);assert.ok(distance>1&&distance<11);
});
test('diagonal, light touch, reversal and movement cancellation',()=>{
 const h=H();
 for(let i=0;i<36;i++)step(h,.36,.48,tick);
 assert.ok(Math.abs(Math.hypot(h.driveX,h.driveY)-190*.5/.9)<.001);
 for(let i=0;i<36;i++)step(h,1,1,tick);
 assert.ok(Math.hypot(h.driveX,h.driveY)<=190.001);
 const k=H();
 for(let i=0;i<18;i++)step(k,1,0,tick);
 assert.ok(step(k,-1,0,tick).x>0);
 for(let i=0;i<20;i++)step(k,-1,0,tick);
 assert.equal(k.driveX,-190);reset(k);assert.equal(k.driveX,0);
});
