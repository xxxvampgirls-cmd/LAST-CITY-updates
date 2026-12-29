import test from 'node:test';import assert from 'node:assert/strict';
import {safeEllipse,weatheredOutline,atlasCrop,mirrorPatch,paintPremiumVillageCourtyard} from './village-courtyard-premium-paint.mjs';
test('bounded ellipse, deterministic worn outline, safe canonical mirror',()=>{
 const p={x:1100,y:760,r:34,rx:45,ry:29,kind:'court',angle:.4,seed:17};
 const v=safeEllipse(p);assert.equal(v.rx,34);assert.equal(v.ry,29);
 const a=weatheredOutline(17);assert.deepEqual(a,weatheredOutline(17));assert.notDeepEqual(a,weatheredOutline(18));assert.ok(a.every(([x,y])=>Math.hypot(x,y)<1));
 assert.deepEqual(mirrorPatch(mirrorPatch(p,3000),3000),{...p,angle:p.angle+2*Math.PI});
 assert.equal(safeEllipse({...p,r:0}),null);
});
test('all crop samples stay within authorized source atlas tile',()=>{
 for(let tile=0;tile<7;tile++)for(let seed=1;seed<=30;seed++){
  const p=atlasCrop(seed,tile,1024,512),x=tile%4*256,y=Math.floor(tile/4)*256;
  assert.ok(p.x>=x+4&&p.y>=y+4&&p.x+p.w<=x+252&&p.y+p.h<=y+252);
 }
});
test('missing input is a no-op; unsafe mirror causes both copies to be skipped',()=>{
 assert.deepEqual(paintPremiumVillageCourtyard(null,{},null,{},null,null,null),{patches:0,stones:0,ms:0});
 const ctx={save(){},restore(){},setTransform(){}},canvas={width:1024,height:1024,getContext:()=>ctx};
 const plan={groundPatches:[{x:110,y:140,r:20,rx:20,ry:20,seed:1}]};
 const src={width:1024,height:512};
 // All stages rejected before any scratch canvas allocation.
 const res=paintPremiumVillageCourtyard(canvas,{size:3000},{},plan,src,src,(_w,_v,p)=>p.x<1500);
 assert.equal(res.patches,0);assert.equal(res.stones,0);
});
