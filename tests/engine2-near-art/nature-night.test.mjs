import assert from 'node:assert/strict';
import {natureNightSample,moonPixels} from './nature-night.mjs';
const day={audioNight:0,sunColor:[1,.924,.792],sunDirection:[.45,-.9,.35],sunIntensity:.82,hemiIntensity:.74,hemiColor:[.9,.9,1],ground:[.39,.43,.46],sky:[.24,.38,.38]};
const night={...day,audioNight:1,sunColor:[.57,.76,1],sunDirection:[-.48,-.74,-.4],sunIntensity:.54,hemiIntensity:.68,hemiColor:[.69,.81,1],ground:[.29,.36,.52],sky:[.12,.19,.30]};
assert.deepEqual(natureNightSample(day,true),day);assert.deepEqual(natureNightSample(night,false),night);
const a=natureNightSample(night,true);assert.ok(Math.abs(Math.hypot(...a.sunDirection)-1)<1e-6&&a.sunDirection[1]<0&&a.sunIntensity>.54&&a.hemiIntensity<.68&&a.hemiIntensity>=.50);assert.equal(night.sunDirection[0],-.48);
const b=natureNightSample({...night,audioNight:.75},true);assert.ok(b.moonStrength>0&&b.moonStrength<1);
const p=moonPixels(128);assert.equal(p.length,128*128*4);assert.equal(p[3],0);assert.ok(p[((64*128+64)*4)+3]===255);assert.ok(p.some((v,k)=>k%4===3&&v>0&&v<200));assert.deepEqual(p,moonPixels(128));
console.log('PASS native night contrast, day identity, world-anchored moon direction and deterministic alpha');
