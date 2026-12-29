const fs=require('node:fs'),assert=require('node:assert/strict');
function verify(data){
 const {frames,errors}=data;assert.deepEqual(errors,[]);assert.ok(frames.length>=4&&frames.length%2===0);
 const results=[];
 for(let i=0;i<frames.length;i+=2){
  const [a,b]=frames.slice(i,i+2);for(const key of ['time','eye','score','gold','state','sourceMeshes'])assert.deepEqual(a[key],b[key],key);
  assert.equal(a.rigs,10);assert.equal(b.rigs,10);assert.equal(a.clip.active,false);
  assert.equal(b.clip.active,b.camera===0);
  const color=f=>f.rows.filter(r=>r.pass!=='target:sun_shadowMap').map(r=>[r.meshUid,r.pass,r.calls,r.indices,r.mesh]).sort();
  const exact=JSON.stringify(color(a))===JSON.stringify(color(b));
  if(b.clip.active)assert.ok(exact,'active clip changes only shadow pass');
  else assert.deepEqual(color(a).filter(r=>!r[4].startsWith('final04-fx-')),color(b).filter(r=>!r[4].startsWith('final04-fx-')),'only independent live monster FX may vary with clip off');
  const shadow=f=>f.rows.filter(r=>r.pass==='target:sun_shadowMap').reduce((s,r)=>s+r.indices,0)/(f.totals.length*3);
  assert.equal(shadow(a)-shadow(b),b.clip.removedTriangles);
  for(const f of [a,b])for(const t of f.totals){assert.equal(t.calls,t.engineCalls);assert.ok(Math.abs(t.indices-t.activeIndices)<=60);}
  results.push({label:a.label,clip:b.clip,nonshadowExact:exact,shadowBefore:shadow(a),shadowAfter:shadow(b)});
 }
 assert.ok(results.some(r=>r.clip.active&&r.clip.removedTriangles>0));return results;
}
if(require.main===module)console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))),null,2));
module.exports={verify};
