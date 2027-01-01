// A single visual-only Sakura night palette. The same normalized moon phase
// drives existing directional/hemisphere light, mineral emissive mask and pools.
const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)),mix=(a,b,t)=>a+(b-a)*t;
const mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
export function livingNightPalette(q){
 if(!q||!(q.moonStrength>0))return q;
 const t=clamp(q.moonStrength);
 return {...q,sunIntensity:mix(q.sunIntensity,.57,t),hemiIntensity:mix(q.hemiIntensity,.48,t),
 sunColor:mix3(q.sunColor,[.69,.83,1],t),hemiColor:mix3(q.hemiColor,[.74,.86,.97],t),
 ground:mix3(q.ground,[.16,.23,.32],t),sky:mix3(q.sky,[.032,.065,.14],t)};
}
export function livingMineralLevel(q){const t=clamp(q?.moonStrength);return 1.48*t*t*(3-2*t)}
export function livingMineralHue(kind){return kind==='jade'?[.58,1,.46]:kind==='amethyst'?[1,.40,.78]:null}
export function livingPoolColor(r){const t=clamp(r);return [1,.55+.25*t,.16+.17*t]}
