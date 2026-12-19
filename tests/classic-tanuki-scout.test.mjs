import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import {addTanukiScoutFinish} from '../arena/classic-tanuki-scout.mjs';
import {heroLoadFiles} from '../arena/classic-compact-heroes.mjs';
test('Tanuki mobile chooses verified compact geometry and keeps desktop fallback',async()=>{
 const paths=heroLoadFiles('iskra',true);
 assert.deepEqual(paths,['classic-hero-mobile/iskra.glb?v=tanuki-scout1','iskra.glb']);
 assert.deepEqual(heroLoadFiles('iskra',false),['iskra.glb']);
 assert.deepEqual(heroLoadFiles('voron',true),['classic-hero-mobile/voron.glb?v=1','voron.glb']);
 const b=await readFile(new URL('../arena/'+paths[0].split('?')[0],import.meta.url));
 assert.equal(b.toString('ascii',0,4),'glTF');
 assert.ok(b.length<1100000);
 const n=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+n)),p=g.meshes[0].primitives[0];
 assert.equal(g.accessors[p.indices].count/3,18900);
 assert.equal(g.accessors[p.attributes.TEXCOORD_0].count,g.accessors[p.attributes.POSITION].count);
 assert.ok(g.accessors[p.attributes.POSITION].min.every(Number.isFinite));
});
const color=()=>({v:[0,0,0],clone(){return {v:[...this.v]}},copyFrom(c){this.v=[...c.v]},copyFromFloats(...v){this.v=v}});
test('only the Tanuki draws glass and metal layers; texture failure restores original material',async()=>{
 const textures=[];
 class Texture {static TRILINEAR_SAMPLINGMODE=2;static CLAMP_ADDRESSMODE=0;
  constructor(url,scene,_mips,invertY,_mode,_ready,error){this.url=url;this.error=error;this.invertY=invertY;textures.push(this)}
  dispose(){this.disposed=true}
 }
 const m={getClassName:()=> 'PBRMaterial',albedoTexture:{},roughness:.8,metallic:0,emissiveColor:color()};
 const s={isDisposed:false,onDisposeObservable:{addOnce(){}}};
 assert.equal(addTanukiScoutFinish({Texture},s,{materials:[m]},3),false);
 assert.equal(addTanukiScoutFinish({Texture},s,{materials:[m]},4),true);
 assert.equal(addTanukiScoutFinish({Texture},s,{materials:[m]},4),false);
 assert.equal(textures.length,2);
 assert.equal(m.metallicTexture.gammaSpace,false);
 assert.equal(m.emissiveTexture.gammaSpace,true);
 for(const t of textures){assert.equal(t.invertY,false);t.error()}
 await new Promise(resolve=>queueMicrotask(resolve));
 assert.equal(m.roughness,.8);assert.equal(m.metallic,0);assert.equal(m.metallicTexture,null);assert.equal(m.emissiveTexture,null);
 assert.deepEqual(m.emissiveColor.v,[0,0,0]);
});
