// Smart River Shader v1: only an opt-in Babylon StandardMaterial plugin.
// Existing geometry, UV, dynamic atlas, light, depth and blend path are reused.
// No render target, sampler, uniform update, simulation or new mesh.
export const SMART_RIVER_VERSION='1.1.0';
const clamp=x=>Math.max(0,Math.min(1,x)),fract=x=>x-Math.floor(x),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
function hash1(v){let p=fract(v*.1031);p*=p+33.33;p*=p+p;return fract(p)}
function noise1(v){const i=Math.floor(v),f=fract(v);return mix(hash1(i),hash1(i+1),f*f*(3-2*f))}
export function smartRiverReference(u,x,z,phase,profile='B'){
 if(!['A','B'].includes(profile))throw Error('Unknown shader profile');
 const side=u<.5?0:17.31,q=(x+z)*.0105+side,n=noise1(q),edge=1-Math.abs(u*2-1),d=clamp(edge+(n-.5)*(profile==='A'?.12:.20)*(1-edge));
 const herbs=[.50,.57,.39],sand=[.65,.64,.48],silt=[.43,.53,.44],shallow=[.35,.58,.54],deep=[.29,.47,.51];
 const shore=mix3(herbs,sand,smooth(.0,.15,d)),mid=mix3(silt,shallow,smooth(.18,.42,d));
 const stoneTint=mix3(mid,[.52,.55,.50],profile==='B'?smooth(.56,.90,n)*smooth(.08,.32,d)*(1-smooth(.34,.64,d))*.48:0);
 const color=mix3(mix3(shore,stoneTint,smooth(.08,.33,d)),deep,smooth(.34,.95,d));
 const alphaScale=mix(.52+.16*n,1,smooth(.025,.37,d));
 const glint=profile==='B'?.043*smooth(.78,.98,1-Math.abs(fract(phase*2.1+u*3.5+n*.52)*2-1))*smooth(.08,.28,d)*(1-.48*smooth(.55,1,d)):0;
 return {depth:d,alphaScale,glint,color}
}
export function smartRiverCode(profile,tide=false){
 if(!['A','B','switch'].includes(profile))throw Error('Unknown shader profile');
 const switching=profile==='switch';
 const amount=profile==='A'?'.12':'.20',blend=profile==='A'?'.35':'.58';
 return {CUSTOM_FRAGMENT_DEFINITIONS:`
#ifdef LC_SMART_RIVER
float lcRiverHash(float v){float p=fract(v*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float lcRiverNoise(float v){float i=floor(v),f=fract(v);return mix(lcRiverHash(i),lcRiverHash(i+1.0),f*f*(3.0-2.0*f));}
#endif`,
 CUSTOM_FRAGMENT_UPDATE_ALPHA:`
#if defined(LC_SMART_RIVER) && defined(DIFFUSE)
  // x-UV is the existing cross-river coordinate; only y-UV scrolls.
  float lcU=clamp(vDiffuseUV.x,0.0,1.0);
  float lcQ=(vPositionW.x+vPositionW.z)*.0105+step(.5,lcU)*17.31;
  float lcN=lcRiverNoise(lcQ);
  float lcEdge=1.0-abs(lcU*2.0-1.0);
  ${switching?'#ifdef LC_SMART_RIVER_RICH\n  float lcScale=.26;\n  float lcBlend=.65;\n  #else\n  float lcScale=.16;\n  float lcBlend=.45;\n  #endif':''}
  float lcDepth=clamp(lcEdge+(lcN-.5)*${switching?'lcScale':amount}*(1.0-lcEdge),0.0,1.0);
  vec3 lcShore=mix(vec3(.50,.57,.39),vec3(.65,.64,.48),smoothstep(0.0,.15,lcDepth));
  vec3 lcMid=mix(vec3(.43,.53,.44),vec3(.35,.58,.54),smoothstep(.18,.42,lcDepth));
  ${switching?'#ifdef LC_SMART_RIVER_RICH':''}
  ${profile==='B'||switching?'lcMid=mix(lcMid,vec3(.52,.55,.50),smoothstep(.56,.90,lcN)*smoothstep(.08,.32,lcDepth)*(1.0-smoothstep(.34,.64,lcDepth))*.48);':''}
  ${switching?'#endif':''}
  vec3 lcTint=mix(mix(lcShore,lcMid,smoothstep(.08,.33,lcDepth)),vec3(.29,.47,.51),smoothstep(.34,.95,lcDepth));
  // Retain actual texture detail; relative tint is bounded, not a flat overlay.
  vec3 lcFactor=clamp(lcTint/vec3(.45,.56,.50),vec3(.78),vec3(1.19));
  baseColor.rgb*=mix(vec3(1.0),lcFactor,${switching?'lcBlend':blend});
  alpha*=mix(.52+.16*lcN,1.0,smoothstep(.025,.37,lcDepth));
  ${switching?'#ifdef LC_SMART_RIVER_RICH':''}
  ${profile==='B'||switching?`float lcWave=smoothstep(.78,.98,1.0-abs(fract(vDiffuseUV.y*2.1+lcU*3.5+lcN*.52)*2.0-1.0));
  float lcGlint=.043*lcWave*smoothstep(.08,.28,lcDepth)*(1.0-.48*smoothstep(.55,1.0,lcDepth));
  baseColor.rgb+=vec3(.75,.94,1.0)*lcGlint;
  ${tide?`
  // Cross-current capillary waves. Reflect a sky gradient in the lit albedo
  // so day/night lighting still owns brightness. No scene colour fetch.
  float lcFlow=vDiffuseUV.y*37.699112+lcN*4.0;
  vec2 lcSlope=vec2(sin(lcFlow+lcU*13.0),cos(lcFlow*1.5-lcU*23.0));
  vec3 lcEye=normalize(vEyePosition.xyz-vPositionW);
  vec3 lcNormal=normalize(vec3(lcSlope.x*.092,1.,lcSlope.y*.064));
  float lcRim=1.-clamp(dot(lcEye,lcNormal),0.,1.);
  float lcReflection=lcRim*lcRim;
  vec3 lcSky=mix(vec3(.74,.82,.83),vec3(.35,.62,.76),clamp(reflect(-lcEye,lcNormal).y,0.,1.));
  float lcChannel=smoothstep(.04,.68,lcDepth);
  baseColor.rgb=mix(baseColor.rgb*mix(vec3(1.05,1.02,.97),vec3(.81,.95,1.02),lcChannel),
                    lcSky,(.055+.42*lcReflection)*lcChannel);
  alpha*=mix(.78,1.,smoothstep(.04,.46,lcDepth));
  `:''}`:''}
  ${switching?'#endif':''}
#endif`};
}
export function installSmartRiverShader(B,material,profile,tide=false){
 if(!B?.MaterialPluginBase||!material||!['A','B'].includes(profile)||material.getScene().getEngine().isWebGPU)return {active:false,reason:'unsupported native GLSL backend'};
 class SmartRiverPlugin extends B.MaterialPluginBase{
  constructor(m){super(m,'LCSmartRiver',210,{LC_SMART_RIVER:false,LC_SMART_RIVER_RICH:false});this.mode=profile;this._enable(true)}
  getClassName(){return 'LCSmartRiverPlugin'}
  isCompatible(shaderLanguage){return shaderLanguage===(B.ShaderLanguage?.GLSL??0)}
  prepareDefines(defines){defines.LC_SMART_RIVER=this.mode!=='off';defines.LC_SMART_RIVER_RICH=this.mode==='B'}
  select(mode){if(!['off','A','B'].includes(mode))throw Error('Invalid smart river mode');if(this.mode!==mode){this.mode=mode;this.markAllDefinesAsDirty()}}
  getCustomCode(shaderType){return shaderType==='fragment'?smartRiverCode('switch',tide):null}
 }
 const plugin=new SmartRiverPlugin(material);
 return {active:true,profile,version:SMART_RIVER_VERSION,plugin};
}
const hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295};
// Static visual placement ONLY; test source blocked mask and path clearance
// via caller for entire reserved radial footprint. No position of any
// strategic or collidable object is written. Asymmetry deliberate.
export function smartShorePoint(w,valley,f,sign,j,old,r,extraClear){
 const seed=Math.round(f*1000)*133+sign*235+923;
 const groupShift=(hash(seed+12)-.5)*30,along=(j-1.5)*8+(hash(seed+j*73+39)-.5)*13;
 const across=sign*(16+hash(seed+j*131+5)*11);
 for(const gain of [1,.65,.32]){
   const t=f*w.size+(groupShift+along)*gain,p=valley.stream(t);
   const a={x:p.x+mix(sign*22,across,gain),y:p.y-mix(sign*22,across,gain)};
   if(Math.hypot(a.x-old.x,a.y-old.y)>34||Math.min(a.x,a.y,w.size-a.x,w.size-a.y)<r+4)continue;
   const radius=r*.8;
   if(!w.river.blocked(a.x,a.y)||Array.from({length:8},(_,i)=>i*Math.PI/4).some(t=>!w.river.blocked(a.x+Math.cos(t)*radius,a.y+Math.sin(t)*radius)))continue;
   if(extraClear&&!extraClear(a,r))continue;
   return {...a,moved:Math.hypot(a.x-old.x,a.y-old.y)>1e-4};
 }
 return {...old,moved:false}
}
