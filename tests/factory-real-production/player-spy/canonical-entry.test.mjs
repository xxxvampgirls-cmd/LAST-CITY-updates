import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import {pin} from './player-spy.mjs'
import {classify} from './pinned-origin.mjs'
const readJson=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
const manifest=readJson('./manifest.json'),blobs=readJson('./route-blobs.json'),provenance=readJson('./manifest-provenance.json')
const source=process.env.STUDIO_PINNED_REPO?execFileSync('git',['show',manifest.commit+':arena/index.html'],{cwd:process.env.STUDIO_PINNED_REPO,maxBuffer:2097152}):readFileSync(new URL('../../mobile-preview-source/index.candidate.html',import.meta.url));
assert.equal(createHash('sha256').update(source).digest('hex'),provenance.entryProof.sha256)
const bootstrap=source.toString('utf8').match(/<script>(\(\(\)=>\{const u=new URL\(location.href\),features=\{[^}]+\};for\(const \[k,v\] of Object.entries\(features\)\)if\(!u.searchParams.has\(k\)\)u.searchParams.set\(k,v\);history.replaceState\(history.state,'',u\);\}\)\(\);)<\/script>/)?.[1]
assert(bootstrap,'exact source canonical bootstrap missing')
function actual(url){let got=null;runInNewContext(bootstrap,{URL,location:{href:url},history:{state:null,replaceState(_state,_title,u){got=u.href}}});return got}
test('actual pinned history.replaceState yields exact canonical manifest URL and is idempotent',()=>{
 const original=new URL(manifest.url)
 assert.equal(provenance.canonicalDefaultsAdded.length,24)
 for(const [k,v] of provenance.canonicalDefaultsAdded){assert.equal(original.searchParams.get(k),v);original.searchParams.delete(k)}
 assert.notEqual(original.href,manifest.url)
 assert.equal(actual(original.href),manifest.url)
 assert.equal(actual(manifest.url),manifest.url)
 pin(manifest,manifest.commit,manifest.tree)
 const route=classify(manifest,blobs,manifest.url),entry=new URL(manifest.url).pathname+new URL(manifest.url).search
 assert.equal(route.kind,'local');assert.equal(route.path,entry);assert.equal(blobs[entry], '7ec21a7948733755956706f438a710865cec6042')
 assert.equal(manifest.sources[entry].sha256,provenance.entryProof.sha256)
 assert.equal(classify(manifest,blobs,original.href).kind,'unknown')
 assert.equal(classify(manifest,blobs,manifest.url+'&unapproved=1').kind,'unknown')
})
test('only canonical entry key changed; no source data acceptance loosened',()=>{
 const oldPath=new URL('./manifest.precanonical.json',import.meta.url)
 const newEntry=new URL(manifest.url).pathname+new URL(manifest.url).search
 assert.equal(Object.keys(manifest.sources).length,396);assert.equal(Object.keys(blobs).length,394)
 if(existsSync(oldPath)){
  const a=readJson('./manifest.precanonical.json'),oldBlobs=readJson('./route-blobs.precanonical.json'),oldEntry=new URL(a.url).pathname+new URL(a.url).search;
  assert.deepEqual(manifest.sources[newEntry],a.sources[oldEntry]);assert.equal(blobs[newEntry],oldBlobs[oldEntry])
  const drop=(o,k)=>Object.fromEntries(Object.entries(o).filter(([x])=>x!==k))
  assert.deepEqual(drop(manifest.sources,newEntry),drop(a.sources,oldEntry));assert.deepEqual(drop(blobs,newEntry),drop(oldBlobs,oldEntry))
 }
})
