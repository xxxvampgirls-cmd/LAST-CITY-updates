import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {planVillagePrecinct} from './village-precinct.mjs';import {planShrineEntryPrecinct,withinShrineEntryMask,clearShrineEntryPigment,shrineEntryField,SHRINE_ENTRY} from './shrine-entry-precinct.mjs';
const s=JSON.parse(fs.readFileSync(new URL('./rendered-terrain-integration-candidate/C/snapshot.json',import.meta.url))),report=JSON.parse(fs.readFileSync(new URL('./rendered-terrain-integration-candidate/C/report.json',import.meta.url))).enabled.info.status.villagePrecinct,w={...s.w,index:0},N=s.bank.width,S=w.size,bank=(x,z)=>s.bank.values[Math.max(0,Math.min(N-1,Math.round(z*(N-1)/S)))*N+Math.max(0,Math.min(N-1,Math.round(x*(N-1)/S)))],v={bank},layout=s.items.filter(a=>!a.decorative).map(a=>({...a,asset:a.key.startsWith('ruin')?'ruin':a.key,r:a.authoredRadius})),decor=s.items.filter(a=>a.decorative),old=planVillagePrecinct(w,v,layout,[]);
test('actual G037 shrine coordinates and existing courtyard mask, exact original models/decor',()=>{
 const saved=JSON.stringify({w,layout,decor}),p=planShrineEntryPrecinct(w,v,layout,{...report,focus:old.focus,routes:old.routes,decor});
 assert.equal(JSON.stringify({w,layout,decor}),saved);assert.equal(p.layout,layout);assert.equal(p.decor,decor);assert.equal(p.moved,0);assert.equal(p.added,0);assert.equal(p.routes.length,3);assert.deepEqual(p.routes[0].points[0],SHRINE_ENTRY.outerStep);assert.deepEqual(p.routes[0].points.at(-1),old.focus);
 assert.ok(!clearShrineEntryPigment(w,v,SHRINE_ENTRY.root,1));
 for(const q of p.routes[0].points.slice(1))assert.ok(clearShrineEntryPigment(w,v,q,1));
 // Every prior court's actual oval is enclosed by the local replacement mask.
 for(const a of report.groundPatches.filter(a=>a.kind==='court'))for(let i=0;i<32;i++){const t=i*Math.PI*2/32,dx=Math.cos(t)*a.rx,dy=Math.sin(t)*a.ry,q={x:a.x+Math.cos(a.angle)*dx-Math.sin(a.angle)*dy,y:a.y+Math.sin(a.angle)*dx+Math.cos(a.angle)*dy};assert.ok(withinShrineEntryMask(q),JSON.stringify(q))}
 assert.equal(withinShrineEntryMask({x:3000-1176,y:3000-864}),false);
 assert.equal(planShrineEntryPrecinct({...w,index:1},v,layout,{...report,focus:old.focus,routes:old.routes,decor}).routes.length,0);
});
test('native-layout fixture coverage and strategy guard, existing path outside mask untouched',()=>{
 const p=planShrineEntryPrecinct(w,v,layout,{...report,focus:old.focus,routes:old.routes,decor});let count=0,trail=0,beds=0;
 for(let y=747;y<955;y+=3000/2048)for(let x=1050;x<1249;x+=3000/2048){const q={x,y},f=shrineEntryField(p,q);if(withinShrineEntryMask(q)&&Math.max(f.trail,f.bed)>.015&&clearShrineEntryPigment(w,v,q,1)){count++;if(f.trail>.25)trail++;if(f.bed>.18)beds++;}}
 assert.ok(count>3300&&trail>1300&&beds>1200);assert.equal(clearShrineEntryPigment(w,v,{x:1322.225,y:914.642},1),false);console.log({estimated2048ChangedPixels:count,trail,beds,paverPitchWorld:10});
});
test('CPU canvas exact clipping: old mirror and all non-mask pixel colors retain same original painter result',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{createCanvas,loadImage}=require('@napi-rs/canvas');
 const {paintPremiumVillageCourtyard}=await import('./village-courtyard-premium-mosaic.mjs'),{paintShrineEntryPrecinct}=await import('./shrine-entry-precinct.mjs');
 globalThis.document={createElement:()=>createCanvas(1,1)};
 try {
 const village={...report,focus:old.focus,routes:old.routes,decor},p=planShrineEntryPrecinct(w,v,layout,village),size=1024,a=createCanvas(size,size),b=createCanvas(size,size);
 for(const c of [a,b]){const g=c.getContext('2d');g.fillStyle='#66794b';g.fillRect(0,0,size,size)}
 const [stone,terrain]=await Promise.all([loadImage(new URL('./stone-moss-albedo-atlas.jpg',import.meta.url).pathname),loadImage(new URL('./terrain-albedo-atlas.jpg',import.meta.url).pathname)]);
 const {clearVillageGround}=await import('./village-precinct.mjs');paintPremiumVillageCourtyard(a,w,v,village,stone,terrain,clearVillageGround);const out=paintShrineEntryPrecinct(b,w,v,p,stone,terrain,clearVillageGround);
 const x=a.getContext('2d').getImageData(0,0,size,size).data,y=b.getContext('2d').getImageData(0,0,size,size).data;let changed=0,mirror=0,outside=0,boundary=0;const dist=(q,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(q.x-a.x-dx*t,q.y-a.y-dy*t)};
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){const k=(j*size+i)*4;if(x[k]===y[k]&&x[k+1]===y[k+1]&&x[k+2]===y[k+2]&&x[k+3]===y[k+3])continue;changed++;const q={x:(i+.5)*3000/size,y:(j+.5)*3000/size};if(q.x>1500)mirror++;if(!withinShrineEntryMask(q)){const d=Math.min(...p.mask.map((a,i)=>dist(q,a,p.mask[(i+1)%p.mask.length])));if(d<=3000/size)boundary++;else outside++}}
 assert.ok(changed>500);assert.equal(mirror,0);assert.equal(outside,0);assert.ok(boundary<130);assert.ok(out.paintedPixels>600);console.log({changed,mirror,outside,boundary,painted:out.paintedPixels,paved:out.pavedPixels,bed:out.bedPixels});
 } finally {delete globalThis.document}
});
