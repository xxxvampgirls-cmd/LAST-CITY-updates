// Isolated Sakura material experiment. Original artist pigments and indexed
// geometry remain intact, including thin-instance LOD indices.
module.exports=async function architecture({roofURL,woodURL}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(s.getEngine().isWebGPU||modernWorld?.index!==0)throw Error('WebGL Sakura lab only');
 const load=async (name,url)=>{const t=new B.Texture(url,s,false,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.name=name;t.gammaSpace=false;t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('texture '+name)),15000)}});return t};
 const [roof,wood]=await Promise.all([load('E2 neutral tile detail',roofURL),load('E2 neutral timber detail',woodURL)]);
 class Detail extends B.MaterialPluginBase{
  constructor(m){super(m,'ArchitectureDetail',190,{},true,true);this._enable(true)}
  getClassName(){return 'ArchitectureDetail'}
  getAttributes(a){a.push('e2Local')}
  getSamplers(a){a.push('e2Roof','e2Wood')}
  bindForSubMesh(ub){ub.setTexture('e2Roof',roof);ub.setTexture('e2Wood',wood)}
  getCustomCode(type){
   return type==='vertex'?{
    CUSTOM_VERTEX_DEFINITIONS:'attribute vec3 e2Local; varying vec3 e2P; varying vec3 e2N;',
    CUSTOM_VERTEX_MAIN_END:'e2P=e2Local; e2N=normal;'
   }:type==='fragment'?{
    CUSTOM_FRAGMENT_DEFINITIONS:'varying vec3 e2P; varying vec3 e2N; uniform sampler2D e2Roof; uniform sampler2D e2Wood;',
    CUSTOM_FRAGMENT_UPDATE_DIFFUSE:`
     vec3 n=normalize(e2N);
     vec3 c=baseColor.rgb;
     float lum=dot(c,vec3(.299,.587,.114));
     float cool=smoothstep(.015,.11,max(c.g,c.b)-c.r);
     float warm=smoothstep(.025,.14,c.r-c.b);
     float up=smoothstep(.27,.78,n.y);
     float roofMask=cool*up*(1.-smoothstep(.58,.75,lum));
     float woodMask=warm*(1.-smoothstep(.48,.78,lum))*(1.-roofMask);
     // Terra cotta / lacquer / stone pigment preserved; neutral high-pass texture only.
     vec2 roofA=vec2(e2P.x,e2P.z+e2P.y*.42)*vec2(2.8,2.4);
     vec2 roofB=vec2(e2P.z,e2P.x+e2P.y*.42)*vec2(2.8,2.4);
     float orient=smoothstep(.32,.68,abs(n.x)/(abs(n.x)+abs(n.z)+.001));
     vec3 r=mix(texture2D(e2Roof,roofA).rgb,texture2D(e2Roof,roofB).rgb,orient);
     vec2 wuv=vec2(mix(e2P.x,e2P.z,orient),e2P.y)*vec2(2.6,1.25);
     vec3 w=texture2D(e2Wood,wuv).rgb;
     float tone=1.+roofMask*((r.r-.5)*.78+(r.g-.5)*.35)+woodMask*((w.r-.5)*.62+(w.g-.5)*.25);
     baseColor.rgb*=clamp(tone,.72,1.17);
    `
   }:null
  }
 }
 const saved=[],clones=new Map(),stats=[];
 const names=/^classic \/ (house|merchant|inn|villa|forge|castle|shrine|gate|lantern)$/;
 for(const m of s.meshes.filter(m=>names.test(m.name))){
  const P=m.getVerticesData(B.VertexBuffer.PositionKind),I=m.getIndices(),C=m.getVerticesData(B.VertexBuffer.ColorKind);
  if(!P||!I||!C)throw Error('missing architecture '+m.name);
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<P.length;i++) {let k=i%3;lo[k]=Math.min(lo[k],P[i]);hi[k]=Math.max(hi[k],P[i])}
  const span=Math.max(hi[0]-lo[0],hi[2]-lo[2]);if(span<=0)throw Error('zero span');
  const data=Float32Array.from(P,(v,i)=>(v-lo[i%3])/span);
  m.setVerticesData('e2Local',data,false,3);
  const ghost=s.getMeshByName('canopy fade '+m.name.split(' / ')[1]);
  for(const mesh of [m,ghost].filter(Boolean)){
   const old=mesh.material;let mat=clones.get(old);
   if(!mat){mat=old.clone('E2 '+old.name);new Detail(mat);clones.set(old,mat)}
   saved.push({mesh,old});mesh.material=mat;
  }
  stats.push({name:m.name,vertices:m.getTotalVertices(),indices:m.getTotalIndices(),instances:m.thinInstanceCount,span,uvRemapping:'local surface projection'});
 }
 // shader readiness must be demonstrated, rather than silently falling back
 await Promise.all(saved.filter(({mesh})=>mesh.isEnabled()&&mesh.thinInstanceCount>0).map(({mesh})=>mesh.material.forceCompilationAsync(mesh,{useInstances:true})));
 window.engine2Architecture={restore(){for(const {mesh,old} of saved)mesh.material=old;for(const m of s.meshes.filter(m=>names.test(m.name)))m.removeVerticesData('e2Local');for(const mat of clones.values())mat.dispose(false,false);roof.dispose();wood.dispose();}};
 return{stats,materialVariants:clones.size,textures:[roof.getSize(),wood.getSize()],changedPositions:0,changedIndices:0};
};
