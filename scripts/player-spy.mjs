import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const sha=data=>createHash('sha256').update(data).digest('hex')
const hex=(x,n)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x)
export function pin(c,commit,tree){
  assert.deepEqual(Object.keys(c).sort(),'commit map seed sources tree url version'.split(' '))
  assert(hex(commit,40)&&hex(tree,40)&&commit===c.commit&&tree===c.tree,'DOT identity mismatch')
  const u=new URL(c.url)
  assert(/^https:\/\/[a-f0-9]{8}\.last-city-classic\.pages\.dev\//.test(c.url)&&!u.hash&&u.href===c.url)
  assert(typeof c.map==='string'&&c.map&&typeof c.version==='string'&&c.version&&Number.isSafeInteger(c.seed)&&c.seed>0&&c.seed<2147483647)
  assert(Object.hasOwn(c.sources,u.pathname+u.search),'entry missing')
  for(const [path,row] of Object.entries(c.sources)){
    const v=new URL(path,u)
    const scoped=v.origin===u.origin?v.pathname+v.search===path:v.protocol==='https:'&&!v.username&&!v.password&&!v.hash&&v.href===path
    assert(scoped&&hex(row.sha256,64)&&Number.isSafeInteger(row.bytes)&&row.bytes>0)
  }
}
export function verify(c,rows,final=true){
  const missing=new Set(Object.keys(c.sources))
  for(const {path,bytes,sha256} of rows){
    const expected=c.sources[path]
    assert(expected&&expected.bytes===bytes&&expected.sha256===sha256,'unexpected or changed source '+path)
    missing.delete(path)
  }
  if(final)assert(!missing.size,'missing responses '+[...missing].join(','))
}
export function issue({map,site,subject,rule}){
  const fields=[map,site,subject,rule]
  assert(fields.every(x=>typeof x==='string'&&x.trim()))
  return JSON.stringify(fields)
}
export function observe(ledger,key,id,row,commit){
  assert(id&&row.run&&hex(row.digest,64)&&hex(commit,40)&&row.commit===commit)
  const entry=ledger.get(key)??{id,observations:[]}
  assert.equal(entry.id,id,'alias conflict')
  if(entry.observations.some(x=>x.commit===commit&&x.run===row.run&&x.digest===row.digest))return false
  entry.observations.push(row)
  ledger.set(key,entry)
  return true
}
export function matched(a,b,before,after){
  for(const [rec,data] of [[a,before],[b,after]]){
    assert(rec.native===true&&rec.run&&hex(rec.commit,40)&&data?.length&&sha(data)===rec.sha256&&!rec.acceptedBy)
    for(const key of 'phase camera site settings seed resolution inputs map time'.split(' '))assert(rec.ctx[key]!=null)
  }
  assert(a.commit!==b.commit&&a.run!==b.run)
  assert.deepEqual(a.ctx,b.ctx)
  return 'PENDING_INDEPENDENT_REVIEW'
}
// Self-contained for evaluation inside Classic.
export function plan(api,player,radius,size,sites){
  const points=sites.slice()
  for(let x=75;x<size;x+=150)for(let y=75;y<size;y+=150)points.push({x,y,id:'grid-'+x+'-'+y})
  return points.map(({x,y,id})=>{
    const row={id,x,y,status:'unreachable'}
    if(!api.free(x,y,radius))return row
    row.status='missed'
    let prev=player
    const path=api.direct(prev,{x,y},radius)?[{x,y}]:api.route(prev,{x,y},radius)
    if(!Array.isArray(path)||!path.length)return row
    for(const p of path){
      if(!Number.isFinite(p.x+p.y)||!api.free(p.x,p.y,radius)||!api.direct(prev,p,radius))return row
      prev=p
    }
    if(Math.hypot(prev.x-x,prev.y-y)<1)row.status='reachable'
    return row
  })
}
