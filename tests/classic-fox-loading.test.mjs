import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const archive = fileURLToPath(new URL('../arena/Cute-Pets-Wildlife-FREE-Sample-CC0.zip', import.meta.url));
const zip = readFileSync(archive);
const fox = execFileSync('unzip', ['-p', archive, 'GLB/animal_fox.glb']);
const range = 'bytes=538940-1046155';
const payload = zip.subarray(538940, 1046156);
const rangeResponse = (bytes = payload, contentRange = 'bytes 538940-1046155/4655836') =>
 new Response(bytes, {status:206, headers:{'content-range':contentRange}});
const full = () => new Response(zip);
const realFetch = globalThis.fetch;
const sentinel = new Error('captured complete model');
let n = 0;

async function verify(reply, expected, twice = false) {
 const {loadAnimatedFox} = await import('../arena/fox-prototype.mjs?test=' + ++n);
 const calls=[], urls=[];
 let captures=0;
 globalThis.fetch = async (url, init) => {
  assert.equal(url,'./Cute-Pets-Wildlife-FREE-Sample-CC0.zip');
  const header = new Headers(init?.headers).get('range');
  calls.push(header);
  return reply(header);
 };
 try {
  const B={SceneLoader:{async LoadAssetContainerAsync(_base,url){
   urls.push(url);
   assert.deepEqual(Buffer.from(await (await realFetch(url)).arrayBuffer()),fox);
   captures++;
   throw sentinel;
  }}};
  for(let i=0;i<(twice?2:1);i++){
   const scene={onDisposeObservable:{addOnce(){}}};
   await assert.rejects(loadAnimatedFox(B,scene),e=>e===sentinel);
  }
  assert.deepEqual(calls,expected);
  assert.equal(captures,twice?2:1);
 } finally {
  globalThis.fetch=realFetch;
  for(const url of urls)URL.revokeObjectURL(url);
 }
}

test('only the required 507216 bytes are requested; same model is reused across scenes', async () => {
 assert.equal(payload.length,507216);
 await verify(header=>header===range?rangeResponse():full(),[range],true);
});
test('range-ignorant host can return full archive in the same request', async () => verify(full,[range]));
test('invalid or corrupt range responses fall back to the original full archive', async () => {
 const corrupt=Buffer.from(payload); corrupt[507000]^=0x80;
 for(const bad of [()=>rangeResponse(payload,'bytes 538940-1046155/4655837'),
  ()=>rangeResponse(payload.subarray(0,-1)),()=>rangeResponse(corrupt),()=>new Response(null,{status:416}),
  ()=>{throw new Error('range network failure')}]) {
  await verify(header=>header===range?bad():full(),[range,null]);
 }
});
