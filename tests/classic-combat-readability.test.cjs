const test=require('node:test'),assert=require('node:assert/strict');
const {warning,sectorPoints,roleStyle,lockRadius}=require('../arena/classic-combat-readability.js');
test('cone warning uses the exact attack dot threshold and range',()=>{
 const c={x:10,y:30,reach:135,angle:.7,cone:true};
 const a=sectorPoints(c,40);assert.equal(a.length,42);assert.deepEqual(a[0],{x:10,y:30});
 for(const p of a.slice(1)){
  const dx=p.x-c.x,dy=p.y-c.y;assert.ok(Math.abs(Math.hypot(dx,dy)-135)<1e-8);
  assert.ok((dx*Math.cos(.7)+dy*Math.sin(.7))/135>=.2-1e-8);
 }
 const full=sectorPoints({...c,cone:false},40);assert.equal(full.length,41);
});
test('warning distinguishes side, actual windup and post-contact fade',()=>{
 const c={x:1,y:2,reach:120,angle:0,cone:false,team:1,born:10,impact:10.18,end:10.75,duel:false};
 const e=warning(c,{now:10.1,side:0,duel:false,visible:true});assert.equal(e.role,'enemy');assert.equal(e.windup,true);assert.ok(e.progress>0&&e.progress<1);
 const a=warning(c,{now:10.2,side:1,duel:false,visible:true});assert.equal(a.role,'ally');assert.equal(a.windup,false);assert.ok(a.alpha<e.alpha);
 assert.equal(warning(c,{now:10.8,side:0,duel:false,visible:true}),null);
 assert.equal(warning(c,{now:10.1,side:0,duel:true,visible:true}),null);
 assert.equal(warning(c,{now:10.1,side:0,duel:false,visible:false}),null);
 assert.notEqual(roleStyle('enemy').stroke,roleStyle('ally').stroke);
});
test('locked target ring respects actual body class',()=>{
 for(const kind of ['hero','minion','camp','tower','base','lord','guardian','bridge'])assert.ok(lockRadius({kind})>0);
 assert.ok(lockRadius({kind:'base'})>lockRadius({kind:'tower'}));assert.ok(lockRadius({kind:'tower'})>lockRadius({kind:'hero'}));assert.ok(lockRadius({kind:'hero'})>lockRadius({kind:'minion'}));
});
