import test from 'node:test';import assert from 'node:assert/strict';
let mod;try{mod=await import('./village-precinct.mjs')}catch{}
const w={index:0,size:3000,paths:[],cross:[],bush:[],bases:[],towers:[],camps:[],bosses:[],rocks:[{x:1090,y:743,r:36},{x:1230,y:816,r:32},{x:1322,y:915,r:42},{x:1910,y:2257,r:36},{x:1770,y:2184,r:32},{x:1678,y:2085,r:42}]};
const layout=[{asset:'shrine',x:1090,y:743,r:36},{asset:'ruin',x:1230,y:816,r:32},{asset:'ruin',x:1322,y:915,r:42}];const v={bank:()=>1000,land:()=>0};
const old=[];for(let i=0;i<70;i++){const q={asset:i<12?'flower':'grass',x:500+i%10*23,y:1200+Math.floor(i/10)*25,r:10,height:12,angle:.2,decorative:true};old.push(q,{...q,x:3000-q.x,y:3000-q.y,angle:Math.PI+.2})}
test('three thresholds connected in a deterministic paired plan, clear paving footprints',()=>{assert.equal(typeof mod?.planVillagePrecinct,'function');const a=mod.planVillagePrecinct(w,v,layout,old),b=mod.planVillagePrecinct(w,v,layout,old);assert.deepEqual(a,b);assert.equal(a.routes.length,3);assert.ok(a.stones.length>=30);assert.ok(a.stones.every(p=>mod.clearVillageGround(w,v,p,p.r)&&mod.clearVillageGround(w,v,{...p,x:3000-p.x,y:3000-p.y},p.r)));});
test('source input immutable, same species budget and safety for decoration',()=>{assert.equal(typeof mod?.planVillagePrecinct,'function');const before=JSON.stringify({w,layout,old}),p=mod.planVillagePrecinct(w,v,layout,old);assert.equal(JSON.stringify({w,layout,old}),before);assert.equal(p.decor.length,old.length);assert.deepEqual(p.decor.map(x=>x.asset).sort(),old.map(x=>x.asset).sort());assert.ok(p.moved>=40);assert.ok(p.decor.filter(x=>x.village).every(q=>q.height<=24));});
test('fails closed when target anchors or safe ground absent',()=>{assert.equal(typeof mod?.planVillagePrecinct,'function');assert.equal(mod.planVillagePrecinct(w,v,[],old).stones.length,0);assert.equal(mod.planVillagePrecinct(w,{...v,bank:()=>0},layout,old).moved,0)});
test('actual baseline fixture: all three legal thresholds, same paired species and layout',async()=>{
 const fs=await import('node:fs');const snap=JSON.parse(fs.readFileSync(new URL('./rendered-integrated-nature/A/snapshot.json',import.meta.url))),w=snap.w,N=snap.bank.width,S=w.size;
 const v={bank(x,y){const i=Math.min(N-1,Math.max(0,Math.round(x*(N-1)/S))),j=Math.min(N-1,Math.max(0,Math.round(y*(N-1)/S)));return snap.bank.values[j*N+i]},land(){return 0}};
 const datum=i=>({...i,asset:['limestone','basalt'].includes(i.key)?'crag':i.key.replace('-rich',''),r:i.authoredRadius,height:i.h,angle:i.angle});const layout=snap.items.filter(i=>!i.decorative).map(datum),left=snap.items.filter(i=>i.decorative).map(datum),old=[];
 while(left.length){const x=left.shift(),j=left.findIndex(y=>y.asset===x.asset&&Math.abs(x.x+y.x-S)<1e-5&&Math.abs(x.y+y.y-S)<1e-5);assert.ok(j>=0);old.push(x,left.splice(j,1)[0])}
 const p=mod.planVillagePrecinct(w,v,layout,old);assert.equal(p.routes.length,3);assert.ok(p.stones.length>=30);assert.ok(p.moved>=40);assert.equal(p.groups.length,4);
 for(const {points,anchor,threshold} of p.routes){assert.deepEqual(points.at(-1),p.focus);assert.ok(Math.hypot(threshold.x-anchor.x,threshold.y-anchor.y)<anchor.r+37);for(const pt of points)assert.ok(mod.clearVillageGround(w,v,pt,9)&&mod.clearVillageGround(w,v,{x:S-pt.x,y:S-pt.y},9))}
 for(const stone of p.stones){assert.ok(stone.rx<=stone.r&&stone.ry<=stone.r);assert.ok(mod.clearVillageGround(w,v,stone,stone.r)&&mod.clearVillageGround(w,v,{x:S-stone.x,y:S-stone.y},stone.r))}
 assert.deepEqual(p.decor.map(q=>q.asset).sort(),old.map(q=>q.asset).sort());
 console.log('Actual A snapshot offline:',p.focus,p.stones.length,p.groups.map(g=>g.points.length),p.moved)
});
