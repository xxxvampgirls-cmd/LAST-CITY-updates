import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const html=readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
const start=html.indexOf('function compactBranchPosition('),end=html.indexOf('function positionCompactQuickBranches(',start);
const c=vm.createContext({});vm.runInContext(html.slice(start,end),c);
const box=(left,top,right,bottom)=>({left,top,right,bottom});
const boxes=[[511,50,659,142.4],[395,148.4,503,207.7],[437,220.8,485,264.8],[22,284,104,366],[188.1,320,332.1,366],[528,7,583,39],[100,7,192.4,57],[8,7,88,87],[268,7,399,41],[511,151,659,189],[8,95,122,153],[125,65,178.9,92],[190,65,238.5,92]].map(a=>box(...a));
const anchor=box(437,220.8,485,264.8);
test('real 667x375 archived HUD: alternate rail keeps all controls and focal combat clear',()=>{
 assert.equal(typeof c.compactBranchChoose,'function','narrow measured alternate layout selector missing');
 const q=c.compactBranchChoose(667,375,[{rail:false,width:232,height:154.96875},{rail:true,width:140,height:200}],boxes,anchor);
 assert.equal(q.rail,true);assert.equal(q.hud,0);assert.equal(q.combat,0);
 assert.ok(q.x>=8&&q.y>=8&&q.x+140<=659&&q.y+200<=367);
});
test('ordinary panel stays selected if already clear or rail would obstruct controls',()=>{
 const q=c.compactBranchChoose(832,384,[{rail:false,width:232.96,height:155},{rail:true,width:140,height:200}],[],box(600,230,648,274));
 assert.equal(q.rail,false);assert.equal(q.combat,0);
});

