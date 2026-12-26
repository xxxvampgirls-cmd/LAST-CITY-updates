import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const code=process.env.AUDIT_CODE?pathToFileURL(resolve(process.env.AUDIT_CODE)+'/'):new URL('../arena/',import.meta.url);
const {createVerifiedHeroLoader,MAX_CACHE_BYTES}=await import(new URL('classic-match-hero-cache.mjs',code));
const {MATCH_HERO_ASSETS,MATCH_HERO_REVISION}=await import(new URL('classic-match-hero-manifest.mjs',code));
const path='classic-hero-mobile/oni.glb',url='https://game.test/arena/'+path+'?v=1';
const one=Buffer.from('verified-asset-1'),two=Buffer.from('verified-asset-2'),sha=b=>createHash('sha256').update(b).digest('hex'),entry=b=>[b.length,sha(b)];
function fixture(){
 const stores=new Map();let fetches=0,origin=one,fail=0,deny=false;
 const storage={async open(id){if(deny)throw Error('storage denied');if(!stores.has(id))stores.set(id,new Map());const map=stores.get(id);return {async match(key){return map.get(String(key))?.clone()},async put(key,response){map.set(String(key),response.clone())},async delete(key){return map.delete(String(key))}}},async keys(){return [...stores.keys()]},async delete(id){return stores.delete(id)}};
 const request=async p=>{assert.equal(String(p),url);fetches++;return fail?new Response('temporarily unavailable',{status:fail}):new Response(origin)};
 const render=async(p,isBlob)=>isBlob?Buffer.from(await (await fetch(p)).arrayBuffer()).toString():`direct:${p}`;
 const make=(m={[path]:entry(one)},revision='r1',extra={})=>createVerifiedHeroLoader({manifest:m,revision,base:'https://game.test/arena/classic-match-hero-cache.mjs',storage,crypto:webcrypto,request,...extra});
 return {make,render,stores,storage,set body(x){origin=x},set fail(x){fail=x},set deny(x){deny=x},get count(){return fetches}};
}
test('verified bytes survive a fresh loader instance without another request',async()=>{const f=fixture();assert.equal(await f.make()(path+'?v=1',f.render),one.toString());assert.equal(await f.make()(path+'?v=1',f.render),one.toString());assert.equal(f.count,1);});
test('new manifest identity requests new bytes and removes old private cache only',async()=>{const f=fixture();await f.storage.open('unrelated');await f.make()(path+'?v=1',f.render);f.body=two;assert.equal(await f.make({[path]:entry(two)},'r2')(path+'?v=1',f.render),two.toString());assert.equal(f.count,2);assert.equal(f.stores.size,2);assert.ok(f.stores.has('unrelated'));});
test('tampered saved bytes are discarded and fetched again',async()=>{const f=fixture();await f.make()(path+'?v=1',f.render);const [[,store]]=f.stores;const [key]=store.keys();store.set(key,new Response(two));assert.equal(await f.make()(path+'?v=1',f.render),one.toString());assert.equal(f.count,2);});
test('unexpected network bytes are never persisted; old direct loader remains available',async()=>{const f=fixture();f.body=two;assert.equal(await f.make()(path+'?v=1',f.render),'direct:'+path+'?v=1');assert.equal([...f.stores.values()][0].size,0);});
test('storage denial, nonmanifest path and overbudget manifest use direct loader',async()=>{const f=fixture();f.deny=true;assert.equal(await f.make()(path+'?v=1',f.render),'direct:'+path+'?v=1');assert.equal(await f.make()('other.glb',f.render),'direct:other.glb');f.deny=false;assert.equal(await f.make({[path]:[MAX_CACHE_BYTES+1,sha(one)]})(path+'?v=1',f.render),'direct:'+path+'?v=1');assert.equal(f.count,0);});
test('transient failed network request is not saved and next request works',async()=>{const f=fixture();f.fail=503;await assert.rejects(f.make()(path+'?v=1',f.render),/503/);assert.equal([...f.stores.values()][0].size,0);f.fail=0;assert.equal(await f.make()(path+'?v=1',f.render),one.toString());assert.equal(f.count,2);});
test('quota write failure still renders verified network bytes',async()=>{const f=fixture();const storage={...f.storage,async open(id){const c=await f.storage.open(id);return {...c,async put(){throw Error('quota')}}}};assert.equal(await f.make(undefined,'r1',{storage})(path+'?v=1',f.render),one.toString());assert.equal(f.count,1);});
test('all manifest sizes and SHA-256 exactly match existing GLB files',()=>{const root=process.env.AUDIT_ROOT||new URL('../arena/',import.meta.url).pathname;let bytes=0;const rows=Object.entries(MATCH_HERO_ASSETS);assert.equal(rows.length,10);for(const [p,[n,h]] of rows){const b=readFileSync(root+'/'+p);assert.equal(b.length,n,p+' size');assert.equal(sha(b),h,p+' SHA-256');assert.equal(b.subarray(0,4).toString(),'glTF');bytes+=n}assert.ok(bytes<=MAX_CACHE_BYTES);assert.equal(MATCH_HERO_REVISION,sha(Buffer.from(JSON.stringify(MATCH_HERO_ASSETS))).slice(0,24));});
test('unavailable digest preserves direct loading rather than losing the original model',async()=>{const f=fixture();const broken={subtle:{async digest(){throw Error('digest unavailable')}}};assert.equal(await f.make(undefined,'r1',{crypto:broken})(path+'?v=1',f.render),'direct:'+path+'?v=1');assert.equal([...f.stores.values()][0].size,0);});
test('failed asset import never writes a cache entry',async()=>{const f=fixture();await assert.rejects(f.make()(path+'?v=1',async()=>{throw Error('GLB importer rejected')}),/importer rejected/);assert.equal([...f.stores.values()][0].size,0);});
