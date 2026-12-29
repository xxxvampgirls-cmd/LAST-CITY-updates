import assert from 'node:assert/strict';
import test from 'node:test';
import {horizonTint as base} from './classic-third-horizon-nature-night.mjs';
import {horizonTint as next,horizonEnabled} from './classic-third-horizon-cinematic.mjs';
test('preserves day, ordinary dusk, and baseline night without explicit profile',()=>{
 for(const sky of [null,{audioNight:0,sunColor:[1,1,.9]},{audioNight:.4,sunColor:[1,.71,.5]},{audioNight:1,moonStrength:1,sunColor:[.66,.82,1]}]) assert.deepEqual(next(sky),base(sky));
});
test('existing night matte uses exact explicit validated artist palette',()=>{
 const sky={audioNight:1,moonStrength:1,sunColor:[.66,.82,1],horizonTint:[.19,.28,.49]};
 assert.deepEqual(next(sky),sky.horizonTint);
 assert.deepEqual(next({...sky,horizonTint:[-1,1,2]}),base(sky));
 assert.deepEqual(next({...sky,horizonTint:[.2,.3]}),base(sky));
 assert.equal(horizonEnabled(0,{}),true);assert.equal(horizonEnabled(1,{}),false);assert.equal(horizonEnabled(0,null),false);
});
