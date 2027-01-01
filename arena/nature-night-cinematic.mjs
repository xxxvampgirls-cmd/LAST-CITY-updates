// Sakura cinematic night option: existing light and atmosphere parameters only.
// All mesh/pool/moon construction stays in the already-integrated garden module.
export {createNatureMoon,createNatureLanternPools,moonPixels} from './nature-night-garden.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
// Values match existing horizonTint's day/dusk baseline before interpolating.
// If the current horizon uses that same baseline, the style transition is continuous.
function duskHorizon(q){
 const night=clamp(q.audioNight||0),sun=q.sunColor||[1,.924,.792];
 const warmth=clamp((sun[0]-sun[2])*.65,0,.32);
 return [1-night*.54,1-night*.56-warmth*.18,1-night*.31-warmth*.30];
}
export function natureNightSample(q,enabled){
 if(!enabled||!q)return q;
 const weight=smooth(.60,.98,q.audioNight||0);
 if(weight<=0)return q;
 // Higher, cooler directional moon cuts the facets; a neutral hemispheric
 // fill keeps blue/red hero differentiation without bleaching surfaces.
 const alt=20*Math.PI/180,az=.68;
 const dir=[Math.cos(alt)*Math.cos(az),-Math.sin(alt),-Math.cos(alt)*Math.sin(az)];
 const d=mix3(q.sunDirection,dir,weight),len=Math.hypot(...d)||1;
 return {...q,moonStrength:weight,sunDirection:d.map(v=>v/len*mix(Math.hypot(...q.sunDirection),1,weight)),
  sunIntensity:mix(q.sunIntensity,.76,weight),
  hemiIntensity:mix(q.hemiIntensity,.53,weight),
  sunColor:mix3(q.sunColor,[.72,.88,1],weight),
  hemiColor:mix3(q.hemiColor,[.82,.88,.98],weight),
  ground:mix3(q.ground,[.19,.25,.36],weight),
  sky:mix3(q.sky,[.035,.060,.13],weight),
  horizonTint:mix3(duskHorizon(q),[.19,.29,.48],weight)};
}

// C: keep B's accepted horizon, direction and atmosphere, but restore a distinctly
// night-only environment luminance. No global tint: steer direct and fill separately.
export function cinematicNightBalancedSample(q,enabled){
 const b=natureNightSample(q,enabled);
 if(b===q)return q;
 const w=b.moonStrength;
 return {...b,
  sunIntensity:mix(q.sunIntensity,.55,w),hemiIntensity:mix(q.hemiIntensity,.50,w),
  sunColor:mix3(q.sunColor,[.64,.80,1],w),hemiColor:mix3(q.hemiColor,[.77,.84,.97],w),
  ground:mix3(q.ground,[.17,.23,.33],w)};
}
