// Original visual-only scheduler: a renderer reads snapshots, never gameplay.
const META=Object.freeze({
 impact:[.32,18,false],trail:[.24,10,false],zone:[1.4,22,true],wave:[.72,26,true],
 shield:[1.6,12,false],dash:[.38,14,false],slow:[1.2,10,true],respawn:[1.1,32,true]
});
const QUALITY=Object.freeze({low:[.25,180],medium:[.55,330],high:[1,600],ultra:[1,1000]});
const finite=Number.isFinite;
const capacity=(v,n)=>{if(!Number.isSafeInteger(v)||v<0||v>n)throw RangeError('invalid effect capacity');return v};
const makeRecord=()=>({position:[0,0,0]});

export class EffectFactory {
 constructor({quality='high',maxEffects=48,maxParticles=256}={}){
  this.maxEffects=capacity(maxEffects,4096);this.maxParticles=capacity(maxParticles,65536);
  if(!Object.hasOwn(QUALITY,quality))throw RangeError('invalid quality');
  this.quality=quality;this.scale=1;this._slots=Array.from({length:this.maxEffects},makeRecord);this._active=[];this._free=[];
  this.reset();
 }
 reset(){
  this._active.length=0;this._free.length=0;
  for(let i=this.maxEffects-1;i>=0;i--)this._free.push(i);
  this._next=0;this._particleCount=0;this._accepted=0;this._suppressed=0;this._rejected=0;this._evicted=0;this._expired=0;this._peakEffects=0;this._peakParticles=0;
 }
 setQuality(quality){
  if(!Object.hasOwn(QUALITY,quality))throw RangeError('invalid quality');
  this.quality=quality;this._rebudget();return this;
 }
 // May be driven by measured frame pacing; never affects effect lifetime.
 setAdaptiveScale(scale=1){
  if(!finite(scale)||scale<0||scale>1)throw RangeError('invalid adaptive scale');
  this.scale=scale;this._rebudget();return this;
 }
 _rent(slot){return this._slots[slot]}
 _remove(i){
  const slot=this._active[i];this._active.splice(i,1);this._free.push(slot);
 }
 _rebudget(){
  const [mult,far]=QUALITY[this.quality];let left=this.maxParticles;this._particleCount=0;
  // Reserve particles for critical cues first; keep all visible logical envelopes.
  for(const critical of [true,false])for(const slot of this._active){
   const e=this._slots[slot],meta=META[e.kind];if(meta[2]!==critical)continue;
   const fade=e.distance>far?0:e.distance>far*.6?.55:1;
   e.particleBudget=Math.min(left,Math.floor(meta[1]*mult*this.scale*fade));
   left-=e.particleBudget;this._particleCount+=e.particleBudget;
  }
  this._peakParticles=Math.max(this._peakParticles,this._particleCount);
 }
 emit(kind,options={}){
  if(!Object.hasOwn(META,kind)||!options||typeof options!=='object'){this._rejected++;return null}
  const meta=META[kind],{x=0,y=0,z=0,team=0,seed=0,rotation=0,variant='default',distance=0,duration=meta[0]}=options;
  if(![x,y,z,rotation,distance,duration].every(finite)||distance<0||duration<=0||duration>60||
     !Number.isSafeInteger(seed)||!Number.isSafeInteger(team)||team<0||team>2||typeof variant!=='string'||variant.length>64){
   this._rejected++;return null;
  }
  // Critical cues retain their envelope even at zero particles. Far cosmetics can be skipped.
  if(!meta[2]&&distance>QUALITY[this.quality][1]){this._suppressed++;return null}
  if(!this._free.length){
   // Critical cues may replace oldest cosmetic; never exceed cap or revoke another critical cue.
   const index=meta[2]?this._active.findIndex(i=>!META[this._slots[i].kind][2]):-1;
   if(index<0){this._rejected++;return null}
   this._remove(index);this._evicted++;
  }
  const slot=this._free.pop(),e=this._rent(slot);
  e.id=++this._next;e.kind=kind;e.team=team;e.age=0;e.duration=duration;e.position[0]=x;e.position[1]=y;e.position[2]=z;e.rotation=rotation;e.variant=variant;e.seed=seed;e.distance=distance;e.particleBudget=0;
  this._active.push(slot);this._accepted++;this._peakEffects=Math.max(this._peakEffects,this._active.length);this._rebudget();return e.id;
 }
 step(dt){
  if(!finite(dt)||dt<0)throw RangeError('invalid timestep');
  let removed=false;
  for(let i=this._active.length-1;i>=0;i--){
   const e=this._slots[this._active[i]];
   e.age=Math.min(e.duration,e.age+dt);
   if(e.age>=e.duration){this._remove(i);this._expired++;removed=true}
  }
  if(removed)this._rebudget();
 }
 snapshot(){
  return {effects:this._active.map(slot=>{
   const e=this._slots[slot];
   return {id:e.id,kind:e.kind,team:e.team,age:e.age,duration:e.duration,progress:e.age/e.duration,position:[...e.position],rotation:e.rotation,variant:e.variant,seed:e.seed,particleBudget:e.particleBudget}
  }),stats:{quality:this.quality,adaptiveScale:this.scale,active:this._active.length,particles:this._particleCount,maxEffects:this.maxEffects,maxParticles:this.maxParticles,poolCapacity:this._slots.length,accepted:this._accepted,suppressed:this._suppressed,rejected:this._rejected,evicted:this._evicted,expired:this._expired,peakEffects:this._peakEffects,peakParticles:this._peakParticles}};
 }
}
