import test from 'node:test';
import assert from 'node:assert/strict';
import {createStartupStageTrace} from '../../../arena/classic-render-detail.mjs';
test('no clock read or mutation when startup detail is disabled',()=>{
 const mark=createStartupStageTrace(null,()=>assert.fail('disabled must not read clock'));mark('world');mark('models');
});
test('exclusive wall boundaries sum to total, not nested GPU claims',()=>{
 const timing={engineStages:[]};let t=100;
 const mark=createStartupStageTrace(timing,()=>t);
 t=110;mark('world');t=125;mark('models');t=132;mark('shader');
 assert.deepEqual(timing.engineStages,[{name:'world',ms:10},{name:'models',ms:15},{name:'shader',ms:7}]);
 assert.equal(timing.engineStages.reduce((s,v)=>s+v.ms,0),32);
 assert.match(timing.engineStageScope,/wall/);
});
test('invalid clock cannot emit a fabricated duration',()=>{
 const timing={engineStages:[]};let t=10;const mark=createStartupStageTrace(timing,()=>t);
 t=NaN;mark('world');t=9;mark('models');t=15;mark('shader');
 assert.deepEqual(timing.engineStages,[]);assert.equal(timing.engineStageInvalid,true);
});
