// Optional LAB-046.10.2 loading hooks. Caller owns the loading boundary and trace.
export const lateOwners=Object.freeze([
  {name:'Sunstone',suffix:'Sunstone',vertex:'d547b501',fragment:'cead8832'},
  {name:'Buran_LOD1',suffix:'Buran_LOD1',vertex:'7c1175c3',fragment:'521ef36b'}
]);

// A new cache scope for each immutable revision/scene. Never share mutable scene objects.
export function coalesceRequests(fetchBytes){
  const inflight=new Map();
  return async function read(url,init){
    if(init!==undefined)return fetchBytes(url,init);
    const key=String(url);
    let pending=inflight.get(key);
    if(!pending){
      pending=Promise.resolve().then(()=>fetchBytes(url));
      inflight.set(key,pending);
    }
    try{
      const response=await pending;
      return response.clone();
    }finally{
      if(inflight.get(key)===pending)inflight.delete(key);
    }
  };
}

const matches=(mesh,trace)=>mesh.name.endsWith(trace.suffix)||
  (trace.name==='Sunstone'&&mesh.name.endsWith('jungle-Mesh_0')&&mesh.material?.name==='Sunstone');

export function prepareOwners({scene,engine,loading,signal,maxPrograms=12}){
  const entries=new Map(),finished=new Map();
  const gpu=!!engine.isWebGPU;
  const active=()=>!signal?.aborted&&!scene.isDisposed&&loading();
  function offer(mesh,{pass='color',lod=0,instances=false,signature,trace}={}){
    if(!active()||!mesh?.material||mesh.isDisposed?.()||mesh.getScene()!==scene||
       !Number.isInteger(lod)||lod<0||!['color','shadow'].includes(pass))return false;
    if(!mesh.getTotalVertices()||!signature)return false;
    if(trace&&(!lateOwners.includes(trace)||!matches(mesh,trace)))return false;
    const key=JSON.stringify([mesh.uniqueId,mesh.material.uniqueId,lod,pass,instances,signature]);
    if(entries.size+finished.size>=maxPrograms||entries.has(key)||finished.has(key))return false;
    entries.set(key,{mesh,material:mesh.material,pass,lod,instances,trace,signature});
    return true;
  }
  function created(root){
    if(!active()||gpu)return;
    for(const mesh of root.getChildMeshes()){
      const trace=lateOwners.find(x=>matches(mesh,x));
      if(trace)offer(mesh,{trace,lod:trace.name==='Buran_LOD1'?1:0,
        signature:trace.vertex+'/'+trace.fragment});
    }
  }
  let draining=false;
  async function drain({compileObserved,compileShadow}={}){
    if(draining)throw Error('already preparing');
    draining=true;
    try{
      for(const [key,item] of entries){
        if(!active())break;
        const {mesh,material,trace,pass,instances}=item;
        if(mesh.isDisposed?.()||mesh.material!==material){entries.delete(key);continue}
        if(trace&&!compileObserved||pass==='shadow'&&!compileShadow)continue;
        // Never toggle activeCamera, visibility, LOD, quality or shadow flags here.
        // The observed callback is the existing private, synchronous pass adapter.
        if(trace){
          const got=compileObserved(item);
          if(got?.then)throw Error('async pass switch forbidden');
          if(got?.vertex!==trace.vertex||got?.fragment!==trace.fragment)continue;
        }else if(pass==='shadow'){
          if(!await compileShadow(item))continue;
        }else await material.forceCompilationAsync(mesh,{useInstances:instances});
        if(!active()||mesh.isDisposed?.()||mesh.material!==material)break;
        entries.delete(key);finished.set(key,trace?.name||pass);
      }
      return {backend:gpu?'WebGPU':'WebGL',prepared:finished.size,pending:entries.size,
        missing:gpu?[]:lateOwners.filter(o=>![...finished.values()].includes(o.name)).map(o=>o.name)};
    }finally{draining=false}
  }
  const clear=()=>{entries.clear();finished.clear()};
  scene.onDisposeObservable.addOnce(clear);
  return {offer,created,drain,clear};
}
