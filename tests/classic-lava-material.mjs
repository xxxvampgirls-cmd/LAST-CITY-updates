import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {addLavaIncandescence} from '../arena/classic-lava-material.mjs';

function fixture(){
 const owned=[],textures=[];
 class Texture {
  static TRILINEAR_SAMPLINGMODE=3;
  static CLAMP_ADDRESSMODE=0;
  constructor(url,scene,noMipmaps,invertY,sample,onLoad,onError){
   Object.assign(this,{url,scene,noMipmaps,invertY,sample,onError});
   textures.push(this);
  }
  dispose(){this.disposed=true;}
 }
 const albedo={original:true};
 const pbr={getClassName:()=>'PBRMaterial',albedoTexture:albedo,emissiveColor:{
  values:[0,0,0],copyFromFloats(...v){this.values=v;}
 }};
 const mesh={material:pbr,onDisposeObservable:{addOnce(fn){owned.push(fn);}}};
 const container={materials:[pbr],meshes:[mesh]};
 return {B:{Texture},scene:{},container,pbr,albedo,owned,textures};
}

test('only Lava Golem receives one UV0 incandescence map; base color and mesh are untouched',()=>{
 const {B,scene,container,pbr,albedo,owned,textures}=fixture();
 for(let id=0;id<10;id++)if(id!==8)assert.equal(addLavaIncandescence(B,scene,container,id),false);
 assert.equal(textures.length,0);
 assert.equal(addLavaIncandescence(B,scene,container,8),true);
 assert.equal(addLavaIncandescence(B,scene,container,8),false);
 assert.equal(textures.length,1);
 assert.equal(pbr.emissiveTexture,textures[0]);
 assert.equal(pbr.albedoTexture,albedo);
 assert.equal(container.meshes.length,1);
 assert.ok(pbr.emissiveColor.values.every(v=>v>0&&v<.7));
 assert.equal(textures[0].noMipmaps,false);
 assert.equal(textures[0].invertY,false);
 assert.match(textures[0].url,/lava-incandescence\.webp\?v=1$/);
 assert.equal(owned.length,1);
 owned[0]();assert.equal(textures[0].disposed,true);
});

test('a missing incandescence asset restores the original material',()=>{
 const {B,scene,container,pbr,albedo,textures}=fixture();
 addLavaIncandescence(B,scene,container,8);
 textures[0].onError();
 assert.equal(pbr.emissiveTexture,null);
 assert.equal(pbr.albedoTexture,albedo);
 assert.deepEqual(pbr.emissiveColor.values,[0,0,0]);
 assert.equal(textures[0].disposed,true);
});

test('check the packaged light map budget and bind the material in both 3D scenes',async()=>{
 const mask=await readFile(new URL('../arena/classic-heroes/lava-incandescence.webp',import.meta.url));
 assert.equal(mask.toString('ascii',0,4),'RIFF');
 assert.equal(mask.toString('ascii',8,12),'WEBP');
 assert.ok(mask.length<260*1024);
 const [match,lobby]=await Promise.all(['babylon-engine.mjs','index.html'].map(f=>readFile(new URL('../arena/'+f,import.meta.url),'utf8')));
 assert.match(match,/addLavaIncandescence\(B,scene,a,\+id\)/);
 assert.match(lobby,/lava.addLavaIncandescence\(B,scene,a,8\)/);
});
