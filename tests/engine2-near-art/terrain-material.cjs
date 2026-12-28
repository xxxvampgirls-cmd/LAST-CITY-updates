module.exports=async function installTerrain({url,strength=.82,meanLuma}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(modernWorld?.index!==0||s.getEngine().webGLVersion!==2)throw Error('Sakura WebGL2 prototype only');
 const meshes=s.meshes.filter(m=>/^garden (paths|sector )/.test(m.name));
 if(!meshes.length)throw Error('native terrain mesh missing');
 const old=meshes[0].material;
 if(!meshes.every(m=>m.material===old)||!old.diffuseTexture)throw Error('native shared atlas missing');
 const tex=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);
 tex.name='E2 terrain six material atlas';tex.anisotropicFilteringLevel=4;tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 await new Promise((resolve,reject)=>{if(tex.isReady())resolve();else{tex.onLoadObservable.addOnce(resolve);setTimeout(()=>tex.isReady()?resolve():reject(Error('terrain atlas load')),12000)}});
 const mat=old.clone('E2 painted garden materials',true);mat.diffuseTexture=old.diffuseTexture;
 class TerrainDetails extends B.MaterialPluginBase{
  constructor(m){super(m,'E2TerrainDetails',200,{},true,true);this._enable(true)}
  getClassName(){return 'E2TerrainDetails'}
  getSamplers(samplers){samplers.push('e2GroundSampler')}
  getActiveTextures(list){list.push(tex)}
  hasTexture(t){return t===tex}
  getUniforms(){return {ubo:[{name:'e2GroundStrength',size:1,type:'float'}]}}
  bindForSubMesh(ubo){ubo.setTexture('e2GroundSampler',tex);ubo.updateFloat('e2GroundStrength',strength)}
  getCustomCode(type){if(type!=='fragment')return null;
   return {CUSTOM_FRAGMENT_DEFINITIONS:`
uniform sampler2D e2GroundSampler;
vec3 e2GroundSample(float cell,vec2 p){
 vec2 uv=fract(p);
 vec2 tile=vec2(mod(cell,4.0),1.0-floor(cell/4.0));
 vec2 tc=(tile*256.0+vec2(8.5)+uv*239.0)/vec2(1024.0,512.0);
 vec2 scale=vec2(239.0)/vec2(1024.0,512.0);
 return textureGrad(e2GroundSampler,tc,dFdx(p)*scale,dFdy(p)*scale).rgb;
}`,
CUSTOM_FRAGMENT_UPDATE_DIFFUSE:`
 // Preserve the native painted path/river/arena/ground mask and light baked into it.
 vec3 e2base=baseColor.rgb;
 float e2grass=smoothstep(-.025,.075,e2base.g-e2base.r);
 float e2wet=smoothstep(.005,.085,e2base.b-e2base.r);
 float e2sat=max(max(e2base.r,e2base.g),e2base.b)-min(min(e2base.r,e2base.g),e2base.b);
 float e2stone=(1.0-smoothstep(.045,.18,e2sat));
 vec2 e2world=vPositionW.xz;
 float e2var=.5+.5*sin(dot(e2world,vec2(.037,.021)))*sin(dot(e2world,vec2(-.019,.043)));
 float e2gBlend=smoothstep(.27,.77,e2var);
 vec3 e2a=mix(e2GroundSample(0.0,e2world/43.0)/${meanLuma[0]},
              e2GroundSample(1.0,e2world/57.0)/${meanLuma[1]},e2gBlend*.80);
 vec2 e2trailUV=vec2(e2world.y,-e2world.x)/51.0;
 vec3 e2b=mix(e2GroundSample(2.0,e2trailUV)/${meanLuma[2]},
             e2GroundSample(3.0,e2trailUV)/${meanLuma[3]},e2stone);
 if(e2wet>.10)e2b=mix(e2b,e2GroundSample(4.0,e2trailUV)/${meanLuma[4]},smoothstep(.10,.8,e2wet));
 else if(e2grass<.4&&e2stone<.5)e2b=mix(e2b,e2GroundSample(5.0,e2trailUV)/${meanLuma[5]},smoothstep(.63,.94,e2var)*.35);
 float e2lum=dot(e2base,vec3(.2126,.7152,.0722));
 vec3 e2paint=mix(e2b,e2a,e2grass)*e2lum;
 float e2far=1.0-smoothstep(90.0,470.0,length(vPositionW-vEyePosition.xyz));
 // Use reduced strength on the overhead view and preserve submerged water.
 float e2w=e2GroundStrength*(.23+.77*e2far)*(1.0-.83*e2wet);
 baseColor.rgb=clamp(mix(e2base,e2paint,e2w),0.0,1.0);
`};
  }
 }
 new TerrainDetails(mat);
 for(const m of meshes)m.material=mat;
 // Render actual submeshes rather than waiting for forceCompilation on a stale/frozen cell.
 const deadline=performance.now()+18000;while(!meshes.some(m=>m.subMeshes?.some(sm=>sm.effect?.isReady()&&mat.isReadyForSubMesh(m,sm)))&&performance.now()<deadline)await new Promise(r=>setTimeout(r,100));
 if(!meshes.some(m=>m.subMeshes?.some(sm=>sm.effect?.isReady()&&mat.isReadyForSubMesh(m,sm))))throw Error('terrain compilation timeout');
 window.engine2Terrain={restore(){for(const m of meshes)m.material=old;mat.dispose(false,false);tex.dispose()},setStrength(v){strength=v},info:()=>({ready:meshes.some(m=>m.subMeshes?.some(sm=>sm.effect?.isReady()&&mat.isReadyForSubMesh(m,sm))),meshCount:meshes.length,texture:tex.getSize(),strength})};
 return window.engine2Terrain.info();
};
