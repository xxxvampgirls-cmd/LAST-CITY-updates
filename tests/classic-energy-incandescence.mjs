import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {addEnergyIncandescence} from '../arena/classic-energy-incandescence.mjs';

function mock(){
 const cleanup=[],textures=[];
 class Texture {
  static TRILINEAR_SAMPLINGMODE=3; static CLAMP_ADDRESSMODE=0;
  constructor(url,scene,noMipmaps,invertY,sampling,onLoad,onError){
   Object.assign(this,{url,scene,noMipmaps,invertY,sampling,onError});textures.push(this);
  }
  dispose(){this.disposed=true}
 }
 const emissiveColor={r:.01,g:.02,b:.03,copyFromFloats(r,g,b){Object.assign(this,{r,g,b})}};
 const albedoTexture={original:true},surface={getClassName:()=>'PBRMaterial',albedoTexture,emissiveColor};
 const mesh={material:surface,onDisposeObservable:{addOnce(fn){cleanup.push(fn)}}};
 return {B:{Texture},scene:{},container:{materials:[surface],meshes:[mesh]},surface,albedoTexture,cleanup,textures};
}
test('UV-matched emissive mask belongs only to playable Energy Golem; miss restores original',()=>{
 const {B,scene,container,surface,albedoTexture,cleanup,textures}=mock();
 for(let id=0;id<9;id++)assert.equal(addEnergyIncandescence(B,scene,container,id),false);
 assert.equal(textures.length,0);
 assert.equal(addEnergyIncandescence(B,scene,container,9),true);
 assert.equal(addEnergyIncandescence(B,scene,container,9),false);
 assert.equal(textures.length,1);
 assert.equal(textures[0].invertY,false);
 assert.equal(surface.albedoTexture,albedoTexture);
 assert.equal(cleanup.length,1);
 assert.equal(surface.emissiveTexture,textures[0]);
 textures[0].onError();
 assert.equal(surface.emissiveTexture,null);
 assert.deepEqual([surface.emissiveColor.r,surface.emissiveColor.g,surface.emissiveColor.b],[.01,.02,.03]);
 assert.equal(textures[0].disposed,true);
});
test('both Classic views bind the material, with its own unmodified roster portrait',async()=>{
 const load=f=>readFile(new URL('../arena/'+f,import.meta.url));
 const [lobby,engine,hud,mask]=await Promise.all(['index.html','babylon-engine.mjs','classic-hud.js','classic-heroes/energy-glow.webp'].map(load));
 assert.match(lobby.toString(),/energy\.addEnergyIncandescence\(B,scene,a,9\)/);
 assert.match(engine.toString(),/addEnergyIncandescence\(B,scene,a,\+id\)/);
 assert.match(hud.toString(),/player\.spec\?\.name==='Энергоголем'\?9:null/);
 assert.equal(mask.toString('ascii',8,12),'WEBP');
 assert.ok(mask.length<=48*1024);
});
