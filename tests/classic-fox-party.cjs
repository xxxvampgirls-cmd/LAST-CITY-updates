const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../arena/classic-fox-party.js');
const dt=1/30, step=(party,heroes,seconds=1,outcome)=>{for(let i=0;i<Math.ceil(seconds/dt);i++)party.update(dt,heroes,{outcome})};
const roster=()=>Array.from({length:10},(_,id)=>({id,x:1400+id*18,y:1200+id*16,angle:0,team:+(id>=5),role:['Танк','Убийца','Маг','Стрелок','Поддержка'][id%5],alive:true}));
test('ten stable fox identities have different companion profiles and do not intersect their stationary owners',()=>{
 const p=create({walkable:()=>true}),r=roster();step(p,r,3);const fs=p.foxes.slice();
 assert.equal(fs.length,10);assert.equal(new Set(fs.map(f=>f.id)).size,10);
 assert.equal(new Set(fs.map(f=>f.profile)).size,10);
 const old=fs[0];r.reverse();step(p,r,1);
 assert.equal(p.foxes.find(f=>f.ownerId===0),old);
 for(const f of fs){const h=r.find(x=>x.id===f.ownerId);assert(Math.hypot(f.x-h.x,f.y-h.y)>20);}
 p.reset();step(p,[r[0]],.04);assert.equal(p.foxes.length,1);
});
test('fox follows around a shore via a bridge, with no teleport or invalid step',()=>{
 let calls=0;
 const walkable=(x,y)=>x>=0&&y>=0&&x<=800&&y<=600&&(x<365||x>435||y>=275&&y<=325);
 const p=create({walkable,route:(from,to)=>{calls++;return [{x:from.x<365?335:465,y:300},{x:to.x<365?335:465,y:300},to];}});
 const [h]=roster();Object.assign(h,{x:200,y:150});
 step(p,[h],1);const f=p.foxes[0];
 Object.assign(h,{x:615,y:150});
 for(let i=0;i<330;i++){const prev={x:f.x,y:f.y};step(p,[h],dt);assert(walkable(f.x,f.y));assert(Math.hypot(f.x-prev.x,f.y-prev.y)<=335*dt);}
 assert(f.x>435);assert(Math.hypot(f.x-h.x,f.y-h.y)<105);assert(calls>0&&calls<16);
});
test('fox transitions to combat, returns after defeat, rejoins on respawn and celebrates winner',()=>{
 const walkable=()=>true,p=create({walkable,home:()=>({x:100,y:100})}),h={...roster()[0],x:500,y:100};
 step(p,[h],.1);const f=p.foxes[0];h.attacking=true;h.target={x:700,y:100};step(p,[h],.33);
 assert.equal(f.state,'combat');
 h.alive=false;h.attacking=false;const at=f.x;step(p,[h],dt);assert.equal(f.state,'return');assert(Math.abs(f.x-at)<14);
 step(p,[h],3);assert(f.x<165);assert(f.visible);
 h.alive=true;h.x=128;step(p,[h],.4);assert.notEqual(f.state,'return');
 step(p,[h],.3,{winnerTeam:h.team});assert.equal(f.state,'victory');
});
test('route work is budgeted across ten foxes and never repaths repeatedly for a stable unreachable target',()=>{
 const r=roster(),initial=r.map(h=>({...h,x:200,y:h.y-800}));let routes=0;
 const p=create({walkable:(x,y)=>x<400||x>700,route:()=>{routes++;return []}});
 step(p,initial,.1);for(const h of initial)h.x=1000;
 for(let i=0;i<120;i++){const n=routes;step(p,initial,dt);assert(routes-n<=2);}
 assert(routes>=10&&routes<=80);assert(p.foxes.every(f=>f.x<400));
});
test('cached steering bounds terrain probes when ten foxes wait behind an impassable bank',()=>{
 let calls=0;
 const p=create({walkable:(x,y)=>{calls++;return x<400||x>700;},route:()=>[]});
 const r=roster().map(h=>({...h,x:350}));step(p,r,.8);
 for(const h of r)h.x=900;
 step(p,r,1);
 calls=0;step(p,r,2);
 assert(calls<4000,`too many terrain probes: ${calls}`);
});

test('a visible nearby threat prompts an unengaged fox to take cover behind its owner',()=>{
  const h={id:1,x:150,y:150,angle:0,team:0,role:'Боец'}, enemy={id:5,x:60,y:150,angle:0,team:1};
  const party=create();
  const [fox]=party.update(0,[h]);
  assert.ok(fox.x<h.x);
  h.danger=enemy;
  for(let i=0;i<150;i++)party.update(1/30,[h,enemy]);
  assert.ok(fox.x>h.x+25,`fox remained on threat side: ${fox.x}`);
  assert.equal(fox.state,'caution');
  delete h.danger;
  party.update(1/30,[h,enemy]);
  assert.equal(fox.state,'follow');
});

test('a companion takes an open lateral detour around a stationary hero',()=>{
  const h={id:1,x:170,y:150,angle:0,team:0,role:'Боец'};
  const party=create({walkable:(x,y)=>x>0&&x<500&&y>0&&y<350});
  const [fox]=party.update(0,[h]);
  const origin={x:fox.x,y:fox.y};
  h.x=290;
  const blocker={id:2,x:origin.x+29,y:origin.y,angle:0,team:0};
  let widest=0, clashes=0;
  for(let i=0;i<290;i++){
    party.update(1/30,[h,blocker]);
    widest=Math.max(widest,Math.abs(fox.y-origin.y));
    if(Math.hypot(fox.x-blocker.x,fox.y-blocker.y)<21-.01)clashes++;
  }
  assert.equal(clashes,0);
  assert.ok(widest>21);
  assert.ok(fox.x>h.x-65,`fox remained behind blocker: ${fox.x}`);
});
test('Oreshek inspects a safe nearby ledge, pauses and returns immediately on combat',()=>{
 const h={id:1,x:300,y:300,angle:0,team:0,role:'Боец',alive:true,species:'oreshek',scoutAllowed:true};
 let chosen=0;const p=create({walkable:()=>true,scout:(f,h)=>{chosen++;return {x:h.x-45,y:h.y+25,raised:true}}});let observed=false,jumped=false;
 for(let i=0;i<500;i++){p.update(dt,[h]);const f=p.foxes[0];assert.ok(Math.hypot(f.x-h.x,f.y-h.y)<115);if(f.scoutPose==='jump')jumped=true;if(f.scoutPose==='look'){observed=true;break;}}
 assert.ok(chosen>0&&jumped&&observed,'lookout did not complete');const f=p.foxes[0];h.attacking=true;h.danger={x:350,y:300};p.update(dt,[h]);assert.equal(f.scout,null);assert.equal(f.scoutPose,null);assert.equal(f.state,'combat');step(p,[h],1);assert.ok(Math.hypot(f.x-h.x,f.y-h.y)<115);
});
test('scouting never accepts a blocked surface, excessive leash, or hidden owner',()=>{
 const h={id:1,x:300,y:300,angle:0,team:0,role:'Боец',alive:true,species:'oreshek',scoutAllowed:true};
 const p=create({walkable:(x,y)=>x<400,scout:()=>({x:450,y:300,raised:true})});step(p,[h],10);const f=p.foxes[0];assert.equal(f.scout,null);assert.ok(f.x<400);h.scoutAllowed=false;step(p,[h],5);assert.equal(f.scoutPose,null);
});
