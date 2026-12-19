/* Original quiet, positional companion foley. No downloads or speech. */
(function(g){
'use strict';
const rate=24000, tau=2*Math.PI, variants=5;
const clip=(x,l,h)=>Math.min(h,Math.max(l,x));
const cues=Object.freeze({
 summon:[287,.29,265,140,.30],alert:[193,.36,405,-118,.44],play:[212,.24,506,-156,.35],
 reunion:[324,.26,312,116,.23],victory:[466,.30,385,132,.31]
});
// Duration (ms), FX trim and stroke spacing. The fox keeps its original bank.
const profiles={
 cat:{summon:[218,.23,[0,.077]],alert:[165,.24,[0]],play:[194,.18,[0,.065]],reunion:[244,.19,[0,.078]],victory:[328,.20,[0,.102,.215]]},
 owl:{summon:[294,.23,[0,.106]],alert:[241,.22,[0,.087]],play:[256,.17,[0,.092]],reunion:[281,.18,[0,.112]],victory:[367,.21,[0,.107,.212]]},
 panda:{summon:[252,.24,[0,.106]],alert:[205,.23,[0,.074]],play:[233,.17,[0,.112]],reunion:[263,.18,[0,.117]],victory:[355,.20,[0,.127,.241]],
  nibble:[244,.18,[0,.077,.163]],greet:[262,.16,[0,.127]]},
 polar:{summon:[278,.20,[0,.115]],alert:[227,.21,[0,.101]],play:[247,.15,[0,.091]],reunion:[302,.17,[0,.144]],victory:[389,.18,[0,.137,.267]]},
 smile:{summon:[234,.19,[0,.098]],alert:[176,.18,[0]],play:[247,.15,[0,.086]],reunion:[238,.16,[0,.117]],victory:[322,.18,[0,.115,.228]],greet:[229,.12,[0,.103]]}
};
const speciesId=k=>Object.hasOwn(profiles,k)?k:'fox';
const entry=(species,kind)=>Object.hasOwn(species==='fox'?cues:profiles[species],kind)?(species==='fox'?cues:profiles[species])[kind]:null;
const keys=Object.keys(cues), cache=new WeakMap();
function watch(){
 const states=new WeakMap();
 return (fox,{local=false}={})=>{
  if(!fox?.visible){if(fox)states.delete(fox);return null;}
  const species=speciesId(fox.species), old=states.get(fox), calm=fox.state==='follow'&&!fox.moving&&!(fox.speed>3)&&!fox.coinGoal;
  const greeting=calm&&fox.social?.pose==='greet';
  if(old?.species===species&&old.phase===fox.state&&old.pose===fox.pose&&old.greeting===greeting)return null;
  states.set(fox,{phase:fox.state,pose:fox.pose,greeting,species});
  if(!old||old.species!==species)return null;
  if(local&&fox.state==='victory'&&old.phase!=='victory')return 'victory';
  if(local&&fox.state==='caution'&&old.phase!=='caution'&&old.phase!=='combat')return 'alert';
  if(local&&fox.pose==='reunion'&&old.pose!=='reunion')return 'reunion';
  if(local&&(species==='panda'||species==='smile')&&greeting&&!old.greeting)return 'greet';
  if(local&&species==='panda'&&calm&&!fox.social&&fox.pose==='groom'&&old.pose!=='groom')return 'nibble';
  if(fox.state==='follow'&&fox.pose==='play-bow'&&old.pose!=='play-bow')return 'play';
  return null;
 };
}
function renderFoley(species,kind,i,p){
 const [ms,,strokes]=p, pcm=new Float32Array(ms*24);
 const dur=ms/1000, detune=1+(i-2)*.037;
 let seed=(0x150604+((i+1)*0x638751)+(ms*193))>>>0, lo=0, band=0, peak=0;
 const shape=(u,k)=>u<0?0:Math.min(1,u/.009)**1.45*Math.exp(-u/k);
 for(let n=0;n<pcm.length;n++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const t=n/rate, w=seed/2147483648-1;
  lo+=(w-lo)*.037;band+=(w-band)*.34;
  let a=0;
  for(let j=0;j<strokes.length;j++){
   const u=t-strokes[j]*(1+(i-2)*.029), p0=detune*(1-j*.075);
   if(u<0)continue;
   if(species==='cat'){
    const paw=shape(u,.029)*(.78*lo+.27*band+.43*Math.sin(tau*184*p0*u));
    const bell=shape(u-.015,.054)*(.68*Math.sin(tau*1187*p0*u)+.36*Math.sin(tau*1679*p0*u));
    a+=(paw+(kind==='alert'?.53:.31)*bell)*(1-j*.18);
   }else if(species==='owl'){
    const wing=shape(u,.052)*(.98*lo+.46*(band-lo))*(.85+.14*Math.sin(tau*34*u));
    const hollow=shape(u-.032,.054)*Math.sin(tau*(416*p0*u-191*u*u))*.50;
    a+=(wing+hollow)*(1-j*.14);
   }else if(species==='smile'){
    const petals=shape(u,.038)*(.43*(w-band)+.57*(band-lo)+.35*lo);
    const soft=shape(u-.012,.047)*(.40*Math.sin(tau*(285*p0*u-240*u*u))+.19*Math.sin(tau*611*p0*u));
    a+=(petals+soft)*(1-j*.22);
   }else if(species==='polar'){
    const snow=shape(u,.037)*(.68*band+.54*(band-lo)+.22*(w-band));
    const cloth=shape(u-.022,.049)*(.64*lo+.27*(band-lo));
    const paw=shape(u,.023)*.28*Math.sin(tau*(108*p0*u-124*u*u));
    a+=(snow+cloth+paw)*(1-j*.15);
   }else if(kind==='nibble'){
    const snap=shape(u,.012)*(.76*(w-band)+.61*(band-lo));
    const splits=shape(u-.012,.019)*(.59*band+.19*Math.sin(tau*687*p0*u));
    a+=(snap+splits)*(1-j*.10);
   }else{
    const pad=shape(u,.036)*(.82*lo+.64*Math.sin(tau*(146*p0*u-266*u*u))+.28*Math.sin(tau*248*p0*u));
    const scarf=shape(u-.013,.036)*.40*(band-lo);
    a+=(pad+scarf)*(1-j*.13);
   }
  }
  pcm[n]=a*clip((dur-t)/.042,0,1);peak=Math.max(peak,Math.abs(pcm[n]));
 }
 const gain=.57/Math.max(.001,peak);
 for(let n=0;n<pcm.length;n++)pcm[n]*=gain;
 return pcm;
}
function render(kind,variant=0,species='fox'){
 species=speciesId(species);
 const p=entry(species,kind);
 if(species!=='fox')return p?renderFoley(species,kind,clip(Math.trunc(variant)||0,0,4),p):new Float32Array(0);
if(!p)return new Float32Array(0);
 const [ms,,base,slide,air]=p, i=clip(Math.trunc(variant)||0,0,4);
 const pcm=new Float32Array(ms*24), detune=1+(i-2)*.046;
 let seed=(0x433cb3*(i+12)+0x19a93*(keys.indexOf(kind)+55))>>>0, lo=0, hi=0, peak=0;
 function chirrup(t,when,stretch,pitch){
  const u=(t-when)/stretch;if(u<0)return 0;
  const vibrato=.035*Math.sin(tau*31*u);
  const q=tau*(detune*pitch*(base*u+slide*(u-Math.atan(27*u)/27))+vibrato);
  const envelope=Math.min(1,u/.011)**1.6*Math.exp(-u/.050);
  return envelope*(.46*Math.sin(q)+.23*Math.sin(2*q+.29*Math.sin(3*q))+.18*Math.sin(3*q)+.10*Math.sin(5*q)+air*(hi-lo));
 }
 for(let n=0;n<pcm.length;n++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1,t=n/rate;
  lo+=(white-lo)*.065;hi+=(white-hi)*.38;
  const rustle=(.44*lo+.25*(hi-lo))*Math.min(t/.012,1)*Math.exp(-t/.047);
  let sample;
  if(kind==='summon')sample=.55*rustle+.72*chirrup(t,.030,1.35,.82);
  else if(kind==='alert')sample=.25*rustle+.84*chirrup(t,.005,.68,1)+.34*chirrup(t,.079,.63,1.16);
  else if(kind==='play')sample=.69*rustle+.64*chirrup(t,.038,.69,.91);
  else if(kind==='reunion')sample=.23*rustle+.66*chirrup(t,.021,1,.91)+.56*chirrup(t,.119,1.10,1.16);
  else sample=.25*rustle+.69*chirrup(t,.017,.86,.85)+.55*chirrup(t,.106,.86,1.1)+.48*chirrup(t,.206,1.22,1.29);
  pcm[n]=sample*clip((ms/1000-t)/.031,0,1);peak=Math.max(peak,Math.abs(pcm[n]));
 }
 const gain=.62/Math.max(.001,peak);
 for(let n=0;n<pcm.length;n++)pcm[n]*=gain;
 return pcm;
}
function buffer(c,kind,v,species){
 if(!cache.has(c))cache.set(c,Object.create(null));
 const bank=cache.get(c), key=species+':'+kind+':'+v;
 if(!bank[key]){
  const pcm=render(kind,v,species), b=c.createBuffer(1,pcm.length,rate);
  b.getChannelData(0).set(pcm);bank[key]=b;
 }
 return bank[key];
}
function create(get){
 const observe=watch(), last=new WeakMap(), next=Object.create(null);
 let active=0,lastTime=-Infinity;
 function play(kind,source,{local=false,preview=false,species:requested}={}){
  const species=speciesId(requested??source?.species),p=entry(species,kind);if(!p)return false;
  const s=get(), c=s.ctx;if(!s.on||!c||c.state!=='running'||!s.output||g.document?.hidden)return false;
  const d=source&&s.player?Math.hypot(source.x-s.player.x,source.y-s.player.y):0;
  const volume=(1-clip(d/320,0,1))**2/(1+d/115);
  const t=c.currentTime, ownEvent=local&&(kind==='summon'||kind==='victory'),quiet=kind==='nibble'||kind==='greet';
  if(volume<.006||active>=(local?4:2))return true;
  if(!preview){
   const seen=source&&last.get(source);
   if(!ownEvent&&t-lastTime<(local?.47:.87)||t-(seen?.[kind]??-Infinity)<(quiet?8:kind==='play'?7:3.2))return true;
   if(source){const a=seen??Object.create(null);a[kind]=t;last.set(source,a);}
   lastTime=t;
  }
  const sample=c.createBufferSource(), gain=c.createGain(), pan=source&&s.player&&c.createStereoPanner?.();
  const key=species+':'+kind,v=next[key]??0;next[key]=(v+1)%variants;
  sample.buffer=buffer(c,kind,v,species);
  gain.gain.value=volume*p[1]*(local||preview?1:.62);
  sample.connect(gain);
  if(pan){pan.pan.value=clip(s.pan?.(source)??0,-.8,.8);gain.connect(pan).connect(s.output);}else gain.connect(s.output);
  ++active;sample.onended=()=>{--active;sample.disconnect();gain.disconnect();pan?.disconnect();};
  sample.start();return true;
 }
 return {play,observe(fox,opts){const k=observe(fox,opts);if(k)play(k,fox,opts);}};
}
g.ClassicFoxAudio=Object.freeze({create,watch,render});
})(window);
