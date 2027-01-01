import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {webcrypto,createHash} from 'node:crypto';
import * as rig from '../../../arena/classic-companion-rig.mjs';
const source=fs.readFileSync(new URL('../../../arena/classic/companions/buran.glb',import.meta.url)),expected='5553e8b8ced276e1ab4adc787daee9e742563920224a72f4df635e02269e284c';
const url='https://example.invalid/classic/companions/buran.glb';
const scene=()=>{let dispose;return {isDisposed:false,onDisposeObservable:{addOnce(fn){dispose=fn}},dispose(){this.isDisposed=true;dispose?.()}}};
test('five real Buran GLB consumers share one verified byte fetch but create distinct loader invocations',async()=>{
 assert.equal(createHash('sha256').update(source).digest('hex'),expected);
 let network=0;const requests=[],revoked=[],seen=[];
 const load=rig.createBuranByteLoader({request:async()=>{network++;return new Response(source)},crypto:webcrypto,createURL:b=>URL.createObjectURL(b),revokeURL:u=>{revoked.push(u);URL.revokeObjectURL(u)}});
 const s=scene();const consume=async(u,blob)=>{assert.ok(blob);requests.push(u);const b=await (await fetch(u)).arrayBuffer();assert.equal(createHash('sha256').update(Buffer.from(b)).digest('hex'),expected);const o={id:seen.length};seen.push(o);return o};
 const result=await Promise.all(Array.from({length:5},()=>load(s,url,consume)));
 assert.equal(network,1);assert.equal(new Set(result).size,5);assert.equal(new Set(requests).size,5);assert.equal(revoked.length,5);
 assert.equal((await load(s,url,consume)).id,5);assert.equal(network,1);
 await load(scene(),url,consume);assert.equal(network,2);s.dispose();
});
test('wrong bytes fail closed to unmodified direct loader; later verified source retries',async()=>{
 let network=0,raw=0;const s=scene();const load=rig.createBuranByteLoader({request:async()=>new Response(++network===1?Buffer.from('bad'):source),crypto:webcrypto,createURL:b=>URL.createObjectURL(b),revokeURL:URL.revokeObjectURL});
 assert.equal(await load(s,url,async(u,blob)=>{assert.equal(u,url);assert.equal(blob,false);raw++;return 'direct'}),'direct');
 const ok=await load(s,url,async(u,blob)=>{assert.equal(blob,true);return (await(await fetch(u)).arrayBuffer()).byteLength});assert.equal(ok,source.length);assert.equal(raw,1);assert.equal(network,2);
});
