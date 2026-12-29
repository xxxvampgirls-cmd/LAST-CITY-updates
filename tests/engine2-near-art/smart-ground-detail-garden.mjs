// GROVE-E: local direct material detail in the same original sampler and atlas.
// Existing B/C code remains unmodified unless explicit opt-in with matching atlas.
import {smartGroundCode as legacyCode,groundWeights,smartGroundBackend} from './smart-ground-detail.mjs';
export {groundWeights,groundAtlasUV,groundFade,groundGain,smartGroundBackend} from './smart-ground-detail.mjs';
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const gardenFade=foot=>1-sm(1.1,3.3,foot);
export function gardenMask(x,z,r,g,b){
 if(z<1500){x=3000-x;z=3000-z}
 const d=Math.hypot(x-1047.4931,z-2279.8349),w=groundWeights(r,g,b),diag=(n)=>Math.abs(x+z-n)*Math.SQRT1_2;
 // Snapshot cross paths 3/4 and main diagonal, plus south lane, conservative bounds.
 const roads=sm(82,99,diag(3000))*sm(58,74,diag(2940))*sm(58,74,diag(3630))*sm(82,99,Math.abs(z-2700));
 return (1-sm(322,415,d))*roads*(1-sm(.08,.45,w.wet))*(1-sm(.42,.82,w.stone));
}
// F keeps the same hard exclusion footprint but feathers farther inward.
export function gardenSoftMask(x,z,r,g,b){
 if(z<1500){x=3000-x;z=3000-z}
 const d=Math.hypot(x-1047.4931,z-2279.8349),w=groundWeights(r,g,b),diag=(n)=>Math.abs(x+z-n)*Math.SQRT1_2;
 const roads=sm(82,140,diag(3000))*sm(58,118,diag(2940))*sm(58,118,diag(3630))*sm(82,140,Math.abs(z-2700));
 return (1-sm(255,415,d))*roads*(1-sm(.08,.45,w.wet))*(1-sm(.42,.82,w.stone));
}
export const gardenSoftMix=(grass,mask)=>.72*sm(.10,.85,mask)*sm(.025,.22,Math.abs(grass-.48));
const materialBlock=`
  // Canonical fold gives the exact paired footprint. Conservative road/cross guards
  // retain the original material on the strategic routes; colour guards wet/neutral.
  vec2 lcGardenWorld=lcWorld.y<1500.0?vec2(3000.0)-lcWorld:lcWorld;
  float lcGardenRadius=length(lcGardenWorld-vec2(1047.4931,2279.8349));
  float lcDiag=lcGardenWorld.x+lcGardenWorld.y;
  float lcGardenRoad=smoothstep(82.0,99.0,abs(lcDiag-3000.0)*.70710678)
    *smoothstep(58.0,74.0,abs(lcDiag-2940.0)*.70710678)
    *smoothstep(58.0,74.0,abs(lcDiag-3630.0)*.70710678)
    *smoothstep(82.0,99.0,abs(lcGardenWorld.y-2700.0));
  float lcGardenMask=(1.0-smoothstep(322.0,415.0,lcGardenRadius))*lcGardenRoad
    *(1.0-smoothstep(.08,.45,lcWet))*(1.0-smoothstep(.42,.82,lcStone));
  float lcGardenUse=step(.005,lcGardenMask);
  float lcGardenSoil=1.0-step(.48,lcGrass);
  float lcChoice=step(.5,lcGrass);
  vec2 lcGardenQ=vec2(lcWorld.x+.21*lcWorld.y,lcWorld.y-.21*lcWorld.x)/64.0;
  // One existing texture lookup, even in garden mode. 6/7 contain original
  // moss/litter and soil/gravel albedo from the same terrain source image.
  vec3 lcDet=lcTerrainTex(mix(mix(lcLandTile,lcGrassTile,lcChoice),6.0+lcGardenSoil,lcGardenUse),
      mix(mix(lcLQ,lcGQ,lcChoice),lcGardenQ,lcGardenUse));
  lcFade*=.55+.45*smoothstep(.03,.24,abs(lcGrass-.5));
  if(lcGardenUse<.5){
    baseColor.rgb*=clamp(1.0+(lcDet.r-.5)*.88*lcFade,.58,1.42);
  }else{
    // Direct material colour is normalized to source tile mean luminance to
    // retain broad baked ground form/lighting, rather than replacing the base
    // with a flat repeating patch. High frequency fades before deep mips.
    vec3 lcLum=vec3(.2126,.7152,.0722);
    float lcTargetMean=mix(.3371,.5209,lcGardenSoil);
    float lcMaterialGain=clamp(dot(lcDet,lcLum)/lcTargetMean,.50,1.55);
    vec3 lcTerrainTint=clamp(lcDet/lcTargetMean,vec3(.25),vec3(1.8));
    vec3 lcGardenColor=mix(lcBase*lcMaterialGain,dot(lcBase,lcLum)*lcTerrainTint,.38);
    float lcGardenFade=(1.0-smoothstep(1.1,3.3,lcFoot))*lcGardenMask;
    baseColor.rgb=mix(lcBase,lcGardenColor,.82*lcGardenFade);
  }
`;
// Suppress the old detail smoothly before selecting the atlas' direct-albedo tile.
 // Direct material fades to the baked base across ambiguous grass/soil areas.
 // This hides the unavoidable single-sample tile selection without dithering.
