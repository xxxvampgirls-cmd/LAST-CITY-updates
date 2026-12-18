const assert=require('node:assert/strict'),test=require('node:test');
const {step,reset,PROFILE}=require('../arena/classic-cyberwolf.js');
const wolf=(x=200,y=200)=>({x,y,home:{x,y},hp:130,max:130,angle:0,cd:0});
const hero=(x,y)=>({x,y,hp:400,r:16});
function run(z,team,end,opts={}){
 const events=[],dt=1/60;
 for(let n=0;n<end*60;n++){const t=n*dt;opts.before?.(t);step(z,t,dt,team,{walkable:opts.walkable||(()=>true),clear:opts.clear||(()=>true),body:opts.body||((x,y)=>team.every(h=>h.hp<=0||Math.hypot(x-h.x,y-h.y)>h.r+PROFILE.radius-.1)),hit:(enemy)=>events.push(['hit',t,enemy]),event:(name)=>events.push([name,t])});
 if(opts.verify)opts.verify(z,t);}
 return events;
}
test('new wolf patrols, telegraphs one attack, and honors a dodge to the side',()=>{
 const z=wolf(),h=hero(264,200);let displaced=false;
 const events=run(z,[h],1.7,{before:t=>{if(z.wolf?.mode==='Warning'&&!displaced){h.y=249;displaced=true;}}});
 assert.ok(events.some(e=>e[0]==='warning')); assert.ok(events.some(e=>e[0]==='attack'));
 assert.equal(events.filter(e=>e[0]==='hit').length,0);
});
test('committed pounce can hit once and time must follow the readable warning',()=>{
 const z=wolf(),h=hero(258,200);
 const ev=run(z,[h],1.64);
 const warn=ev.find(x=>x[0]==='warning'),hit=ev.filter(x=>x[0]==='hit');
 assert.ok(warn);assert.equal(hit.length,1);assert.ok(hit[0][1]-warn[1]>.45);
 assert.ok(Math.hypot(z.x-h.x,z.y-h.y)>h.r+PROFILE.radius-.1);
});
test('swept collision stops at a barrier, never leaves territory, and accelerates gently',()=>{
 const z=wolf(),h=hero(288,200);
 let last=z.x,lastY=z.y,max=0;
 run(z,[h],3.5,{walkable:(x,y)=>x<223||y<170||y>230,
  verify:(a)=>{assert.ok(Math.hypot(a.x-200,a.y-200)<=PROFILE.leash+.001);assert.ok(a.x<223||a.y<170||a.y>230);
   max=Math.max(max,Math.hypot(a.x-last,a.y-lastY));last=a.x;lastY=a.y;}});
 assert.ok(max<=PROFILE.lungeSpeed/60+.01);
});
test('death cancels a lunge, respawn starts a distinct clip; home return heals as before',()=>{
 const z=wolf(),h=hero(255,200);
 run(z,[h],.9);z.hp=0; const out=run(z,[h],1);
 assert.equal(out.filter(e=>e[0]==='death').length,1);assert.equal(out.filter(e=>e[0]==='hit').length,0);
 z.hp=z.max;reset(z,5,true);assert.equal(z.monsterAction,'Respawn');
 z.x=246;z.hp=43;z.wolf.mode='Walk';z.wolf.sawEnemy=true;h.hp=0;
 for(let n=0;n<180;n++)step(z,6+n/60,1/60,[],{walkable:()=>true,clear:()=>true,body:()=>true});
 assert.ok(Math.hypot(z.x-200,z.y-200)<45);assert.ok(z.hp>43);
});
test('the warning lane is authoritative, including late dodges before a scheduled hit',()=>{
 const {laneHit}=require('../arena/classic-cyberwolf.js');
 const lane={x:200,y:200,angle:0,reach:79,halfWidth:19},h=hero(262,200);
 assert.ok(laneHit(lane,h));h.y+=21;assert.equal(laneHit(lane,h),false);
 const z=wolf(),a=hero(264,200);let dodged=false;
 const ev=run(z,[a],1.7,{before:()=>{if(z.attackTelegraph&&!dodged){a.y+=21;dodged=true;}}});
 assert.ok(ev.some(x=>x[0]==='warning'));assert.equal(ev.some(x=>x[0]==='hit'),false);
});
