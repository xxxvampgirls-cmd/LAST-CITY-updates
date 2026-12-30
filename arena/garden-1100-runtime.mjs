// Frozen tested source adaptation, runtime application performs no search.
// Apply before population/transforms; no source array or row mutation.
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined&&typeof x[k]!=='function').map(k=>[k,stable(x[k])])):x;
const fp=v=>{let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(stable(v));for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
const geometry=w=>({index:w.index,size:w.size,paths:w.paths,cross:w.cross,rocks:w.rocks,bush:w.bush,bases:w.bases.map(q=>[q.x,q.y,q.r??null,q.kind]),towers:w.towers.map(q=>[q.x,q.y,q.r??null,q.kind]),camps:w.camps.map(q=>[q.x,q.y,q.r??null,q.kind]),bosses:w.bosses.map(q=>[q.x,q.y,q.r??null,q.kind])});
export const sourceFingerprint=({layout,valley,world})=>fp([layout,Array.from(valley.samples),valley.bridges,geometry(world)]);
const SOURCE='784811:8e671760:cf3a0fbb';
const MOVES=[{"a":1655,"b":1656,"from":[1134.7905835398972,2384.3280109024063],"to":[1128.7905835398972,2396.3280109024063],"displacement":13.416407864998739,"slot":5},{"a":1831,"b":1832,"from":[1160.1703662900602,2382.01546454773],"to":[1168.1703662900602,2376.01546454773],"displacement":10,"slot":6},{"a":1917,"b":1918,"from":[1134.5592929363977,2370.4835864122733],"to":[1132.5592929363977,2368.4835864122733],"displacement":2.8284271247461903,"slot":8},{"a":2093,"b":2094,"from":[1146.813368573855,2365.923068599196],"to":[1144.813368573855,2359.923068599196],"displacement":6.324555320336759,"slot":7},{"a":2137,"b":2138,"from":[1149.5579321277569,2379.7057145797926],"to":[1149.5579321277569,2391.7057145797926],"displacement":12,"slot":1},{"a":2179,"b":2180,"from":[1119.892685280399,2368.7988510534524],"to":[1107.892685280399,2374.7988510534524],"displacement":13.416407864998739,"slot":4}];
export function applyGarden1100({layout,valley,world},{enabled=false}={}){
 if(!enabled)return {ok:true,applied:false,layout,reason:'default-off'};
 if(layout?.length!==2193||world?.index!==0||world.size!==3000||valley?.n!==128)return {ok:false,applied:false,layout,reason:'source drift'};
 let valid=false;try{valid=sourceFingerprint({layout,valley,world})===SOURCE}catch{}if(!valid)return {ok:false,applied:false,layout,reason:'source drift'};
 const out=layout.slice();
 for(const m of MOVES){const a=layout[m.a],b=layout[m.b];if(a.x!==m.from[0]||a.y!==m.from[1]||a.integrated!=='stone-scree-meadow'||b.x!==3000-a.x||b.y!==3000-a.y||!a.decorative||!b.decorative||a.asset!=='grass'||b.asset!=='grass')return {ok:false,applied:false,layout,reason:'donor source drift'};out[m.a]={...a,x:m.to[0],y:m.to[1]};out[m.b]={...b,x:3000-m.to[0],y:3000-m.to[1]};}
 return {ok:true,applied:true,layout:out,report:{source:SOURCE,movedRows:MOVES.length*2,addedObjects:0}};
}
