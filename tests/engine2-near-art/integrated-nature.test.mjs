import test from 'node:test';import assert from 'node:assert/strict';import {edgeBandClear} from './nature-edge-band.mjs';
let mod;try{mod=await import('./integrated-nature.mjs')}catch{}
const w={size:3000,rocks:[{x:1070,y:2260,r:38},{x:1930,y:740,r:38}],paths:[],cross:[],bush:[],camps:[],bosses:[],towers:[],bases:[]},v={bank:()=>999,land:()=>0};
const layout=[{asset:'sakura-landmark',x:1047,y:2280,r:24,height:60},{asset:'crag',x:1070,y:2260,r:38,height:50}];
const old=[];for(let i=0;i<100;i++){const p={asset:i<15?'flower':'grass',x:300+(i%10)*32,y:1500+Math.floor(i/10)*32,r:10,height:11,angle:0,decorative:true,seed:i};old.push(p,{...p,x:3000-p.x,y:3000-p.y,angle:Math.PI})}
test('twelve unique operational recipes and deterministic reference area',()=>{assert.equal(mod?.RECIPES.length,12);assert.equal(new Set(mod.RECIPES.map(x=>x.id)).size,12);const a=mod.composeIntegratedNature(w,v,layout,old);const b=mod.composeIntegratedNature(w,v,layout,old);assert.deepEqual(a,b);assert.equal(a.groups.length,12);assert.ok(a.groups.every(g=>g.points.length>=3));assert.ok(a.moved>=100)});
test('preserve original layout and exact paired decorative species count, all new points clear',()=>{assert.equal(typeof mod?.composeIntegratedNature,'function');const before=JSON.stringify({w,layout,old}),a=mod.composeIntegratedNature(w,v,layout,old);assert.equal(JSON.stringify({w,layout,old}),before);assert.equal(a.decor.length,old.length);const kinds=x=>x.map(i=>i.asset).sort();assert.deepEqual(kinds(a.decor),kinds(old));for(let i=0;i<a.decor.length;i+=2){const p=a.decor[i],q=a.decor[i+1];assert.equal(p.asset,q.asset);assert.ok(Math.abs(p.x+q.x-w.size)<1e-6&&Math.abs(p.y+q.y-w.size)<1e-6);if(p.integrated){assert.ok(edgeBandClear(w,v,p)&&edgeBandClear(w,v,q));assert.ok(p.height<=26&&q.height<=26)}}});
test('fail closed without landmark or in blocked region',()=>{assert.equal(typeof mod?.composeIntegratedNature,'function');assert.deepEqual(mod.composeIntegratedNature(w,v,[],old).decor,old);assert.deepEqual(mod.composeIntegratedNature(w,{...v,bank:()=>0},layout,old).decor,old)});
test('vertical hierarchy preserves every asset position/radius and landmark, changes only visual y scale',()=>{
 assert.equal(typeof mod?.integratedHierarchy,'function');
 const stone={asset:'crag',x:1070,y:2260,r:38,height:62},companion={asset:'crag',x:1081,y:2263,r:17,height:38},far={asset:'crag',x:50,y:50,r:30,height:65};
 const source=[...layout,stone,companion,far],p={focus:{x:1047,y:2280}};
 const h=mod.integratedHierarchy(w,v,source,p);assert.deepEqual(h.map(z=>[z.asset,z.x,z.y,z.r,z.height]),source.map(z=>[z.asset,z.x,z.y,z.r,z.height]));
 assert.equal(h[0].integratedHeightScale,undefined);assert.equal(h.at(-1).integratedHeightScale,undefined);assert.ok(h[2].integratedHeightScale<1&&h[3].integratedHeightScale<h[2].integratedHeightScale);
});
test('reference-canyon profile retains physical anchor and lowers local support ledges, excludes exterior',()=>{
 const ww={...w,rocks:[{x:1070,y:2260,r:38,zone:'canyon'},{x:400,y:400,r:38,zone:'canyon'}]};
 const a=[{asset:'crag',x:1070,y:2260,r:38,height:99},{asset:'crag',x:1081,y:2263,r:17,height:50},{asset:'crag',x:400,y:400,r:38,height:99}];
 const p={focus:{x:1047,y:2280}},h=mod.integratedHierarchy(ww,v,a,p,{includeInnerCanyon:true});
 assert.ok(h[0].integratedHeightScale<1&&h[0].integratedHeightScale>.6&&h[1].integratedHeightScale<h[0].integratedHeightScale);
 assert.equal(h[2].integratedHeightScale,undefined);
 assert.deepEqual(h.map(z=>[z.x,z.y,z.r,z.height]),a.map(z=>[z.x,z.y,z.r,z.height]));
});
