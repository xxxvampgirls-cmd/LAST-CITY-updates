import {test} from 'node:test';import assert from 'node:assert/strict';
import * as orig from './smart-ground-detail.mjs';
import {gardenMask,gardenFade,smartGroundCode,installSmartGround} from './smart-ground-detail-garden.mjs';
test('specific grove and mirror only, wet/stone/route gates',()=>{
 const a=[1047.4931,2279.8349],b=a.map(x=>3000-x);
 const soil=[.53,.40,.25],leaf=[.34,.51,.23];
 assert.ok(gardenMask(...a,...soil)>.85);assert.equal(gardenMask(...a,.46,.45,.44),0);assert.equal(gardenMask(...a,.23,.38,.47),0);
 assert.equal(gardenMask(960,2040,...soil),0);assert.equal(gardenMask(1185,2445,...leaf),0);assert.equal(gardenMask(10,10,...soil),0);
 assert.ok(Math.abs(gardenMask(...a,...leaf)-gardenMask(...b,...leaf))<1e-9);
 assert.equal(gardenFade(3.4),0);assert.equal(gardenFade(.2),1);
});
test('original B/C shader paths byte identical; optional garden shares one sample and no alpha writes',()=>{
 for(const p of ['B','C'])assert.deepEqual(smartGroundCode(p),orig.smartGroundCode(p));
 const g=smartGroundCode('G');
 assert.equal((g.CUSTOM_FRAGMENT_DEFINITIONS.match(/sampler2D lcTerrainDetailSampler/g)||[]).length,1);
 assert.equal((g.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.match(/lcTerrainTex\(/g)||[]).length,1);
 assert.ok(!g.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.includes('normalW=normalize'));
 assert.ok(!('CUSTOM_FRAGMENT_UPDATE_ALPHA' in g));
});
test('constructor registration, explicit profile option and fallback',()=>{
 class Base{constructor(){this.registered=this.getCustomCode('fragment')} _enable(){}}
 const B={MaterialPluginBase:Base,ShaderLanguage:{GLSL:0}},material={getScene:()=>({getEngine:()=>({isWebGPU:false,webGLVersion:2})})};
 const p=installSmartGround(B,material,{name:'test'},'B',{garden:true});assert.ok(p.active);
 const d={};p.plugin.prepareDefines(d);assert.equal(d.LC_SMART_GARDEN,true);
 const q=installSmartGround(B,material,{name:'test'},'B');const e={};q.plugin.prepareDefines(e);assert.equal(e.LC_SMART_GARDEN,false);
 assert.equal(installSmartGround(B,{getScene:()=>({getEngine:()=>({isWebGPU:true,webGLVersion:2})})},{name:'test'},'B',{garden:true}).active,false);
});
test('F soft garden: same core/mirror, no changed road boundary or non-local terrain',async()=>{
 const {gardenSoftMask,gardenSoftMix}=await import('./smart-ground-detail-garden.mjs');
 const a=[1047.4931,2279.8349],b=a.map(x=>3000-x),soil=[.53,.40,.25],leaf=[.34,.51,.23];
 assert.ok(gardenSoftMask(...a,...soil)>.85);
 assert.equal(gardenSoftMask(...a,.46,.45,.44),0);
 assert.equal(gardenSoftMask(...a,.23,.38,.47),0);
 for(const p of [[960,2040],[1185,2445],[10,10],[1047.4931,2700],[1100,1900]])assert.equal(gardenSoftMask(...p,...leaf),0);
 assert.ok(Math.abs(gardenSoftMask(...a,...leaf)-gardenSoftMask(...b,...leaf))<1e-9);
 assert.ok(gardenSoftMask(a[0]-250,a[1]+250,...leaf)<gardenMask(a[0]-250,a[1]+250,...leaf));
 assert.equal(gardenSoftMix(.48,1),0);assert.equal(gardenSoftMix(.9,.10),0);
 assert.ok(gardenSoftMix(.9,1)>.65);
 const g=smartGroundCode('F');
 assert.equal((g.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.match(/lcTerrainTex\(/g)||[]).length,1);
 assert.ok(g.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.includes('smoothstep(82.0,140.0'));
 class Base{constructor(){this.registered=this.getCustomCode('fragment')} _enable(){}}
 const B={MaterialPluginBase:Base,ShaderLanguage:{GLSL:0}},material={getScene:()=>({getEngine:()=>({isWebGPU:false,webGLVersion:2})})};
 const result=installSmartGround(B,material,{name:'test'},'B',{gardenSoft:true});
 const d={};result.plugin.prepareDefines(d);assert.ok(d.LC_SMART_GARDEN_SOFT);
 assert.equal(d.LC_SMART_GARDEN,false); 
});
