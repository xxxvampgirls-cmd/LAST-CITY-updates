const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={Math,Number};vm.createContext(context);
const script='../arena/classic-third-camera.js';
try{vm.runInContext(fs.readFileSync(require('node:path').resolve(__dirname,script),'utf8'),context)}catch(e){if(e.code!=='ENOENT')throw e}
const api=context.ClassicThirdCamera;
test('three-dimensional camera behind hero, arm respects terrain and obstacles',()=>{
 a.ok(api,'third-person camera math not installed');
 const q=api.pose({x:500,y:500},0,0,()=>0,()=>true,3000);
 a.ok(q.eye.x<500&&q.target.x>500);a.ok(q.eye.z>=80);
 const blocked=api.pose({x:500,y:500},0,0,()=>0,(x)=>x>430,3000);
 a.ok(blocked.eye.x>430&&blocked.eye.x<500);
});
test('overlay labels and ground input share perspective projection',()=>{
 const height=(x,y)=>12+0.018*x;const q=api.pose({x:500,y:500},0.7,0,height,()=>true,3000);
 const p={x:600,y:560},project=api.project(q,p.x,p.y,height(p.x,p.y),832,384);
 a.ok(project.depth>0);const hit=api.ground(q,project.x,project.y,832,384,height,3000);
 a.ok(Math.hypot(p.x-hit.x,p.y-hit.y)<0.1);
 const behind=api.project(q,q.eye.x-100*q.forward.x,q.eye.y-100*q.forward.y,q.eye.z,832,384);
 a.ok(behind.depth<=0&&behind.x<0);
});
test('camera-relative controls retain magnitude and direction',()=>{
 const v=api.move(0,-1,Math.PI/2);
 a.ok(Math.abs(v.x)<1e-8&&Math.abs(v.y-1)<1e-8);
 const right=api.move(1,0,Math.PI/2);a.ok(Math.abs(right.x+1)<1e-8&&Math.abs(right.y)<1e-8);
 a.ok(Math.abs(Math.hypot(...Object.values(api.move(.3,-.4,1.7)))-.5)<1e-8)
});
test('sky tap is ignored for movement but has a bounded minimap footprint',()=>{
 const q=api.pose({x:900,y:900},0,0,()=>0,()=>true,3000);
 a.equal(api.ground(q,416,0,832,384,()=>0,3000),null);
 const cap=api.ground(q,416,0,832,384,()=>0,3000,true);
 a.ok(cap&&Number.isFinite(cap.x)&&Number.isFinite(cap.y));
 a.ok(cap.x>=0&&cap.x<=3000&&cap.y>=0&&cap.y<=3000);
});
test('open road has a lower shoulder view with distant horizon',()=>{
 const q=api.pose({x:900,y:900},0,0,()=>0,()=>true,3000);
 a.ok(q.forward.z>-.20,'default camera should look less steeply down');
 const chest=api.project(q,900,900,42,832,384);
 const feet=api.project(q,900,900,3,832,384);
 a.ok(chest.y>165&&chest.y<280);a.ok(feet.y<340);
});
test('when the boom is compressed by scenery the avatar is not clipped by HUD',()=>{
 const q=api.pose({x:500,y:500},0,0,()=>0,(x)=>x>465,3000);
 const chest=api.project(q,500,500,42,832,384),feet=api.project(q,500,500,3,832,384);
 a.ok(chest.y>40&&chest.y<275);
 a.ok(feet.y>80&&feet.y<335,'camera lifts temporarily to keep feet in view');
});
