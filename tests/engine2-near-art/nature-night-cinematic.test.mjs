import {test} from 'node:test';import assert from 'node:assert/strict';
import {natureNightSample} from './nature-night-cinematic.mjs';
const q={audioNight:0,sunDirection:[.45,-.9,.35],sunIntensity:1.18,hemiIntensity:.49,sunColor:[1,.92,.8],hemiColor:[.92,.96,1],ground:[.35,.43,.36],sky:[.45,.65,.85],lamp:.7,firefly:.6,mist:.3};
test('disabled/day exact and twilight unchanged below threshold',()=>{
 assert.equal(natureNightSample(q,true),q);assert.equal(natureNightSample(q,false),q);
 const dusk={...q,audioNight:.6};assert.equal(natureNightSample(dusk,true),dusk);
 const night={...q,audioNight:1};assert.equal(natureNightSample(night,false),night);
});
test('night sky darkens significantly, modest moonlight contrast, no changes to pools or atmosphere',()=>{
 const night={...q,audioNight:1},n=natureNightSample(night,true);
 assert.ok(n.sky[2]<.20);assert.ok(n.horizonTint[2]<.60);assert.ok(n.horizonTint[2]>n.horizonTint[0]);
 assert.ok(n.sunIntensity/n.hemiIntensity>1.35);assert.ok(n.hemiIntensity>=.49);assert.ok(n.sunIntensity<.85);
 assert.equal(n.lamp,night.lamp);assert.equal(n.firefly,night.firefly);assert.equal(n.mist,night.mist);assert.equal(n.moonStrength,1);
 assert.ok(Math.abs(Math.hypot(...n.sunDirection)-1)<1e-10);assert.ok(n.sunDirection[1]<0);
 for(const v of [n.sky,n.horizonTint,n.sunColor,n.hemiColor,n.ground])assert.ok(v.every(c=>c>=0&&c<=1));
 assert.deepEqual(night,{...q,audioNight:1});
});
test('continuous horizon and light transitions with bounded sample',()=>{
 const a=natureNightSample({...q,audioNight:.60},true),b=natureNightSample({...q,audioNight:.60001},true),c=natureNightSample({...q,audioNight:.8},true);
 assert.ok(Math.abs(a.hemiIntensity-b.hemiIntensity)<1e-6);assert.ok(Math.abs(a.sunIntensity-b.sunIntensity)<1e-6);
 assert.ok(c.moonStrength>0&&c.moonStrength<1);
 assert.ok(Math.abs(c.horizonTint[2]-.50)<.25);
});
test('C balanced alternative keeps horizon B but reduces predicted diffuse irradiance',async()=>{
 const {cinematicNightBalancedSample:f}=await import('./nature-night-cinematic.mjs');
 const source={...q,audioNight:1},b=natureNightSample(source,true),c=f(source,true);
 const lum=v=>v[0]*.2126+v[1]*.7152+v[2]*.0722;
 // Analytical comparison only (not measured pixel brightness): horizontal,
 // moon-facing and shadow-only weighted direct + ambient contribution.
 for(const cosine of [0,.342,1]){
  const proxy=t=>cosine*lum(t.sunColor)*t.sunIntensity+lum(t.hemiColor)*t.hemiIntensity;
  assert.ok(proxy(c)<proxy(b));assert.ok(proxy(c)>.68*proxy(b));
 }
 assert.deepEqual(c.horizonTint,b.horizonTint);assert.deepEqual(c.sky,b.sky);
 for(const k of ['moonStrength','lamp','mist','firefly','sunDirection'])assert.deepEqual(c[k],b[k]);
 assert.equal(f(q,true),q);assert.equal(f(source,false),source);
 const dusk={...q,audioNight:.60},near=f({...q,audioNight:.60001},true);
 assert.equal(f(dusk,true),dusk);
 for(const key of ['sunIntensity','hemiIntensity'])assert.ok(Math.abs(dusk[key]-near[key])<1e-6);
});
