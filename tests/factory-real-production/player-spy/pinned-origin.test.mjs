import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {pin,verify,sha} from './player-spy.mjs'
import {classify,pinnedReader} from './pinned-origin.mjs'
const c=JSON.parse(readFileSync('manifest.json')),blobs=JSON.parse(readFileSync('route-blobs.json'));
test('all 396 prior native tuples classify exactly, no experimental overrides or metadata capture',()=>{
 pin(c,c.commit,c.tree);assert.equal(Object.keys(c.sources).length,396);assert.equal(Object.keys(blobs).length,394)
 for(const key of Object.keys(c.sources))assert.equal(classify(c,blobs,new URL(key,c.url).href).kind,key.startsWith('/')?'local':'external',key)
 assert.ok(!c.url.includes('terrainPrebakeCapture'));assert.ok(!c.url.includes('phoneShaderOwners'));assert.ok(!c.url.includes('centralTowerGarden'));verify(c,Object.entries(c.sources).map(([path,v])=>({path,...v})),true);
})
test('media and unknown route never open; manifest cannot opt in music; unknown query blocked',()=>{
 const origin=new URL(c.url).origin,media=origin+'/dance_free.mp3?v=menu1760',m={...c,sources:{...c.sources,'/dance_free.mp3?v=menu1760':{bytes:100,sha256:'a'.repeat(64)} }};
 for(const url of [media,origin+'/song%2Emp3',origin+'/a.ogg?x=1','https://unapproved.invalid/song.wav'])assert.equal(classify(m,blobs,url).kind,'media')
 for(const url of [origin+'/missing.js',origin+'/classic-world.mjs?unexpected=1','https://example.com/cdn.js','https://cdn.jsdelivr.net/npm/babylonjs@latest/babylon.js'])assert.equal(classify(c,blobs,url).kind,'unknown')
 assert.throws(()=>verify(c,[{path:'/missing.js',bytes:10,sha256:'a'.repeat(64)}],false))
})
test('pinned git body reads exact committed blob not dirty worktree; reject tree,path and digest drift',()=>{
 const dir=mkdtempSync(join(tmpdir(),'spy-pinned-test-'));
 try{
  const git=(...a)=>execFileSync('git',a,{cwd:dir,stdio:['ignore','pipe','ignore']}).toString().trim()
  git('init');mkdirSync(join(dir,'arena'));writeFileSync(join(dir,'arena','index.html'),'abc');git('add','arena/index.html');git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','fixture');
  const commit=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),bodyBlob=git('rev-parse','HEAD:arena/index.html'),url='https://1234abcd.last-city-classic.pages.dev/index.html?fixture=1',p='/index.html?fixture=1',cfg={commit,tree,url,sources:{[p]:{bytes:3,sha256:sha('abc')}}},routeBlobs={[p]:bodyBlob},r=classify(cfg,routeBlobs,url);
  writeFileSync(join(dir,'arena','index.html'),'malicious dirty worktree')
  assert.equal(pinnedReader(cfg,routeBlobs,dir).read(r).toString(),'abc')
  assert.throws(()=>pinnedReader({...cfg,tree:'0'.repeat(40)},routeBlobs,dir),/tree mismatch/)
  assert.throws(()=>pinnedReader(cfg,{[p]:'1'.repeat(40)},dir).read(r),/path\/blob mismatch/)
  assert.throws(()=>pinnedReader({...cfg,sources:{[p]:{bytes:3,sha256:sha('bad')}}},routeBlobs,dir).read(r),/manifest SHA/)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
