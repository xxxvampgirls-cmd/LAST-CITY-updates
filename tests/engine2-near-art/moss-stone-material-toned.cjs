module.exports=async function mossMaterial({url,blend=true,neutral=false}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(!neutral&&modernWorld?.index!==0)throw Error('Sakura only');
 if(blend&&s.getEngine().webGLVersion!==2)throw Error('moss texture blend prototype WebGL2 only');
 const tex=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);tex.name='E2 stone and moss albedo atlas';tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=4;
 await new Promise((ok,no)=>{if(tex.isReady())ok();else{tex.onLoadObservable.addOnce(ok);setTimeout(()=>tex.isReady()?ok():no(Error('stone atlas timeout')),15000)}});
 const specs={basalt:[0,0],crag:[1,2],limestone:[3,5],peak:[4,4]};
 class TileMoss extends B.MaterialPluginBase{
  constructor(m,a,b){super(m,'E2TileMoss'+(blend?'Blend':'Tint'),200,{},true,true);this.a=a;this.b=b;this._enable(true)}
  getClassName(){return 'E2TileMoss'+(blend?'Blend':'Tint')}
  getUniforms(){return {ubo:[{name:'e2StoneCells',size:2,type:'vec2'}]}}
  bindForSubMesh(ubo){ubo.updateFloat2('e2StoneCells',this.a,this.b)}
  getCustomCode(type){
   if(type==='vertex')return {CUSTOM_VERTEX_MAIN_END:`
#ifdef MAINUV1
 float e2Cell=e2StoneCells.x;
 #ifdef INSTANCES
 float h=fract(sin(dot(finalWorld[3].xz,vec2(.12731,.31117)))*43758.5453);
 e2Cell=mix(e2StoneCells.x,e2StoneCells.y,step(.67,h));
 #endif
 vec2 e2Tile=vec2(mod(e2Cell,4.0),1.0-floor(e2Cell/4.0));
 vMainUV1=(e2Tile*256.0+vec2(8.5)+clamp(vMainUV1,0.0,1.0)*239.0)/vec2(1024.0,512.0);
#endif`};
   if(type==='fragment'&&blend)return {CUSTOM_FRAGMENT_UPDATE_DIFFUSE:`
#if defined(VERTEXCOLOR) && defined(MAINUV1) && defined(DIFFUSE)
 float e2Moss=smoothstep(.035,.27,vColor.g-vColor.r);
 float e2Near=1.0-smoothstep(145.0,520.0,length(vPositionW-vEyePosition.xyz));
 if(e2Moss*e2Near>.018){
  vec2 cellUV=fract(vMainUV1*vec2(4.0,2.0));
  vec2 mossUV=(vec2(2.0,0.0)+cellUV)/vec2(4.0,2.0);
  vec3 moss=textureGrad(diffuseSampler,mossUV,dFdx(vMainUV1),dFdy(vMainUV1)).rgb;
  baseColor.rgb=mix(baseColor.rgb,moss*vColor.g,e2Moss*e2Near*.76);
 }
#endif`};
   return null;
  }
 }
 function make(key,name,alpha=1){const m=new B.StandardMaterial(name,s);m.diffuseTexture=tex;m.diffuseColor=key==='limestone'?new B.Color3(.77,.82,.84):new B.Color3(.90,.93,.94);m.specularColor=new B.Color3(.023,.025,.026);m.specularPower=24;m.backFaceCulling=false;m.maxSimultaneousLights=2;m.alpha=alpha;if(alpha<1)m.transparencyMode=B.Material.MATERIAL_ALPHABLEND;const [a,b]=specs[key];new TileMoss(m,a,b);return m}
 if(neutral){window.engine2MossNeutral={make,tex};return {size:tex.getSize(),blend};}
 const orig=[],mats=[];
 for(const mesh of s.meshes.filter(m=>/^(classic \/ |canopy fade )(crag|peak|limestone|basalt)$/.test(m.name))){const key=mesh.name.split(' ').pop(),old=mesh.material;const mat=make(key,'E2 moss '+mesh.name,old.alpha);orig.push({mesh,material:old,useVertexColors:mesh.useVertexColors});mesh.useVertexColors=true;mesh.material=mat;mats.push(mat);}
 if(orig.length<4)throw Error('moss rock batches missing');
 await Promise.all(orig.filter(({mesh})=>mesh.isEnabled()&&mesh.thinInstanceCount).map(({mesh})=>mesh.material.forceCompilationAsync(mesh,{useInstances:true})));
 window.engine2MossMaterial={restore(){for(const o of orig){o.mesh.material=o.material;o.mesh.useVertexColors=o.useVertexColors}for(const m of mats)m.dispose(false,false);tex.dispose()}};
 return {blend,size:tex.getSize(),meshCount:orig.length,ready:orig.filter(o=>o.mesh.isEnabled()&&o.mesh.thinInstanceCount).every(o=>o.mesh.material.isReady(o.mesh,true))};
};
