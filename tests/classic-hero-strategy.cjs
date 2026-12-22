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
 const builds=roles.map(role=>counts(buyAll(hero(role))));assert.deepEqual(builds,[[2,2,2],[3,1,2],[1,3,2],[3,1,2],[3,1,2]]);
 for(const role of roles){const o=j(strategyOrder(hero(role),0));assert.equal(o.length,6);assert.equal(strategyPick(hero(role),o.map(i=>items[i]),items,0),null)}
});
test('actual received pressure changes future item choices, defensive response window recovers',()=>{
 const h=hero('Стрелок');recordStrategyThreat(h,180,8);recordStrategyThreat(h,120,10);assert.equal(strategyUnderPressure(h,10),true);assert.deepEqual(counts(buyAll(h,[],10)),[2,2,2]);
 assert.equal(strategyUnderPressure(h,25),true);assert.equal(strategyUnderPressure(h,180),false);assert.deepEqual(counts(buyAll(h,[],180)),[3,1,2]);
 const tank=hero('Танк');recordStrategyThreat(tank,280,0);assert.deepEqual(counts(buyAll(tank,[],0)),[1,4,1]);
});
test('respects already owned items and works for every valid inventory mix',()=>{
 for(const role of roles)for(let a=0;a<=5;a++)for(let b=0;b+a<=5;b++)for(let c=0;c+a+b<=5;c++){
 const h=hero(role),owned=[...Array(a).fill(0),...Array(b).fill(1),...Array(c).fill(2)];if((a+b+c)%2)recordStrategyThreat(h,300,1);
 const filled=buyAll(h,owned,1);assert.equal(filled.length,6);assert.deepEqual(filled.slice(0,owned.length),owned);assert.equal(strategyPick(h,filled.map(i=>items[i]),items,1),null);
 }
});
