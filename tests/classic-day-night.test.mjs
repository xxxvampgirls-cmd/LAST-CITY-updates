import test from 'node:test';
import assert from 'node:assert/strict';
import {dayNightAt, CYCLE_SECONDS} from '../arena/classic-day-night.mjs';
test('permanent day reproduces exact Classic lighting independent of time',()=>{
 const v=dayNightAt(0,'day');assert.deepEqual(dayNightAt(9999,'day'),v);
 assert.deepEqual(v.sky,[.24,.38,.38]);assert.deepEqual(v.sunDirection,[.45,-.9,.35]);
 assert.equal(v.hemiIntensity,.74);assert.equal(v.sunIntensity,.82);assert.deepEqual(v.waterTint,[1,1,1]);assert.equal(v.lamp,0);
});
test('cycle, visual phases and persistent night',()=>{
 assert.equal(CYCLE_SECONDS,480);
 for(const [t,phase] of [[0,'dawn'],[90,'day'],[300,'sunset'],[400,'night'],[480,'dawn']])assert.equal(dayNightAt(t,'dynamic').phase,phase);
 assert.deepEqual(dayNightAt(19,'dynamic'),dayNightAt(499,'dynamic'));assert.deepEqual(dayNightAt(1,'night'),dayNightAt(789,'night'));
 const night=dayNightAt(1,'night'),day=dayNightAt(1,'day');assert.ok(night.lamp>0.95&&night.firefly>0.95&&night.audioNight>0.95&&night.hemiIntensity>=.5&&night.sunIntensity>0);
 assert.ok(night.sunIntensity<day.sunIntensity);assert.ok(night.waterTint[2]>night.waterTint[0]);
});
test('continuous transitions, bounded channels and no below-ground directional light',()=>{
 const numbers=q=>Object.keys(q).filter(k=>k!=='phase').flatMap(k=>typeof q[k]==='number'?[q[k]]:q[k]);
 for(let t=0;t<480;t+=1){
  const a=dayNightAt(t),b=dayNightAt(t+1);assert.ok(a.sunDirection[1]<=-.28);
  const x=numbers(a),y=numbers(b);assert.ok(x.every(Number.isFinite));assert.ok(Math.max(...x.map((n,i)=>Math.abs(n-y[i])))<.09, 'jump '+t);
  assert.ok(a.hemiIntensity>=.5&&a.sunIntensity>=.25&&a.lamp>=0&&a.lamp<=1&&a.mist>=0&&a.mist<=1);
 }
 assert.deepEqual(dayNightAt(NaN,'bad'),dayNightAt(0));
});