const softBlock=materialBlock
 .replaceAll('82.0,99.0','82.0,140.0')
 .replaceAll('58.0,74.0','58.0,118.0')
 .replace('322.0,415.0','255.0,415.0')
 .replace('step(.005,lcGardenMask)','step(.10,lcGardenMask)')
 .replace('  if(lcGardenUse<.5){','  if(lcGardenUse<.5){\n    lcFade*=1.0-smoothstep(.0,.10,lcGardenMask);')
 .replace('.50,1.55','.70,1.30')
 .replace('lcTerrainTint,.38','lcTerrainTint,.13')
 .replace('*lcGardenMask;', '*smoothstep(.10,.85,lcGardenMask)*smoothstep(.025,.22,abs(lcGrass-.48));')
 .replace('.82*lcGardenFade','.72*lcGardenFade');
export function smartGroundCode(profile){
 if(profile==='B'||profile==='C')return legacyCode(profile);
 if(profile==='G'||profile==='F'){
  const b=legacyCode('B'),start=b.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.indexOf('  float lcChoice=step(.5,lcGrass);'),end=b.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.lastIndexOf('#endif');
  return {...b,CUSTOM_FRAGMENT_UPDATE_DIFFUSE:b.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.slice(0,start)+(profile==='F'?softBlock:materialBlock)+b.CUSTOM_FRAGMENT_UPDATE_DIFFUSE.slice(end)};
 }
 if(profile==='switch'){
  const old=legacyCode('switch'),g=smartGroundCode('G'),f=smartGroundCode('F');
  return {...old,CUSTOM_FRAGMENT_UPDATE_DIFFUSE:'#if defined(LC_SMART_GARDEN_SOFT)\n'+f.CUSTOM_FRAGMENT_UPDATE_DIFFUSE+'\n#elif defined(LC_SMART_GARDEN)\n'+g.CUSTOM_FRAGMENT_UPDATE_DIFFUSE+'\n#else\n'+old.CUSTOM_FRAGMENT_UPDATE_DIFFUSE+'\n#endif'};
 }
 throw Error('smart ground profile');
}
export function installSmartGround(B,material,texture,profile,{garden=false,gardenSoft=false}={}){
 if(!material||!texture||!['B','C'].includes(profile)||!smartGroundBackend(B,material.getScene().getEngine()))return {active:false,reason:'native GLSL and detail texture required'};
 class SmartGroundPlugin extends B.MaterialPluginBase{
   constructor(m){super(m,'LCSmartGround',215,{LC_SMART_GROUND:false,LC_SMART_GROUND_RICH:false,LC_SMART_GARDEN:false,LC_SMART_GARDEN_SOFT:false});this.mode=profile;this.garden=!!garden&&!gardenSoft;this.gardenSoft=!!gardenSoft;this._enable(true)}
   getClassName(){return 'LCSmartGroundPlugin'}
   isCompatible(l){return l===(B.ShaderLanguage?.GLSL??0)}
   getSamplers(samplers){samplers.push('lcTerrainDetailSampler')}
   getActiveTextures(textures){textures.push(texture)}
   hasTexture(t){return t===texture}
   prepareDefines(defines){defines.LC_SMART_GROUND=true;defines.LC_SMART_GROUND_RICH=this.mode==='C';defines.LC_SMART_GARDEN=this.garden&&this.mode==='B';defines.LC_SMART_GARDEN_SOFT=this.gardenSoft&&this.mode==='B'}
   bindForSubMesh(ubo){ubo.setTexture('lcTerrainDetailSampler',texture)}
   getCustomCode(type){return type==='fragment'?smartGroundCode('switch'):null}
   select(mode){if(!['B','C'].includes(mode))throw Error('profile');if(mode!==this.mode){this.mode=mode;this.markAllDefinesAsDirty()}}
 }
 return {active:true,plugin:new SmartGroundPlugin(material),profile,texture:texture.name,garden:!!garden&&!gardenSoft,gardenSoft:!!gardenSoft};
}
