const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const js=fs.readFileSync(path.resolve(__dirname,'../arena/classic-river.js'),'utf8');
const ctx=vm.createContext({Math});vm.runInContext(js,ctx);const S=3000,base={x:165,y:2835},opp={x:2835,y:165},junction={x:300,y:2700},end={x:2700,y:300};
const routes=[
 [base,junction,{x:300,y:1440},{x:420,y:540},{x:720,y:300},end,opp],
 [base,junction,{x:960,y:2040},{x:1500,y:1500},{x:2040,y:960},end,opp],
 [base,junction,{x:1560,y:2700},{x:2460,y:2580},{x:2700,y:2280},end,opp]
];
function world(enabled=true){return ctx.riverLayout({size:S,paths:routes,bridgeExperiment:enabled})}
function policy(r){assert.ok(r.bridgeState,'Experimental Sakura river should have authoritative bridge state');return r.bridgeState;}
function position(b,l=0,r=0){return {x:b.x+b.c*l+b.s*r,y:b.y+b.s*l-b.c*r}}
test('disabled mode leaves all original crossings open and creates no experiment',()=>{
 const r=world(false);assert.equal(r.bridgeState??null,null);assert.equal(r.bridges.length,3);
 for(const b of r.bridges){assert.equal(r.blocked(b.x,b.y),false);const p=position(b,0,43);assert.equal(r.blocked(p.x,p.y),true)}
});
test('damage disabled before minute 3, unique durability and no last bridge collapse',()=>{
 const r=world(),p=policy(r),[a,b,c]=p.bridges;
 assert.equal(new Set(p.bridges.map(x=>x.max)).size,3);
 assert.equal(p.damage(a,99999,179.99),false);assert.equal(a.hp,a.max);
 assert.equal(p.damage(a,99999,180),true);assert.equal(a.phase,'closing');
 assert.equal(p.damage(b,99999,180),true);assert.equal(b.phase,'closing');
 assert.equal(p.damage(c,99999,180),false);assert.equal(c.phase,'open');assert.ok(c.hp>0);
});
test('warned collapse keeps occupied deck safe but prevents new entry',()=>{
 const r=world(),p=policy(r),a=p.bridges[0],start=position(a,0),outside=position(a,108);
 p.damage(a,99999,180);p.step(183,[start],[]);
 assert.equal(a.phase,'closing');assert.equal(r.blocked(start.x,start.y),false);
 assert.equal(p.canStep(outside,start),false);
 assert.equal(p.canStep(start,outside),true);
 p.step(183.1,[],[]);assert.equal(a.phase,'closed');assert.equal(r.blocked(start.x,start.y),true);
});
test('an obstructed evacuation cannot reserve a bridge forever',()=>{
 const r=world(),p=policy(r),a=p.bridges[0];p.damage(a,99999,180);
 p.step(190,[position(a)],[]);
 assert.equal(a.phase,'open');assert.ok(a.hp>0);
});
test('repair requires an alive builder near an accessible bank and accumulates only during work',()=>{
 const r=world(),p=policy(r),a=p.bridges[0];p.damage(a,99999,180);p.step(182.1,[],[]);
 const center=position(a),bank=position(a,-100);
 p.step(200,[],[]);assert.equal(a.repair,0);
 const worker={...bank,bridge:a.id,alive:false};p.step(201,[],[worker],1);assert.equal(a.repair,0);
 worker.alive=true;Object.assign(worker,center);p.step(202,[],[worker],1);assert.equal(a.repair,0);
 Object.assign(worker,bank);p.step(203,[],[worker],1);assert.ok(a.repair>0);
 const prior=a.repair;p.step(210,[],[],7);assert.equal(a.repair,prior);
 for(let t=211;t<=240;t++)p.step(t,[],[worker],1);
 assert.equal(a.phase,'immune');assert.equal(a.hp,a.max);assert.equal(r.blocked(a.x,a.y),false);
 assert.equal(p.damage(a,30,240),false);
 p.step(260,[],[]);assert.equal(a.phase,'open');assert.equal(p.damage(a,30,260),true);
});
test('two closures leave one crossing and only closed spans block original river',()=>{
 const r=world(),p=policy(r),[a,b,c]=p.bridges;
 p.damage(a,99999,180);p.damage(b,99999,180);p.step(183,[],[]);
 assert.deepEqual([a.phase,b.phase,c.phase],['closed','closed','open']);
 assert.deepEqual([a,b,c].map(x=>r.blocked(x.x,x.y)),[true,true,false]);
});
test('extreme contested blockage has a hard limit even if no builder survives',()=>{
 const r=world(),p=policy(r),b=p.bridges[0];p.damage(b,99999,180);p.step(183,[],[]);
 p.step(282.9,[],[]);assert.equal(b.phase,'closed');
 p.step(283.1,[],[]);assert.equal(b.phase,'immune');assert.equal(b.hp,b.max);assert.equal(r.blocked(b.x,b.y),false);
});
