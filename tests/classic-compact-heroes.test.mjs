import test from 'node:test';
import assert from 'node:assert/strict';
import {heroLoadFiles,loadClassicHeroAsset} from '../arena/classic-compact-heroes.mjs';

test('all nine mobile battle models prefer their compact copies; desktop uses originals',()=>{
 const files=['mayk','magnific_image-to-3d_WD4HkERcXe','voron','iskra','oni','zhbec','nexia','magnific_image-to-3d_lJQ0Xsfgv9','krayn'];
 for(const file of files) {
   assert.deepEqual(heroLoadFiles(file,true),['classic-hero-mobile/'+file+'.glb?v=1',file+'.glb']);
   assert.deepEqual(heroLoadFiles(file,false),[file+'.glb']);
 }
 assert.deepEqual(heroLoadFiles('sakura-native',true),['sakura-native.glb']);
});
test('missing or corrupt compact asset falls through to its unchanged original',async()=>{
 const observed=[], original={id:'original'};
 const result=await loadClassicHeroAsset('mayk',true,async path=>{
   observed.push(path);
   if(path.includes('/'))throw new Error('not available');
   return original;
 });
 assert.equal(result,original);
 assert.deepEqual(observed,heroLoadFiles('mayk',true));
});
test('compact success is not fetched again and total failure remains visible',async()=>{
 const observed=[],compact={id:'compact'};
 assert.equal(await loadClassicHeroAsset('oni',true,async path=>{observed.push(path);return compact}),compact);
 assert.deepEqual(observed,['classic-hero-mobile/oni.glb?v=1']);
 const reason=new Error('original unavailable');
 await assert.rejects(loadClassicHeroAsset('oni',true,async()=>{throw reason}),e=>e===reason);
});
