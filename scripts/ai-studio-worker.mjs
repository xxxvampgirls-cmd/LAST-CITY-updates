// Offline adapters to the existing PR 222 tools. No native boot or runtime writes.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isMainThread,Worker} from 'node:worker_threads';
if(isMainThread){
  // Runner keeps stdin open. If it dies during synchronous mesh work, stop the worker.
  const child=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2)});
  process.stdin.on('end',()=>process.exit(75));
  process.stdin.resume();
  child.on('exit',code=>process.exit(code));
}else{
  await execute();
}
async function execute(){
const [root,role]=process.argv.slice(2);
const task=JSON.parse(readFileSync('task.json','utf8'));
assert.equal(task.role,role);
const lab=file=>import(pathToFileURL(join(root,'tests/engine2-near-art',file)));
const save=(file,data)=>writeFileSync(file,data,{flag:'wx'});
const rows=[];
if(role==='ENGINE'){
  const {sources,convert,parse}=createRequire(import.meta.url)(join(root,'scripts/sakura-pigments.cjs'));
  for(const file of Object.keys(sources)){
    const src=readFileSync(join(root,'arena/assets/world',file));
    const {output,report}=convert(file,src);
    const [a,old]=parse(src),[b,bin]=parse(output);
    const color=new Set();
    for(const mesh of b.meshes)for(const p of mesh.primitives){
      const attr=b.accessors[p.attributes.COLOR_0];
      assert(attr.normalized&&attr.type==='VEC4'&&attr.componentType===5123);
      color.add(attr.bufferView);
    }
    const view=(bytes,v)=>bytes.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
    for(const [i,v] of a.bufferViews.entries())if(!color.has(i))
      assert.deepEqual(view(old,v),view(bin,b.bufferViews[i]));
    assert(report.maxError255<.01&&output.length<src.length);
    const name=file.replace('/','-');
    save(name,output);
    rows.push({...report,file:name});
  }
}else{
  // This existing fixture takes arena as argv[2] and is inert when imported.
  process.argv[2]=join(root,'arena');
  const {valley,recipes}=await lab('sakura-architecture.test.mjs');
  const {reviewGLB}=await lab('sakura-review-glb.mjs');
  if(role==='WORLD'){
    const {precinct,approach}=await lab('sakura-recipes.mjs');
    const {WEST_GARDEN_DOORS}=await lab('western-precinct-garden.mjs');
    const sites=approach(WEST_GARDEN_DOORS.map(d=>d.landing),48);
    const {crossingKit}=await lab('sakura-crossing-kit.mjs');
    const {materials}=await lab('sakura-architecture.mjs');
    const atlas=materials(721,.42);
    for(const [i,seed] of task.seeds.entries()){
      const m=precinct({seed,sites,height:valley.height,budget:task.budget,
        allow:(x,y,r)=>Math.abs(valley.bank(x,y))>95+r&&WEST_GARDEN_DOORS.every(d=>
          Math.hypot(d.anchor.x-x,d.anchor.y-y)>d.radius+r)});
      const triangles=m.mesh.indices.length/3;
      assert(triangles>0&&triangles<=task.budget&&m.accepted.length>0);
      const file='garden-'+seed+'.glb';
      save(file,reviewGLB(m));
      const bridge=valley.bridges[i],levels=[];
      const allow=(x,z,r,kind)=>x>r&&z>r&&x<valley.S-r&&z<valley.S-r&&
        (kind==='bridge'||!valley.bridges.some(b=>Math.abs((x-b.x)*b.c+(z-b.y)*b.s)<86+r&&
         Math.abs((x-b.x)*b.s-(z-b.y)*b.c)<32+r));
      for(const lod of [0,1]){
        const model=crossingKit(valley,bridge,seed,{allow,lod,budget:task.budget});
        const meta=model.accepted[0],name='crossing-'+seed+'-L'+lod+'.glb';
        assert(meta.roots.length>=3);
        if(lod)assert.deepEqual(meta.roots,levels[0].roots);
        const bytes=reviewGLB({...model,name,texture:atlas});
        save(name,bytes);
        levels.push({...meta,file:name,bytes:bytes.length});
      }
      assert(levels[1].triangles<levels[0].triangles);
      rows.push({file,seed,triangles,accepted:m.accepted.length,rejected:m.rejected,levels});
    }
  }else if(role==='ARCHITECT'){
    const {build}=await lab('sakura-architecture-build.mjs');
    const specs=recipes.map((r,i)=>({...r,seed:task.seeds[i]}));
    const models=build('models',specs,{height:valley.height,allow:(x,z,r)=>Math.abs(valley.bank(x,z))>r+65});
    for(const m of models){
      const triangles=Object.values(m.counts).reduce((s,t)=>s+t,0);
      assert(m.hero===48&&m.wall>52&&m.floor>m.high&&triangles>0&&triangles<=6500);
      rows.push({...m,file:'models/'+m.file,triangles});
    }
  }else{
    assert.equal(role,'QA');
    const {architecture}=await lab('sakura-architecture.mjs');
    for(const [i,r] of recipes.entries()){
      const spec={...r,seed:task.seeds[i],yaw:(i+1)*Math.PI/4,height:valley.height,allow:()=>true};
      const m=architecture(spec),{positions:p,indices:ix,uvs,colors}=m.mesh;
      const info=m.accepted[0];
      assert.equal(info.hero,48);
      assert.equal(uvs.length*3,p.length*2);
      assert.equal(colors.length*3,p.length*4);
      assert([...uvs,...colors].every(n=>n>=0&&n<=1));
      assert(ix.length%3===0&&ix.length/3<=6500);
      for(let k=0;k<p.length;k+=3)
        assert(Math.hypot(p[k]-spec.x,p[k+2]-spec.z)<=info.radius+.0001);
      const glb=reviewGLB(m);
      const end=20+glb.readUInt32LE(12);
      const doc=JSON.parse(glb.toString('utf8',20,end));
      const view=doc.bufferViews[1];
      assert.equal(view.byteLength,p.length*4);
      const normals=glb.subarray(end+8+view.byteOffset,end+8+view.byteOffset+view.byteLength);
      for(let k=0;k<normals.length;k+=12)
        assert(Math.abs(Math.hypot(...[0,4,8].map(d=>normals.readFloatLE(k+d)))-1)<1e-5);
      assert.throws(()=>architecture({...spec,budget:1}),/budget/);
      assert.throws(()=>architecture({...spec,allow:()=>false}),/occupied/);
      assert.throws(()=>architecture({...spec,height:x=>x}),/slope/);
      rows.push({kind:r.kind,seed:spec.seed,triangles:ix.length/3,normals:p.length/3,negativeCases:3});
    }
  }
}
assert(rows.length);
save('result.json',JSON.stringify({role,rows},null,2));
console.log(role,rows.length,'technical checks passed');
}
