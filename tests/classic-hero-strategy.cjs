const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.env.STRATEGY_INDEX||require('node:path').resolve(__dirname,'../arena/index.html'),'utf8');
const markerStart='// BEGIN HERO STRATEGY PLAN', markerEnd='// END HERO STRATEGY PLAN';
const from=html.indexOf(markerStart),to=html.indexOf(markerEnd);assert.ok(from>=0&&to>from,'Missing integrated strategy planner');
const ctx=vm.createContext({});vm.runInContext(html.slice(from,to),ctx);
const {strategyOrder,strategyPick,recordStrategyThreat,strategyUnderPressure}=ctx;
const j=x=>JSON.parse(JSON.stringify(x));
const items=[{price:120,atk:15,hp:0},{price:150,atk:0,hp:100},{price:200,atk:22,hp:45}];
const roles=['Боец','Убийца','Танк','Стрелок','Маг'];
const hero=role=>({spec:{role},max:400,hp:400});
const counts=a=>items.map((_,i)=>a.filter(x=>x===i).length);
function buyAll(h,owned=[],now=0){const p=[...owned];while(p.length<6){const n=strategyPick(h,p.map(i=>items[i]),items,now);assert.ok([0,1,2].includes(n));p.push(n);}return p}
test('role builds are differentiated and use exactly 6 paid slots',()=>{
 const builds=roles.map(role=>counts(buyAll(hero(role))));assert.deepEqual(builds,[[2,2,2],[3,1,2],[2,2,2],[3,1,2],[2,1,3]]);
 for(const role of roles){const o=j(strategyOrder(hero(role),0));assert.equal(o.length,6);assert.equal(strategyPick(hero(role),o.map(i=>items[i]),items,0),null)}
});
test('actual received pressure changes future item choices, defensive response window recovers',()=>{
 const h=hero('Стрелок');recordStrategyThreat(h,180,8);recordStrategyThreat(h,120,10);assert.equal(strategyUnderPressure(h,10),true);assert.deepEqual(counts(buyAll(h,[],10)),[2,2,2]);
 assert.equal(strategyUnderPressure(h,25),true);assert.equal(strategyUnderPressure(h,180),false);assert.deepEqual(counts(buyAll(h,[],180)),[3,1,2]);
 const tank=hero('Танк');recordStrategyThreat(tank,280,0);assert.deepEqual(counts(buyAll(tank,[],0)),[1,3,2]);
});
test('respects already owned items and works for every valid inventory mix',()=>{
 for(const role of roles)for(let a=0;a<=5;a++)for(let b=0;b+a<=5;b++)for(let c=0;c+a+b<=5;c++){
 const h=hero(role),owned=[...Array(a).fill(0),...Array(b).fill(1),...Array(c).fill(2)];if((a+b+c)%2)recordStrategyThreat(h,300,1);
 const filled=buyAll(h,owned,1);assert.equal(filled.length,6);assert.deepEqual(filled.slice(0,owned.length),owned);assert.equal(strategyPick(h,filled.map(i=>items[i]),items,1),null);
 }
});

