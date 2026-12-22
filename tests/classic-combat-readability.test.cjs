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
test('projectile allegiance colors follow viewer side, not a hero palette',()=>{
 const {projectileColor}=require('../arena/classic-combat-readability.js');
 assert.notEqual(projectileColor(0,0),projectileColor(1,0));
 assert.equal(projectileColor(0,0),projectileColor(1,1));
 assert.equal(projectileColor(2,0),projectileColor(2,1));
 assert.equal(projectileColor(undefined,0),null);
});
test('concealment is owner-side only, attack reveal exits translucency',()=>{
 const {concealment}=require('../arena/classic-combat-readability.js');
 assert.deepEqual(concealment({sameTeam:true,inCover:true,hidden:true,alive:true}),{alpha:.45,label:'СКРЫТНОСТЬ · В КУСТАХ'});
 assert.deepEqual(concealment({sameTeam:true,inCover:true,hidden:false,alive:true}),{alpha:1,label:'РАСКРЫТ · В КУСТАХ'});
 assert.deepEqual(concealment({sameTeam:true,inCover:false,hidden:false,alive:true}),{alpha:1,label:null});
 assert.deepEqual(concealment({sameTeam:false,inCover:true,hidden:true,alive:true}),{alpha:1,label:null});
 assert.deepEqual(concealment({sameTeam:true,inCover:true,hidden:true,alive:false}),{alpha:1,label:null});
});
