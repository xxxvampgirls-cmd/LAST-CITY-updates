import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
const html=fs.readFileSync(path.resolve(process.env.QA_PATH_HTML||'arena/index.html'),'utf8');
const extract=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
const block=extract(html,'function pathlen(p)','function obj(p,kind');
const orig=String.raw`function pathlen(p){return p.len??(p.len=p.slice(1).reduce((n,z,i)=>n+D(z,p[i]),0))}
function along(p,f){let s=clamp(f,0,1)*pathlen(p);for(let i=1;i<p.length;i++){let l=D(p[i-1],p[i]);if(s<=l){let a=p[i-1],b=p[i];return{x:a.x+(b.x-a.x)*s/l,y:a.y+(b.y-a.y)*s/l}}s-=l}return {...p.at(-1)}}
function closestF(p,path){let best=0,d=Infinity,travel=0;for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!L)continue;let t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(L*L),0,1),dd=(p.x-a.x-dx*t)**2+(p.y-a.y-dy*t)**2;if(dd<d){d=dd;best=travel+L*t}travel+=L}return travel?best/travel:0}`;
function make(src){const scope=vm.createContext({count:0});vm.runInContext('const originalHypot=Math.hypot; Math.hypot=(...args)=>{count++;return originalHypot(...args)}; const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));'+src,scope);
return {scope,prepare(p){scope.lanes=p;vm.runInContext('if(typeof prepareLaneGeometry==="function")prepareLaneGeometry(0,lanes);',scope)},eval(expr){return vm.runInContext(expr,scope)}}}
const lanes=()=>[[{x:165,y:2835},{x:300,y:2800},{x:450,y:1800},{x:1200,y:800},{x:2800,y:300},{x:2835,y:165}],[{x:165,y:2835},{x:300,y:2700},{x:960,y:2040},{x:1500,y:1500},{x:2040,y:960},{x:2700,y:300},{x:2835,y:165}],[{x:165,y:2835},{x:300,y:2800},{x:300,y:2800},{x:1200,y:2400},{x:2835,y:165}]];
test('stock lane projections and interpolation preserve exact results and remove repetitive length hypot',()=>{let a=make(orig),b=make(block);a.prepare(lanes());b.prepare(lanes());for (const ctx of [a,b])ctx.eval('lanes.forEach(p=>pathlen(p));count=0;');
const expr='JSON.stringify(lanes.map(l=>Array.from({length:250},(_,i)=>[along(l,(i-4)/240),closestF({x:(i*191)%3100,y:(i*937)%3100},l)])))';
assert.equal(b.eval(expr),a.eval(expr));assert.ok(a.scope.count>4000);assert.equal(b.scope.count,0,'prepared immutable segments should not recompute hypot per query');
});
test('changed lane coordinates and unrelated paths fall back to exact old math',()=>{let a=make(orig),b=make(block);a.prepare(lanes());b.prepare(lanes());
for(const ctx of [a,b])ctx.eval('lanes[0][2].x+=13;lanes[1].push({x:2900,y:120});');
const expr='JSON.stringify([along(lanes[0],.34),closestF({x:453,y:1799},lanes[0]), along(lanes[1],.81),closestF({x:2950,y:95},lanes[1]), along([{x:0,y:0},{x:5,y:9}],.3), closestF({x:8,y:5},[{x:0,y:0},{x:5,y:9}])])';
assert.equal(b.eval(expr),a.eval(expr));assert.ok(b.scope.count>0);
});

