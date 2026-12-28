// Shared PBR texture library. Six atlas cells, stable per-instance selection,
// exact existing geometry, bounds, matrices and index LODs untouched.
module.exports=async function installStoneLibrary({urls,neutral=false,profile="pbr"}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(!neutral&&modernWorld?.index!==0)throw Error('Sakura only');
 const specs={basalt:[0,0],crag:[1,2],limestone:[3,5],peak:[4,4]}, names=['basalt','slate','granite','limestone','schist','lichen-granite'];
 const ts={};for(const key of ['albedo','normal','orm']){
   const t=new B.Texture(urls[key],s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 stone / '+key;
   t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;t.gammaSpace=key==='albedo';ts[key]=t;
 }
 await Promise.all(Object.values(ts).map(t=>new Promise((resolve,reject)=>{if(t.isReady())resolve();else{t.onLoadObservable.addOnce(resolve);setTimeout(()=>t.isReady()?resolve():reject(Error('stone atlas load '+t.name)),12000)}})));
 // Identity texture matrices mean MAINUV1 is the shared coord for the three maps.
 // A stable world-translation hash chooses between two cells per native instance.
 class TilePlugin extends B.MaterialPluginBase{
  constructor(mat,a,b){super(mat,'E2StoneTile',200,{},true,true);this.a=a;this.b=b;this._enable(true)}
  getClassName(){return 'E2StoneTile'}
  getUniforms(){return {ubo:[{name:'stoneCells',size:2,type:'vec2'}]}}
  bindForSubMesh(ubo){ubo.updateFloat2('stoneCells',this.a,this.b)}
  getCustomCode(type){if(type!=='vertex')return null;
   return {CUSTOM_VERTEX_MAIN_END:`
   #ifdef MAINUV1
    float stoneCell = stoneCells.x;
    #ifdef INSTANCES
      float stoneHash=fract(sin(dot(finalWorld[3].xz,vec2(0.12731,0.31117)))*43758.5453);
      stoneCell=mix(stoneCells.x,stoneCells.y,step(0.67,stoneHash));
    #endif
    vec2 stoneTile=vec2(mod(stoneCell,4.0),1.0-floor(stoneCell/4.0));
    vMainUV1=(stoneTile*256.0+vec2(8.5)+clamp(vMainUV1,0.0,1.0)*239.0)/vec2(1024.0,512.0);
   #endif`};}
 }
 const make=(key,a,b,alpha=1,mode='pbr')=>{
  if(mode!=='pbr'){
    const m=new B.StandardMaterial('E2 stone '+key,s);m.diffuseTexture=ts.albedo;
    m.diffuseColor=new B.Color3(.91,.94,.97);m.specularColor=new B.Color3(.025,.026,.028);m.specularPower=24;
    if(mode==='normal')m.bumpTexture=ts.normal;
    m.backFaceCulling=false;m.maxSimultaneousLights=2;m.alpha=alpha;
    if(alpha<1)m.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
    new TilePlugin(m,a,b);return m;
  }
  const m=new B.PBRMaterial('E2 stone '+key,s);m.albedoTexture=ts.albedo;m.bumpTexture=ts.normal;m.metallicTexture=ts.orm;
  m.metallic=1;m.roughness=1;m.useMetallnessFromMetallicTextureBlue=true;m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;m.useAmbientOcclusionFromMetallicTextureRed=true;
  m.albedoColor=new B.Color3(.84,.88,.95);m.ambientTextureStrength=.6;m.directIntensity=1;m.environmentIntensity=.55;m.specularIntensity=.7;m.backFaceCulling=false;m.maxSimultaneousLights=2;m.alpha=alpha;
  if(alpha<1)m.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
  new TilePlugin(m,a,b);return m;
 };
 if(neutral){window.engine2StoneNeutral={make,ts};return {maps:Object.values(ts).map(t=>({name:t.name,size:t.getSize(),gamma:t.gammaSpace})),names};}
 const originals=[],mats=[];
 for(const mesh of s.meshes.filter(m=>/^(classic \/ |canopy fade )(crag|peak|limestone|basalt)$/.test(m.name))){
   const key=mesh.name.split(' ').pop(),[a,b]=specs[key];
   if(!mesh.isVerticesDataPresent(B.VertexBuffer.UVKind))throw Error('rock UV missing '+mesh.name);
   const old=mesh.material;const mode=profile==='hybrid'?(['crag','peak'].includes(key)?'pbr':'lite'):profile;
   const mat=make(mesh.name,a,b,old.alpha,mode);
   originals.push({mesh,material:old,useVertexColors:mesh.useVertexColors});mesh.useVertexColors=false;mesh.material=mat;mats.push(mat);
 }
 if(originals.length<4)throw Error('native rock batches missing');
 await Promise.all(originals.filter(({mesh})=>mesh.isEnabled()&&mesh.thinInstanceCount).map(({mesh})=>mesh.material.forceCompilationAsync(mesh,{useInstances:true})));
 window.engine2StoneLibrary={restore(){for(const {mesh,material,useVertexColors} of originals){mesh.material=material;mesh.useVertexColors=useVertexColors}for(const mat of mats)mat.dispose(false,false);for(const t of Object.values(ts))t.dispose()},info:()=>originals.map(({mesh})=>({name:mesh.name,mat:mesh.material.name,ready:mesh.material.isReady(mesh,true),PBR:mesh.material instanceof B.PBRMaterial,thin:mesh.thinInstanceCount}))};
 return {profile,maps:Object.values(ts).map(t=>({name:t.name,size:t.getSize(),gamma:t.gammaSpace})),materials:window.engine2StoneLibrary.info(),specs};
};
