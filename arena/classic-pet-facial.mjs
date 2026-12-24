// Cosmetic facial/secondary motion. Pure, time-based, never changes root transform,
// hitbox, movement/combat timers, stats or visibility.
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const zero=Object.freeze({Blink:0,SoftSmile:0,Breath:0,AlertBrow:0,MouthOpen:0});
const profile={buran:{blinkPeriod:4.1,blinkLength:.19,breathPeriod:2.55,quietSmile:.32,combatBrow:.72}};
// Each live rig receives a different serial; no global RNG affecting simulation.
let serial=0;
export function nextPetFaceSeed(){return ++serial}
export function petFacePose(species,t,clip,elapsed,seed){
 const p=profile[species];if(!p)return zero;t=Number.isFinite(t)?Math.max(0,t):0;elapsed=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 if(clip==='death')return {Blink:ease(elapsed/.24),SoftSmile:0,Breath:0,AlertBrow:0,MouthOpen:0};
 if(clip==='sleep')return {Blink:1,SoftSmile:.12,Breath:.42+.20*Math.sin(t*2.3),AlertBrow:0,MouthOpen:0};
 const fighting=['attack','hit_left','hit_right','jump','land','run','defend','dodge_left','dodge_right'].includes(clip);
 const quiet=['idle','idle_alt','sit','sleep','sniff','eat','look','greet','curious','wake'].includes(clip);
 const period=p.blinkPeriod+Math.sin(seed*2.143)*.57,phase=(t+seed*1.173)%period;
 const duration=p.blinkLength;const blink=(phase<duration)?ease(phase/(duration*.42))*ease((duration-phase)/(duration*.58)):0;
 const s=(Math.sin(t*Math.PI*2/p.breathPeriod+seed*1.7)+1)/2;
 const envelope=(d)=>Math.sin(Math.PI*clamp(elapsed/d))**2;
 const mouth=clip==='howl'?.92*envelope(2.2):clip==='bark'?.85*envelope(.7):clip==='laugh'?.47*envelope(1.55)*(.65+.35*Math.sin(elapsed*19)):clip==='attack'?.48*envelope(.65):clip==='eat'?.27*(.5+.5*Math.sin(elapsed*16)):clip==='greet'||clip==='victory'?.26*envelope(1.45):0;
 return {MouthOpen:mouth,Blink:fighting?blink*.6:blink,SoftSmile:quiet?p.quietSmile+.09*s:.08,Breath:quiet?.26+.36*s:.06+.06*s,AlertBrow:fighting?p.combatBrow:clip==='sniff'||clip==='look'||clip==='curious'?.35:clip==='surprise'?.60:clip==='fear'?.48:.06};
}
export function bindPetFace(root,species){
 if(!profile[species])return null;
 const targets=[];for(const mesh of root.getChildMeshes()){if(!mesh.isEnabled(false)||!mesh.morphTargetManager)continue;const manager=mesh.morphTargetManager;for(let i=0;i<manager.numTargets;i++){const target=manager.getTarget(i);if(Object.hasOwn(zero,target.name))targets.push(target)}}
 if(!targets.length)return null;const seed=nextPetFaceSeed();
 return {update(t,key,elapsed){const pose=petFacePose(species,t,key,elapsed,seed);for(const target of targets)target.influence=pose[target.name]},hide(){for(const target of targets)target.influence=0}};
}
