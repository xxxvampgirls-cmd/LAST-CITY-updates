import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {planVillagePrecinct,clearVillageGround} from './village-precinct.mjs';import {planWesternPrecinctGarden,paintWesternPrecinctGarden,clearWestGardenPigment,westGardenField,inWestGarden,WEST_GARDEN_BOUNDS} from './western-precinct-garden.mjs';import {planShrineEntryPrecinct,paintShrineEntryPrecinct} from './shrine-entry-precinct.mjs';
const s=JSON.parse(fs.readFileSync(new URL('./rendered-shrine-precinct-final/C/snapshot.json',import.meta.url))),report=JSON.parse(fs.readFileSync(new URL('./rendered-shrine-precinct-final/C/report.json',import.meta.url))).enabled.info.status.villagePrecinct,w={...s.w,index:0},N=s.bank.width,S=w.size,v={bank:(x,z)=>s.bank.values[Math.max(0,Math.min(N-1,Math.round(z*(N-1)/S)))*N+Math.max(0,Math.min(N-1,Math.round(x*(N-1)/S)))]},layout=s.items.filter(a=>!a.decorative),decor=s.items.filter(a=>a.decorative),rawLayout=layout.map(a=>({...a,asset:a.key.startsWith('ruin')?'ruin':a.key,r:a.authoredRadius})),prior=planVillagePrecinct(w,v,rawLayout,[]),village={...report,focus:prior.focus,routes:prior.routes,decor},p=planWesternPrecinctGarden(w,v,layout,village);
test('042 actual western precinct, exact 83 preexisting donors, local six recipe groups, every model and mirror invariant',()=>{
 const before=JSON.stringify({w,layout,decor}),q=planWesternPrecinctGarden(w,v,layout,village);assert.equal(JSON.stringify({w,layout,decor}),before);assert.equal(p.layout,layout);assert.deepEqual(p.changes,q.changes);assert.equal(p.moved,83);assert.equal(p.donorCount,83);assert.equal(p.added,0);assert.equal(p.decor.length,decor.length);assert.equal(p.groups.length,6);assert.deepEqual(p.counts,{grass:78,flower:5});
 const moved=new Set(p.changes.map(a=>a.index));for(let i=0;i<decor.length;i++){const a=decor[i],b=p.decor[i];if(!moved.has(i)){assert.deepEqual(a,b);continue}
  assert.ok(a.village&&a.decorative&&a.x<1500&&inWestGarden(a));assert.ok(b.westGarden&&b.westGardenSourceX===a.x&&b.westGardenSourceY===a.y);assert.equal(b.westGardenSourceR,a.authoredRadius);assert.equal(b.authoredRadius,a.authoredRadius);assert.equal(b.r,a.r);assert.equal(b.asset,a.key);assert.ok(clearVillageGround(w,v,b,b.authoredRadius+2));assert.ok(inWestGarden(b,b.authoredRadius));assert.ok(b.integratedHeightScale<=1);
 }
 // Complete old canonical court/bed extents enclosed, no old patches outside.
 for(const a of report.groundPatches){assert.ok(inWestGarden(a,a.r))}
 console.log({moved:p.moved,groups:p.groups.map(g=>[g.recipe,g.points.length]),planMs:p.planMs});
});
test('exact actual architecture thresholds, broad 3-route connected field, all guard with deliberate maple root interruption only',()=>{
 assert.deepEqual(p.routes.map(r=>r.id),['shrine','ruin-smart','ruin-architect']);assert.ok(!clearWestGardenPigment(w,v,{x:1061.97,y:770.86},1));
 for(const q of p.routes)for(const a of q.points.slice(q.id==='shrine'?1:0))assert.ok(clearWestGardenPigment(w,v,a,1),JSON.stringify(a));
 let count=0,trail=0,beds=0;for(let y=690;y<1020;y+=3000/2048)for(let x=1000;x<1400;x+=3000/2048){const q={x,y},f=westGardenField(p,q);if(Math.max(f.trail,f.bed)>.015&&clearWestGardenPigment(w,v,q,1)){count++;if(f.trail>.25)trail++;if(f.bed>.25)beds++}}
 assert.ok(count>15000&&trail>5000&&beds>7000);assert.equal(planWesternPrecinctGarden({...w,index:1},v,layout,village).routes.length,0);console.log({estimated2048Pigment:count,trail,beds});
});
test('actual atlases and 042 painter CPU canvas comparison, original mirror and every outside pixel exact',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{createCanvas,loadImage}=require('@napi-rs/canvas');globalThis.document={createElement:()=>createCanvas(1,1)};
 try{const n=1024,a=createCanvas(n,n),b=createCanvas(n,n);for(const c of [a,b]){const g=c.getContext('2d');g.fillStyle='#66794b';g.fillRect(0,0,n,n)}
 const [stone,terrain]=await Promise.all([loadImage(new URL('./stone-moss-albedo-atlas.jpg',import.meta.url).pathname),loadImage(new URL('./terrain-albedo-atlas.jpg',import.meta.url).pathname)]);
 const previous=planShrineEntryPrecinct(w,v,rawLayout,village);paintShrineEntryPrecinct(a,w,v,previous,stone,terrain);const report=paintWesternPrecinctGarden(b,w,v,p,stone,terrain);
 const x=a.getContext('2d').getImageData(0,0,n,n).data,y=b.getContext('2d').getImageData(0,0,n,n).data;let changed=0,outside=0,mirror=0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4;if(x[k]===y[k]&&x[k+1]===y[k+1]&&x[k+2]===y[k+2]&&x[k+3]===y[k+3])continue;changed++;const q={x:(i+.5)*3000/n,y:(j+.5)*3000/n};if(!inWestGarden(q))outside++;if(q.x>1500)mirror++}
 assert.ok(changed>3000);assert.equal(outside,0);assert.equal(mirror,0);assert.ok(report.trailPixels>1000&&report.bedPixels>1500);assert.equal(report.extraDraws,0);console.log({changed,outside,mirror,painted:report.paintedPixels,trail:report.trailPixels,paved:report.pavedPixels,beds:report.bedPixels,paintMs:report.ms});
 }finally{delete globalThis.document}
});
