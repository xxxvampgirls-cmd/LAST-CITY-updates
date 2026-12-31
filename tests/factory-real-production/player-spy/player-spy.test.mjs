import test from 'node:test'
import assert from 'node:assert/strict'
import {pin,verify,issue,observe,matched,plan,sha} from './player-spy.mjs'
const config={commit:'a'.repeat(40),tree:'b'.repeat(40),url:'https://1234abcd.last-city-classic.pages.dev/',version:'046.11.3',map:'Sakura',seed:15,sources:{'/':{bytes:3,sha256:sha('abc')}}}
test('identity, flags and overrides',()=>{
  pin(config,config.commit,config.tree)
  for(const change of [{commit:config.tree},{tree:config.commit},{overrides:true},{url:'https://last-city-classic.pages.dev/?v=3'}])
    assert.throws(()=>pin({...config,...change},config.commit,config.tree))
})
test('missing, duplicate mismatch and wrong bytes',()=>{
  const row={path:'/',bytes:3,sha256:sha('abc')}
  verify(config,[row])
  for(const rows of [[],[row,{...row,sha256:sha('bad')}],[{...row,bytes:4}]])
    assert.throws(()=>verify(config,rows))
})
test('canonical issue, dedup and stale evidence',()=>{
  const site={map:'Sakura',site:'bridge',subject:'arch',rule:'contact'}
  const key=issue(site), ledger=new Map()
  const row={commit:config.commit,run:'a',digest:sha('a')}
  assert.equal(key,issue({...site,camera:1,phase:'night'}))
  assert.ok(observe(ledger,key,'SGF-ROCK-ARCH-03',row,config.commit))
  assert.equal(observe(ledger,key,'SGF-ROCK-ARCH-03',row,config.commit),false)
  assert.throws(()=>observe(ledger,key,'other',row,config.commit))
  assert.throws(()=>observe(ledger,key,'SGF-ROCK-ARCH-03',row,config.tree))
})
test('matched proof is never acceptance',()=>{
  const ctx={phase:'day',camera:{mode:1},site:'A',settings:'Ultra',seed:3,resolution:[640,480],inputs:['move'],map:'Sakura',time:20}
  const a={ctx,commit:config.commit,run:'x',sha256:sha('a'),native:true}
  const b={...a,commit:config.tree,run:'y',sha256:sha('b')}
  assert.equal(matched(a,b,'a','b'),'PENDING_INDEPENDENT_REVIEW')
  for(const change of [{camera:{}},{phase:'night'}])assert.throws(()=>matched(a,{...b,ctx:{...ctx,...change}},'a','b'))
  assert.throws(()=>matched(a,b,'a'))
  assert.throws(()=>matched(a,{...b,acceptedBy:'developer'},'a','b'))
})
test('a legal endpoint with an illegal segment stays missed',()=>{
  const player={x:10,y:10}
  const api={free:(x,y,r)=>r===14&&x<280,direct:(a,b,r)=>r===14&&b.y<200,route:(a,b)=>[b]}
  const rows=plan(api,player,14,300,[{id:'wall',x:299,y:50}])
  assert.deepEqual(rows.map(r=>r.status).sort(),['missed','missed','reachable','reachable','unreachable'])
})
test('entry preflight permits deferred assets, final gate requires exact CDN bytes',()=>{
  const cdn='https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js'
  const manifest={...config,sources:{...config.sources,[cdn]:{bytes:2,sha256:sha('js')}}}
  pin(manifest,config.commit,config.tree)
  const rows=[{path:'/',...config.sources['/']}]
  verify(manifest,rows,false)
  assert.throws(()=>verify(manifest,rows))
  verify(manifest,[...rows,{path:cdn,...manifest.sources[cdn]}])
  assert.throws(()=>verify(manifest,[...rows,{path:cdn,bytes:2,sha256:sha('xx')}],false))
})
