import {test} from 'node:test';import assert from 'node:assert/strict';
import {groundWeights,groundAtlasUV,groundFade,groundGain,smartGroundCode} from './smart-ground-detail.mjs';
test('material class picks grass, soil, stone and wet without losing base color',()=>{
 assert.ok(groundWeights(.32,.48,.23).grass>.95);
 assert.ok(groundWeights(.53,.40,.25).grass<.1);
 assert.ok(groundWeights(.46,.45,.44).stone>.9);
 assert.ok(groundWeights(.23,.38,.47).wet>.95);
});
test('every mirrored sample remains inside padded source tile across negative/world repetitions',()=>{
 for(let tile=0;tile<6;tile++)for(const q of [-3000,-51,-50,-1,0,1,50,51,3000]){const [u,v]=groundAtlasUV(tile,q,q*.7,50);const x=u*4,y=(1-v)*2;assert.ok(x>=tile%4+.03&&x<=tile%4+.97);assert.ok(y>=Math.floor(tile/4)+.03&&y<=Math.floor(tile/4)+.97)}
 assert.deepEqual(groundAtlasUV(0,0,0,50),groundAtlasUV(0,100,100,50));
});
test('projected detail fades smoothly to neutral and gain bounded',()=>{
 assert.equal(groundFade(.2),1);assert.equal(groundFade(2),0);assert.ok(groundFade(1)<1&&groundFade(1)>0);for(const p of [0,1,.5])for(const f of [0,1])assert.ok(groundGain(p,f,'C')>=.58&&groundGain(p,f,'C')<=1.42);
 assert.equal(groundGain(.5,1,'C'),1);assert.equal(groundGain(.1,0,'C'),1);
});
test('native code has one sampler, no render target or alpha changes, optional normal detail',()=>{
 const b=smartGroundCode('B'),c=smartGroundCode('C');assert.ok(b.CUSTOM_FRAGMENT_DEFINITIONS.includes('sampler2D lcTerrainDetailSampler'));assert.ok(c.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.includes('normalW=normalize'));assert.ok(!b.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.includes('normalW=normalize'));assert.ok(!('CUSTOM_FRAGMENT_UPDATE_ALPHA' in c));
});
import {installSmartGround} from './smart-ground-detail.mjs';
test('Babylon registers custom code during superclass constructor, before profile assignment',()=>{
 class Base{constructor(){this.registered=this.getCustomCode('fragment')} _enable(){} }
 const B={MaterialPluginBase:Base,ShaderLanguage:{GLSL:0}};
 const material={getScene:()=>({getEngine:()=>({isWebGPU:false,webGLVersion:2})})};const texture={name:'test'};
 const p=installSmartGround(B,material,texture,'C');assert.ok(p.active);assert.ok(p.plugin.registered.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.includes('LC_SMART_GROUND_RICH'));
});
import {smartGroundBackend} from './smart-ground-detail.mjs';
test('unsupported WebGPU/WebGL1 backend keeps original generic detail texture path',()=>{
 const B={MaterialPluginBase:class{}};
 assert.equal(smartGroundBackend(B,{isWebGPU:false,webGLVersion:2}),true);
 assert.equal(smartGroundBackend(B,{isWebGPU:true,webGLVersion:2}),false);
 assert.equal(smartGroundBackend(B,{isWebGPU:false,webGLVersion:1}),false);
 assert.equal(smartGroundBackend({}, {isWebGPU:false,webGLVersion:2}),false);
});
