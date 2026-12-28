module.exports=async function fortressMaterial({plans,url,emissiveURL}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(modernWorld?.index!==0)throw Error('Sakura only');
 const t=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 Sakura fortress trim';t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
 await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('trim texture unavailable')),15000)}});
 const em=new B.Texture(emissiveURL,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);em.name='E2 Sakura warm window mask';em.wrapU=em.wrapV=B.Texture.CLAMP_ADDRESSMODE;em.level=.06;
 await new Promise((res,rej)=>{if(em.isReady())res();else{em.onLoadObservable.addOnce(res);setTimeout(()=>em.isReady()?res():rej(Error('emission texture unavailable')),15000)}});
 const saved=[],materials=new Map(),stats=[];
 for(const m of s.meshes){
  const match=/^base:([01]):.* section ([0-4])$/.exec(m.name);
  if(!match||!m.material?.name.includes('kiln and plaster'))continue;
  const team=Number(match[1]),section=Number(match[2]),d=plans[team][section],p=m.getVerticesData(B.VertexBuffer.PositionKind),i=m.getIndices();
  if(!p||p.length!==d.positions.length||i.length!==d.indices.length)throw Error('geometry mismatch '+m.name);
  if(!p.every((v,k)=>Math.abs(v-d.positions[k])<.0001)||!i.every((v,k)=>v===d.indices[k]))throw Error('geometry mismatch '+m.name);
  const old=m.getVerticesData(B.VertexBuffer.UVKind);
  m.setVerticesData(B.VertexBuffer.UVKind,d.uvs,false,2);
  const oldNormal=m.getVerticesData(B.VertexBuffer.NormalKind),norm=Array.from(oldNormal),buckets=new Map();
  // Smooth only the continuous roof curvature, never stone, gold or sharp hips.
  for(let k=0;k<p.length/3;k++){if(d.uvs[k*2]>=.5||d.uvs[k*2+1]<=.5)continue;const key=[p[k*3],p[k*3+1],p[k*3+2]].map(v=>Math.round(v*10000)).join(':');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(k);}
  let smoothCount=0;
  for(const ids of buckets.values())for(const k of ids){let a=[0,0,0],base=oldNormal.slice(k*3,k*3+3);for(const j of ids){let n=oldNormal.slice(j*3,j*3+3);if(n.reduce((sum,v,i)=>sum+v*base[i],0)>.80)for(let z=0;z<3;z++)a[z]+=n[z];}let len=Math.hypot(...a);if(len>.1){for(let z=0;z<3;z++)norm[k*3+z]=a[z]/len;smoothCount++}}
  m.setVerticesData(B.VertexBuffer.NormalKind,norm,false,3);
  if(!materials.has(m.material))materials.set(m.material,{diffuse:m.material.diffuseTexture,emissive:m.material.emissiveTexture});
  m.material.diffuseTexture=t;m.material.emissiveTexture=em;
  saved.push({m,old,oldNormal});stats.push({smoothCount,windowVertices:d.uvs.filter((v,k)=>k%2===0&&v===.94).length,name:m.name,vertices:p.length/3,triangles:i.length/3,enabled:m.isEnabled(),material:m.material.name});
 }
 if(saved.length!==10||materials.size!==2||!['base:0:','base:1:'].every(k=>stats.filter(m=>m.name.startsWith(k)).length===5))throw Error('expected both original fortress geometries: '+JSON.stringify(stats));
 await Promise.all(saved.map(({m})=>m.material.forceCompilationAsync(m)));
 window.engine2Fortress={updateSky(){const n=window.ClassicDayNight.sample(time,classicHUD.dayNight||'dynamic').audioNight||0;em.level=.06+.70*n;return {night:n,emission:em.level}},restore(){for(const [m,old] of materials){m.diffuseTexture=old.diffuse;m.emissiveTexture=old.emissive;}for(const {m,old,oldNormal} of saved){m.setVerticesData(B.VertexBuffer.NormalKind,oldNormal,false,3);old?m.setVerticesData(B.VertexBuffer.UVKind,old,false,2):m.removeVerticesData(B.VertexBuffer.UVKind);}t.dispose();em.dispose()}};
 window.engine2Fortress.updateSky();
 return {stats,sharedTexture:t.getSize(),emissionTexture:em.getSize(),materials:materials.size,positionsChanged:0,indicesChanged:0};
};
