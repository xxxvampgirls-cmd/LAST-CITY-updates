// EXP012: existing authored terrain material detail at near projected scale.
// WebGL2 StandardMaterial plugin; no extra render target or gameplay changes.
// Replaces the previous generic 256x256 detail map with one 512x256 packed
// highpass/slope atlas. Source terrain texture color is preserved.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},mod=(x,y)=>((x%y)+y)%y;
export function groundWeights(r,g,b){const wet=smooth(.015,.085,b-r),grass=smooth(-.01,.085,g-r)*(1-wet),stone=(1-smooth(.04,.15,Math.max(r,g,b)-Math.min(r,g,b)))*(1-wet)*(1-grass);return {wet,grass,stone}}
export function groundAtlasUV(tile,x,z,period){const u=.045+.91*(1-Math.abs(mod(x/period,2)-1)),v=.045+.91*(1-Math.abs(mod(z/period,2)-1));return [(tile%4+u)/4,1-(Math.floor(tile/4)+v)/2]}
export function groundFade(pixelWorld){return 1-smooth(.63,1.85,pixelWorld)}
export function groundGain(detail,fade,profile){return clamp(1+(detail-.5)*(profile==='C'?1.35:.88)*fade,.58,1.42)}
export function smartGroundCode(profile){
 // Babylon calls getCustomCode while registering the subclass during super(),
 // before its profile fields are assigned. Keep injection points invariant.
 if(profile==='switch'){const b=smartGroundCode('B'),c=smartGroundCode('C');return {CUSTOM_FRAGMENT_DEFINITIONS:b.CUSTOM_FRAGMENT_DEFINITIONS,CUSTOM_FRAGMENT_UPDATE_DIFFUSE:'#ifdef LC_SMART_GROUND_RICH\n'+c.CUSTOM_FRAGMENT_UPDATE_DIFFUSE+'\n#else\n'+b.CUSTOM_FRAGMENT_UPDATE_DIFFUSE+'\n#endif'};}
 if(!['B','C'].includes(profile))throw Error('smart ground profile');
 const common=`
#if defined(LC_SMART_GROUND)
uniform sampler2D lcTerrainDetailSampler;
vec2 lcTerrainUV(float tile,vec2 q){
  vec2 uv=.045+.91*(1.0-abs(mod(q,2.0)-1.0));
  return vec2((mod(tile,4.0)+uv.x)*.25,1.0-(floor(tile*.25)+uv.y)*.5);
}
vec3 lcTerrainTex(float tile,vec2 q){
  return texture2D(lcTerrainDetailSampler,lcTerrainUV(tile,q)).rgb;
}
#endif`;
 const code=`
#if defined(LC_SMART_GROUND) && defined(DIFFUSE)
  // Classify the unchanged, authored baked terrain base color.
  vec3 lcBase=baseColor.rgb;
  float lcWet=smoothstep(.015,.085,lcBase.b-lcBase.r);
  float lcGrass=smoothstep(-.01,.085,lcBase.g-lcBase.r)*(1.0-lcWet);
  float lcRange=max(lcBase.r,max(lcBase.g,lcBase.b))-min(lcBase.r,min(lcBase.g,lcBase.b));
  float lcStone=(1.0-smoothstep(.04,.15,lcRange))*(1.0-lcWet)*(1.0-lcGrass);
  vec2 lcWorld=vPositionW.xz;
  float lcFoot=max(length(dFdx(lcWorld)),length(dFdy(lcWorld)));
  float lcFade=1.0-smoothstep(.63,1.85,lcFoot);
  float lcPatch=.5+.5*sin(lcWorld.x*.043+sin(lcWorld.y*.029))*sin(lcWorld.y*.051);
  float lcGrassTile=lcPatch>.69?1.0:0.0;
  float lcLandTile=lcWet>.46?4.0:(lcStone>.54?3.0:(lcPatch>.76?5.0:2.0));
  vec2 lcGQ=lcWorld/49.0;
  vec2 lcLQ=vec2(lcWorld.x+lcWorld.y*.17,lcWorld.y-lcWorld.x*.17)/62.0;
  ${profile==='B'?`
  float lcChoice=step(.5,lcGrass);
  vec3 lcDet=lcTerrainTex(mix(lcLandTile,lcGrassTile,lcChoice),mix(lcLQ,lcGQ,lcChoice));
  // Suppress hard tile choice near ambiguous material boundaries.
  lcFade*=.55+.45*smoothstep(.03,.24,abs(lcGrass-.5));
  baseColor.rgb*=clamp(1.0+(lcDet.r-.5)*.88*lcFade,.58,1.42);
  `:`
  vec3 lcG=lcTerrainTex(lcGrassTile,lcGQ),lcL=lcTerrainTex(lcLandTile,lcLQ);
  vec3 lcDet=mix(lcL,lcG,lcGrass);
  baseColor.rgb*=clamp(1.0+(lcDet.r-.5)*1.35*lcFade,.58,1.42);
  vec2 lcSG=(lcG.gb-.5)*2.0*(1.0-2.0*step(vec2(1.0),mod(lcGQ,2.0)));
  vec2 lcSL=(lcL.gb-.5)*2.0*(1.0-2.0*step(vec2(1.0),mod(lcLQ,2.0)));
  vec2 lcSlope=mix(lcSL,lcSG,lcGrass);
  normalW=normalize(normalW+vec3(lcSlope.x,0.0,lcSlope.y)*.24*lcFade);
  `}
#endif`;
 return {CUSTOM_FRAGMENT_DEFINITIONS:common,CUSTOM_FRAGMENT_UPDATE_DIFFUSE:code};
}
export function smartGroundBackend(B,engine){return !!B?.MaterialPluginBase&&!!engine&&!engine.isWebGPU&&Number(engine.webGLVersion)>=2}
export function installSmartGround(B,material,texture,profile){
 if(!material||!texture||!['B','C'].includes(profile)||!smartGroundBackend(B,material.getScene().getEngine()))return {active:false,reason:'native GLSL and detail texture required'};
 class SmartGroundPlugin extends B.MaterialPluginBase{
   constructor(m){super(m,'LCSmartGround',215,{LC_SMART_GROUND:false,LC_SMART_GROUND_RICH:false});this.mode=profile;this._enable(true)}
   getClassName(){return 'LCSmartGroundPlugin'}
   isCompatible(l){return l===(B.ShaderLanguage?.GLSL??0)}
   getSamplers(samplers){samplers.push('lcTerrainDetailSampler')}
   getActiveTextures(textures){textures.push(texture)}
   hasTexture(t){return t===texture}
   prepareDefines(defines){defines.LC_SMART_GROUND=true;defines.LC_SMART_GROUND_RICH=this.mode==='C'}
   bindForSubMesh(ubo){ubo.setTexture('lcTerrainDetailSampler',texture)}
   getCustomCode(type){return type==='fragment'?smartGroundCode('switch'):null}
   select(mode){if(!['B','C'].includes(mode))throw Error('profile');if(mode!==this.mode){this.mode=mode;this.markAllDefinesAsDirty()}}
 }
 return {active:true,plugin:new SmartGroundPlugin(material),profile,texture:texture.name};
}
