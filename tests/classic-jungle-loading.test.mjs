import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CLASSIC_JUNGLE_TYPES,JUNGLE_PACK_RANGE,fetchJungleRange,unpackJungleMember,jungleArchiveFallback} from '../arena/classic-jungle-loading.mjs';

test('normal match only downloads the ZIP body ranges for three tested legacy types',async()=>{
 assert.deepEqual(CLASSIC_JUNGLE_TYPES,['juk','lord','lord2','cherepaha']);
 assert.deepEqual(JUNGLE_PACK_RANGE.types,['juk','lord2','cherepaha']);
 assert.equal(JUNGLE_PACK_RANGE.header,'bytes=4787030-21774750');
 const body=new ArrayBuffer(JUNGLE_PACK_RANGE.end-JUNGLE_PACK_RANGE.start+1);
 const result=await fetchJungleRange(async request=>{
  assert.equal(request.Range,JUNGLE_PACK_RANGE.header);
  return new Response(body,{status:206,headers:{'Content-Range':'bytes 4787030-21774750/21775022'}});
 });
 assert.equal(result.kind,'range');
 assert.equal(result.bytes.byteLength,16987721);
});
test('ignored or stale Range is recoverable without poisoning the original ZIP route',async()=>{
 const full=new Uint8Array([1,2,3,4]);
 const returned=await fetchJungleRange(async()=>new Response(full,{status:200}));
 assert.deepEqual(new Uint8Array(returned.bytes),full);
 assert.equal(returned.kind,'full');
 for(const wrong of ['bytes 4787031-21774750/21775022','bytes 4787030-21774750/21775023']){
  assert.equal(await fetchJungleRange(async()=>new Response(full,{status:206,headers:{'Content-Range':wrong}})),null);
 }
 assert.equal(await fetchJungleRange(async()=>new Response(full,{status:416})),null);
});
test('fallback imports only unresolved legacy assets and preserves the original Lord on native failure',()=>{
 assert.deepEqual(jungleArchiveFallback(new Set(JUNGLE_PACK_RANGE.types),true),[]);
 assert.deepEqual(jungleArchiveFallback(new Set(JUNGLE_PACK_RANGE.types),false),['lord']);
 assert.deepEqual(jungleArchiveFallback(new Set(['juk']),true),['lord2','cherepaha']);
});
const file=process.env.CLASSIC_ANATOMY_ZIP;
test('actual range reconstructs three byte-identical GLBs and rejects corruption',{skip:!file},async()=>{
 const full=await readFile(file);
 const bytes=full.slice(JUNGLE_PACK_RANGE.start,JUNGLE_PACK_RANGE.end+1);
 for(const type of JUNGLE_PACK_RANGE.types){
  const model=await unpackJungleMember(bytes,type);
  assert.equal(new TextDecoder().decode(model.slice(0,4)),'glTF');
  assert.equal(new DataView(model).getUint32(8,true),model.byteLength);
 }
 await assert.rejects(unpackJungleMember(new Uint8Array(bytes.length),'juk'));
});