test('each role has an individual purchase sequence, defense is bounded to three armor slots',()=>{
 const orders=roles.map(role=>j(strategyOrder(hero(role),0)));assert.equal(new Set(orders.map(JSON.stringify)).size,roles.length);
 for(const role of roles){const h=hero(role);recordStrategyThreat(h,300,0);let b=counts(buyAll(h,[],0));assert.ok(b[1]<=3);assert.ok(b[0]+b[2]>=3);}
});
test('counter items react to witnessed hits, not enemy inventories',()=>{
 const ward={counter:'ward',price:200,atk:0,hp:60},pierce={counter:'pierce',price:165,atk:18,hp:0}, catalogue=[...items,ward,pierce];
 const h=hero('Танк');assert.equal(ctx.strategyPick(h,[],catalogue,0),1);
 ctx.recordStrategyCounter(h,'ward',4);assert.equal(ctx.strategyPick(h,[],catalogue,4),3);assert.notEqual(ctx.strategyPick(h,[ward],catalogue,4),3);
 assert.equal(ctx.strategyPick(h,[],catalogue,55),1);
 const q=hero('Убийца');ctx.recordStrategyCounter(q,'pierce',4);assert.equal(ctx.strategyPick(q,[],catalogue,4),0);ctx.recordStrategyCounter(q,'pierce',6);assert.equal(ctx.strategyPick(q,[],catalogue,6),4);
 assert.notEqual(ctx.strategyPick(q,[pierce],catalogue,6),4);
 assert.equal(ctx.strategyPick(q,[...Array(6).fill(items[0])],catalogue,6),null);
});
test('counter effects are narrow, exact and non-stacking',()=>{
 const scale=ctx.strategyCounterDamage;
 assert.equal(scale(100,false,false,true,true),100);
 assert.equal(scale(100,true,false,false,false),38);
 assert.equal(scale(100,true,false,true,false),50);
 assert.equal(scale(100,false,true,false,true),80);
 assert.equal(scale(100,true,true,true,true),40);
 assert.ok(Math.abs(scale(100,true,true,false,true)-30.4)<1e-9);
 assert.ok(ctx.strategyPurchaseAllowed([], {counter:'ward'}));
 const w={counter:'ward'};assert.equal(ctx.strategyPurchaseAllowed([w],w),false);
 assert.equal(ctx.strategyPurchaseAllowed(Array(6).fill(items[0]),w),false);
 assert.equal(ctx.strategyPurchaseAllowed([items[0]],items[0]),true);
});
test('bots preserve early pacing, require repeated observed threats and spend at most one late slot',()=>{
 const w={counter:'ward',price:200,atk:0,hp:60},p={counter:'pierce',price:165,atk:18,hp:0},cat=[...items,w,p];
 const h=hero('Танк');ctx.recordStrategyCounter(h,'ward',1,100);
 const initial=[1,2,0,1];
 for(let i=0;i<4;i++)assert.equal(ctx.strategyBotPick(h,initial.slice(0,i).map(x=>cat[x]),cat,1,500),initial[i]);
 const owned=initial.map(x=>cat[x]);
 assert.equal(ctx.strategyBotPick(h,owned,cat,1,500),2);
 ctx.recordStrategyCounter(h,'ward',10,100);
 assert.equal(ctx.strategyBotPick(h,owned,cat,10,500),3);
 assert.equal(ctx.strategyBotPick(h,owned,cat,10,150),2);
 assert.equal(ctx.strategyBotPick(h,[...owned,w],cat,10,500),0);
 assert.equal(ctx.strategyBotPick(h,owned,cat,80,500),2);
 for(const role of roles){const q=hero(role);let owned=[];while(owned.length<6)owned.push(cat[ctx.strategyBotPick(q,owned,cat,50,500)]);assert.deepEqual(counts(owned.map(x=>cat.indexOf(x))),[2,2,2]);}
});

test('optional player build profiles show different paid attack and health tradeoffs for every role',()=>{
 for(const role of roles){const h=hero(role);const a=ctx.strategyBuildSummary(h,'attack',items),b=ctx.strategyBuildSummary(h,'balanced',items),d=ctx.strategyBuildSummary(h,'defense',items);
 assert.ok(a.atk>b.atk&&b.atk>d.atk,role);assert.ok(a.hp<b.hp&&b.hp<d.hp,role);
 for(const mode of ['attack','balanced','defense']){const order=ctx.strategyBuildOrder(h,mode,0);assert.equal(order.length,6);let owned=[];while(owned.length<6){const n=ctx.strategyPick(h,owned,items,0,mode);assert.ok([0,1,2].includes(n));owned.push(items[n])}const summary=ctx.strategyBuildSummary(h,mode,items);assert.deepEqual(j(summary),{cost:owned.reduce((s,i)=>s+i.price,0),atk:owned.reduce((s,i)=>s+i.atk,0),hp:owned.reduce((s,i)=>s+i.hp,0)});assert.equal(ctx.strategyPick(h,owned,items,0,mode),null);}
 assert.deepEqual(j(ctx.strategyBuildOrder(h,'auto',0)),j(strategyOrder(h,0)));
 }
});
test('explicit player profiles retain observed-threat counter priority, old items and six slots',()=>{
 const ward={counter:'ward',price:200,atk:0,hp:60},pierce={counter:'pierce',price:165,atk:18,hp:0},cat=[...items,ward,pierce];for(const role of roles)for(const mode of ['attack','balanced','defense']){const h=hero(role);ctx.recordStrategyCounter(h,'ward',1,100);assert.equal(ctx.strategyPick(h,[],cat,1,mode),3);assert.notEqual(ctx.strategyPick(h,[ward],cat,1,mode),3);const owned=[items[1],items[1],items[1],items[1],ward];assert.ok([0,1,2].includes(ctx.strategyPick(h,owned,cat,1,mode)));assert.equal(ctx.strategyPick(h,[...owned,items[0]],cat,1,mode),null);}
});
