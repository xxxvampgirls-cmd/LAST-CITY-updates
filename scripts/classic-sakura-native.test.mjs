import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
const prepare=async (suffix,strategies)=>{
 const requested=[], assets=[];
 global.fetch=async url=>{
  requested.push(String(url));
  const optimized=/sakura-marrow-mobile/.test(String(url));
  if(optimized&&strategies.httpFailure)return new Response(null,{status:503});
  return new Response(gzipSync(Buffer.from(optimized?'new':'old')));
 };
 const {loadClassicSakura}=await import('../arena/classic-native-hero.mjs?test='+suffix);
 const B={
  MeshoptCompression:{Configuration:{decoder:{url:''}}},
  KhronosTextureContainer2:{URLConfig:{}},
  SceneLoader:{LoadAssetContainerAsync:async (_,url,scene)=> {
   const key=await (await nativeFetch(url)).text(); assets.push([key,scene]);
   if(key==='new'&&strategies.decodeFailure)throw new Error('KTX2 unavailable');
   return {animationGroups:[{name:key==='new'?'Sword slash':'Attack01',targetedAnimations:[]}]};
  }}
 };
 return {requested,assets,loadClassicSakura,B};
};
const nativeFetch=global.fetch;
test('loads the mobile artifact once, with separate lobby and match containers',async()=>{
 const t=await prepare('a',{});
 const [l,m]=await Promise.all(['lobby','match'].map(s=>t.loadClassicSakura(t.B,s)));
 assert.equal(t.requested.length,1);
 assert.match(t.requested[0],/sakura-marrow-mobile\.glb\.gz/);
 assert.equal(l.animationGroups[0].name,'Attack01');assert.equal(m.animationGroups[0].name,'Attack01');
 assert.notEqual(l,m);
 assert.match(t.B.MeshoptCompression.Configuration.decoder.url,/classic-codecs\/meshopt_decoder\.js/);
 assert.match(t.B.KhronosTextureContainer2.URLConfig.jsDecoderModule,/classic-codecs\/babylon\.ktx2Decoder\.js/);
});
test('falls back to the original when KTX2 cannot decode',async()=>{
 const t=await prepare('b',{decodeFailure:true});
 const a=await t.loadClassicSakura(t.B,'match');
 assert.deepEqual(t.assets,[['new','match'],['old','match']]);assert.equal(a.animationGroups[0].name,'Attack01');
});
test('falls back when the model download fails',async()=>{
 const t=await prepare('c',{httpFailure:true});await t.loadClassicSakura(t.B,'match');
 assert.equal(t.requested.length,2);assert.deepEqual(t.assets,[['old','match']]);
});
