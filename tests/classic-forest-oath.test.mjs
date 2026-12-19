import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {addForestOathFinish,forestMobileModel} from '../arena/classic-forest-oath.mjs';
const files=Array.from({length:2},(_,i)=>new URL(i?'../arena/classic-heroes/forest-oath-surface.webp':'../arena/classic-heroes/forest-oath-amber.webp',import.meta.url));
test('Forest finish is selective, bounded, compatible and keeps a low mobile geometry budget',()=>{
 for(const p of files)assert.ok(fs.statSync(p).size<80000);
 const packed=fs.readFileSync(forestMobileModel);
 const b=zlib.gunzipSync(packed);
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);
 const g=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 const p=g.meshes[0].primitives[0],n=g.accessors[p.indices].count/3;
 assert.ok(18000<=n&&n<=19800,n);
 assert.ok(packed.byteLength<1050000);
 assert.equal(g.meshes.length,1);assert.equal(g.materials.length,1);
 const pos=g.accessors[p.attributes.POSITION];assert.ok(Math.abs(pos.min[1])<.015&&Math.abs(pos.max[1]-3)<.015);
 assert.ok(Number.isInteger(p.attributes.TEXCOORD_0));
});
test('only Forest Golem receives the painted layers; fallback on texture failure keeps original material',()=>{
 const slots=[];
 class Texture{static TRILINEAR_SAMPLINGMODE=1;static CLAMP_ADDRESSMODE=2;constructor(u,s,n,i,f,done,fail){this.url=u;this.fail=fail;slots.push(this)}dispose(){this.isDisposed=true}}
 const owns=[];const B={Texture};
 const m={getClassName:()=>'PBRMaterial',albedoTexture:{},emissiveColor:{copyFromFloats(){}},metallic:0,roughness:.8};
 const scene={isDisposed:false},a={materials:[m],meshes:[{material:m,onDisposeObservable:{addOnce:f=>owns.push(f)}}]};
 assert.equal(addForestOathFinish(B,scene,a,8),false);assert.equal(slots.length,0);
 assert.equal(addForestOathFinish(B,scene,a,2),true);assert.equal(slots.length,2);
 assert.equal(m.emissiveTexture.gammaSpace,true);assert.equal(m.metallicTexture.gammaSpace,false);
 slots[1].fail();return Promise.resolve().then(()=>{assert.equal(m.metallicTexture,null);assert.equal(m.roughness,.8);assert.equal(m.metallic,0);
 owns[0]();assert.ok(slots.every(x=>x.isDisposed));});
});
