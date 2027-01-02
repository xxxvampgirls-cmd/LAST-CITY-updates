import {smartRiverCode} from './smart-river-shader-v1.1.mjs';
// Bake bank silhouettes once into the existing 11-column river strip.
// RGB channels store tree canopy, roof/stone and lantern coverage.
export function bankEcho(positions,layout,valley){
 const field=new Float32Array(positions.length),rows=positions.length/33,dt=(valley.S+150)/(rows-1);
 for(const a of layout){
  const type=/^(sakura|bamboo|maple|pine)/.test(a.asset)?0:a.asset==='lantern'?2:/^(ruin|bridge|pagoda|temple|house|crag|tower)/.test(a.asset)?1:-1;
  if(type<0||!Number.isFinite(a.x+a.y))continue;
  const t=(a.x+a.y)*.5,o=valley.stream(t),side=a.x-o.x;
  const radius=Math.max(7,Math.min(45,a.r||9)),reach=Math.min(74,Math.max(18,(a.height||20)*.82));
  if(Math.abs(side)>48+radius+reach)continue;
  const row=Math.round((t+75)/dt),count=Math.ceil(radius/dt)+1;
  for(let i=Math.max(0,row-count);i<=Math.min(rows-1,row+count);i++)for(let j=0;j<11;j++){
   const k=33*i+3*j,x=positions[k],z=positions[k+2];
   const depth=((a.x-x)-(a.y-z))*.707*Math.sign(side||1)/reach;
   if(depth<0||depth>=1)continue;
   const width=radius*(type===0?1-.64*depth:type===2?.62:1);
   const lateral=Math.abs((x+z-a.x-a.y)*.707)/width;
   const weight=Math.max(0,1-lateral*lateral)*(1-depth*depth);
   field[k+type]=Math.max(field[k+type],weight);
  }
 }
 return field;
}
export function focalRiverCode(shaderType,tide=false,echo=false){
 if(shaderType==='vertex')return {CUSTOM_VERTEX_DEFINITIONS:`
#ifdef LC_FOCAL_DEPTH
attribute vec4 lcRiverField;
${echo?'attribute vec3 lcEcho; varying vec3 vLcEcho;':''}
varying vec4 vLcRiverField;
#endif`,CUSTOM_VERTEX_MAIN_END:`
#ifdef LC_FOCAL_DEPTH
vLcRiverField=lcRiverField;
${echo?'vLcEcho=lcEcho;':''}
#endif`};
 if(shaderType!=='fragment')return null;
 const code=smartRiverCode('switch',tide);
 return {...code,CUSTOM_FRAGMENT_DEFINITIONS:code.CUSTOM_FRAGMENT_DEFINITIONS+`
#ifdef LC_FOCAL_DEPTH
varying vec4 vLcRiverField;
${echo?'varying vec3 vLcEcho;':''}
#endif`,CUSTOM_FRAGMENT_UPDATE_ALPHA:code.CUSTOM_FRAGMENT_UPDATE_ALPHA+`
#if defined(LC_FOCAL_DEPTH) && defined(DIFFUSE)
  // Actual terrain-relative depth, stationary per-vertex local field.
  float lcFd=clamp(vLcRiverField.x,0.0,1.0);
  float lcFm=clamp(vLcRiverField.y,0.0,1.0);
  float lcFc=clamp(vLcRiverField.w,0.0,1.0);
  float lcDepthMix=smoothstep(.13,.86,lcFd);
  vec3 lcDepthFactor=mix(vec3(1.13,1.18,.95),vec3(.69,.87,1.06),lcDepthMix);
  baseColor.rgb*=mix(vec3(1.0),lcDepthFactor,lcFm*.86);
  alpha*=mix(1.0,mix(.57,1.0,smoothstep(.05,.82,lcFd)),lcFm);
  // Direction varying with existing rock contact, using the existing scroll.
  // Short caustic/glint streaks, bounded to the focal crossing; no sampler.
  float lcFphase=fract(vDiffuseUV.y*3.7+vDiffuseUV.x*9.0+vLcRiverField.z*.78+.12*sin(vPositionW.x*.067+vPositionW.z*.038));
  float lcFline=smoothstep(.83,.99,1.0-abs(lcFphase*2.0-1.0));
  float lcFseg=smoothstep(.20,.67,lcRiverNoise((vPositionW.x+vPositionW.z)*.045+vDiffuseUV.y*.7));
  float lcFglint=lcFm*lcFline*lcFseg*(.048+.048*lcFc)*(1.0-.46*lcDepthMix);
  baseColor.rgb+=vec3(.72,.91,.95)*lcFglint;
  ${echo&&tide?`
  vec3 echoCoverage=vLcEcho*(.79+.21*lcSlope.x)*(.58+.42*lcRim);
  baseColor.rgb=mix(baseColor.rgb,vec3(.11,.28,.21),echoCoverage.r*.64);
  baseColor.rgb=mix(baseColor.rgb,vec3(.19,.21,.26),echoCoverage.g*.58);
  baseColor.rgb+=vec3(.51,.29,.105)*echoCoverage.b*(.62+.38*lcSlope.y);
  `:''}
#endif`
 }
}
export function installFocalRiverShader(B,material,profile,tide=false,echo=false){
 if(!B?.MaterialPluginBase||!material||material.getScene().getEngine().isWebGPU)return {active:false,reason:'native GLSL required'};
 class FocalPlugin extends B.MaterialPluginBase{
  constructor(m){super(m,'LCFocalRiver',210,{LC_SMART_RIVER:false,LC_SMART_RIVER_RICH:false,LC_FOCAL_DEPTH:false});this.mode=profile;this._enable(true)}
  getClassName(){return 'LCFocalRiverPlugin'}
  isCompatible(l){return l===(B.ShaderLanguage?.GLSL??0)}
  getAttributes(attributes){attributes.push('lcRiverField');if(echo)attributes.push('lcEcho')}
  prepareDefines(defines){defines.LC_SMART_RIVER=this.mode!=='off';defines.LC_SMART_RIVER_RICH=this.mode==='B';defines.LC_FOCAL_DEPTH=this.mode==='B'}
  select(m){if(!['off','A','B'].includes(m))throw Error('mode');if(m!==this.mode){this.mode=m;this.markAllDefinesAsDirty()}}
  getCustomCode(shaderType){return focalRiverCode(shaderType,tide,echo)}
 }
 const plugin=new FocalPlugin(material);return {active:true,profile,version:'focal-1.0-lab',plugin}
}
