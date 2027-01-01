import {smartRiverCode} from './smart-river-shader-v1.1.mjs';
export function focalRiverCode(shaderType,tide=false){
 if(shaderType==='vertex')return {CUSTOM_VERTEX_DEFINITIONS:`
#ifdef LC_FOCAL_DEPTH
attribute vec4 lcRiverField;
varying vec4 vLcRiverField;
#endif`,CUSTOM_VERTEX_MAIN_END:`
#ifdef LC_FOCAL_DEPTH
vLcRiverField=lcRiverField;
#endif`};
 if(shaderType!=='fragment')return null;
 const code=smartRiverCode('switch',tide);
 return {...code,CUSTOM_FRAGMENT_DEFINITIONS:code.CUSTOM_FRAGMENT_DEFINITIONS+`
#ifdef LC_FOCAL_DEPTH
varying vec4 vLcRiverField;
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
#endif`
 }
}
export function installFocalRiverShader(B,material,profile,tide=false){
 if(!B?.MaterialPluginBase||!material||material.getScene().getEngine().isWebGPU)return {active:false,reason:'native GLSL required'};
 class FocalPlugin extends B.MaterialPluginBase{
  constructor(m){super(m,'LCFocalRiver',210,{LC_SMART_RIVER:false,LC_SMART_RIVER_RICH:false,LC_FOCAL_DEPTH:false});this.mode=profile;this._enable(true)}
  getClassName(){return 'LCFocalRiverPlugin'}
  isCompatible(l){return l===(B.ShaderLanguage?.GLSL??0)}
  getAttributes(attributes){attributes.push('lcRiverField')}
  prepareDefines(defines){defines.LC_SMART_RIVER=this.mode!=='off';defines.LC_SMART_RIVER_RICH=this.mode==='B';defines.LC_FOCAL_DEPTH=this.mode==='B'}
  select(m){if(!['off','A','B'].includes(m))throw Error('mode');if(m!==this.mode){this.mode=m;this.markAllDefinesAsDirty()}}
  getCustomCode(shaderType){return focalRiverCode(shaderType,tide)}
 }
 const plugin=new FocalPlugin(material);return {active:true,profile,version:'focal-1.0-lab',plugin}
}
