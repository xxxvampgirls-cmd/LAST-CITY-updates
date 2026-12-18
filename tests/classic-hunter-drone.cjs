const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../arena/classic-hunter-drone.js'),T=.033;
function drone(){return {x:100,y:100,hp:130,max:130,home:{x:100,y:100},kind:'camp',type:'xp',angle:0,owner:0}}
function setup(over={}){const hits=[],effects=[],api={walkable:()=>true,body:()=>true,clear:()=>true,hit:(h,z,l)=>hits.push({h,z,l}),event:(k,z,l)=>effects.push({k,z,l}),...over};return{hits,effects,api}}
function frame(z,heroes,api,start,length){for(let t=start;t<start+length;t+=T)D.step(z,t,T,heroes,api)}
function warn(z,h,api){
 for(let t=0;t<8;t+=T){D.step(z,t,T,[h],api);if(z.attackTelegraph)return z.attackTelegraph;}
 assert.fail('expected warning');
}
test('leash, top pursuit and damage keep original XP camp values; idle patrol performs a lateral elevated scan',()=>{
 assert.equal(D.PROFILE.leash,105);assert.equal(D.PROFILE.damage,14);assert.equal(D.PROFILE.speed,85);
 const z=drone(),{api}=setup(),modes=new Set(),points=[];
 for(let t=0;t<12;t+=T){D.step(z,t,T,[],api);modes.add(z.monsterAction);points.push([z.x,z.y]);}
 assert(modes.has('Scan'));assert(modes.has('Walk'));assert(Math.max(...points.map(([x,y])=>Math.hypot(x-100,y-100)))<52);
 assert(points.some(([x,y])=>Math.abs(x-100)>12&&Math.abs(y-100)>12));
 assert.equal(z.type,'xp');assert.equal(z.max,130);
});
test('warning remains fixed while target moves, aimed lane hits exactly once at discharge marker',()=>{
 const z=drone(),h={x:154,y:100,hp:100},{api,hits,effects}=setup();
 const l=warn(z,h,api),pose={x:z.x,y:z.y},aim=l.angle;
 assert(Math.abs(l.commit-l.started-.70)<1e-8);assert(Math.abs(l.fire-l.commit-.33)<1e-8);assert(Math.abs(l.end-l.commit-.60)<1e-8);assert.equal(hits.length,0);
 frame(z,[h],api,l.started+.02,D.PROFILE.wind-.03);assert.deepEqual({x:z.x,y:z.y},pose);
 frame(z,[h],api,l.commit+.01,l.end-l.commit+.17);
 assert.equal(l.angle,aim);assert.equal(hits.length,1);assert.equal(effects.filter(e=>e.k==='attack').length,1);
 assert.equal(z.attackTelegraph,null);assert.equal(z.monsterAction,'Recover');
});
test('late lateral dodge, intervening obstruction, or exit from leash miss without reacquiring hero',()=>{
 for(const mode of ['lateral','obstruction','leash']){
  let blocked=false;
  const z=drone(),h={x:153,y:100,hp:100},{api,hits,effects}=setup({walkable:(x,y,r)=>!(blocked&&r===0&&x>136&&x<143)});
  const l=warn(z,h,api);assert(D.inside(l,h));
  if(mode==='lateral')h.y+=29;else if(mode==='obstruction')blocked=true;else h.x=206;
  frame(z,[h],api,l.fire-.15,.38);
  assert.equal(hits.length,0,mode);assert.equal(effects.filter(e=>e.k==='attack').length,1,mode);
 }
});
test('death cancels pending warning, once-only respawn state; module itself never teleports',()=>{
 const z=drone(),h={x:160,y:100,hp:100},{api,hits,effects}=setup();
 const l=warn(z,h,api),p={x:z.x,y:z.y};
 z.hp=0;frame(z,[h],api,l.started+.1,1.4);
 assert.deepEqual({x:z.x,y:z.y},p);assert.equal(z.monsterAction,'Death');assert.equal(z.attackTelegraph,null);
 assert.equal(hits.length,0);assert.equal(effects.filter(e=>e.k==='death').length,1);
 z.hp=130;frame(z,[h],api,l.started+1.51,.5);
 assert.equal(z.monsterAction,'Respawn');assert.equal(effects.filter(e=>e.k==='respawn').length,1);
 assert.deepEqual({x:z.x,y:z.y},p);
});
test('blocked return searches for a legal bounded detour and never cuts through water or live collision',()=>{
 const z=drone(),blocks=(x,y)=>x>=129&&x<=138&&y>=78&&y<=122;
 z.x=173;let routes=0,bodyChecks=0;
 const {api}=setup({walkable:(x,y)=>!blocks(x,y),body:()=>{bodyChecks++;return true;},route:()=>{routes++;return [{x:161,y:135},{x:118,y:135},{x:100,y:100}]}});
 D.reset(z,0);z.drone.returning=true;
 for(let i=0;i<270;i++){
  const p={x:z.x,y:z.y};D.step(z,i*T,T,[],api);
  assert(!blocks(z.x,z.y));assert(Math.hypot(z.x-100,z.y-100)<=105);assert(Math.hypot(z.x-p.x,z.y-p.y)<=85*T+.001);
  if(Math.hypot(z.x-100,z.y-100)<5)break;
 }
 assert(routes>0&&routes<12);assert(bodyChecks>15);assert(Math.hypot(z.x-100,z.y-100)<5);
});
