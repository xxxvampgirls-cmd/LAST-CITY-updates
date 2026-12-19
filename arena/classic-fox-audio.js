/* Original quiet companion foley and nonverbal yips. No downloads or speech. */
(function(g){
'use strict';
const rate=24000, tau=2*Math.PI, variants=5;
const clip=(x,l,h)=>Math.min(h,Math.max(l,x));
const cues=Object.freeze({
 summon:[287,.29,265,140,.30],alert:[193,.36,405,-118,.44],play:[212,.24,506,-156,.35],
 reunion:[324,.26,312,116,.23],victory:[466,.30,385,132,.31]
});
const keys=Object.keys(cues), cache=new WeakMap();
function watch(){
 const states=new WeakMap();
 return (fox,{local=false}={})=>{
  if(!fox?.visible){if(fox)states.delete(fox);return null;}
  const old=states.get(fox);
  if(old?.phase===fox.state&&old?.pose===fox.pose)return null;
  states.set(fox,{phase:fox.state,pose:fox.pose});
  if(!old)return null;
  if(local&&fox.state==='victory'&&old.phase!=='victory')return 'victory';
  if(local&&fox.state==='caution'&&old.phase!=='caution'&&old.phase!=='combat')return 'alert';
  if(local&&fox.pose==='reunion'&&old.pose!=='reunion')return 'reunion';
  if(fox.state==='follow'&&fox.pose==='play-bow'&&old.pose!=='play-bow')return 'play';
  return null;
 };
}
function render(kind,variant=0){
 const p=cues[kind];if(!p)return new Float32Array(0);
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
function buffer(c,kind,v){
 if(!cache.has(c))cache.set(c,Object.create(null));
 const bank=cache.get(c), key=kind+':'+v;
 if(!bank[key]){
  const pcm=render(kind,v), b=c.createBuffer(1,pcm.length,rate);
  b.getChannelData(0).set(pcm);bank[key]=b;
 }
 return bank[key];
}
function create(get){
 const observe=watch(), last=new WeakMap(), next=Object.create(null);
 let active=0,lastTime=-Infinity;
 function play(kind,source,{local=false,preview=false}={}){
  if(!cues[kind])return false;
  const s=get(), c=s.ctx;if(!s.on||!c||c.state!=='running'||!s.output||g.document?.hidden)return false;
  const d=source&&s.player?Math.hypot(source.x-s.player.x,source.y-s.player.y):0;
  const volume=(1-clip(d/320,0,1))**2/(1+d/115);
  const t=c.currentTime, ownEvent=local&&(kind==='summon'||kind==='victory');
  if(volume<.006||active>=(local?4:2))return true;
  if(!preview){
   const seen=source&&last.get(source);
   if(!ownEvent&&t-lastTime<(local?.47:.87)||t-(seen?.[kind]??-Infinity)<(kind==='play'?7:3.2))return true;
   if(source){const a=seen??Object.create(null);a[kind]=t;last.set(source,a);}
   lastTime=t;
  }
  const sample=c.createBufferSource(), gain=c.createGain(), pan=source&&s.player&&c.createStereoPanner?.();
  const v=next[kind]??0;next[kind]=(v+1)%variants;
  sample.buffer=buffer(c,kind,v);
  gain.gain.value=volume*cues[kind][1]*(local||preview?1:.62);
  sample.connect(gain);
  if(pan){pan.pan.value=clip(s.pan?.(source)??0,-.8,.8);gain.connect(pan).connect(s.output);}else gain.connect(s.output);
  ++active;sample.onended=()=>{--active;sample.disconnect();gain.disconnect();pan?.disconnect();};
  sample.start();return true;
 }
 return {play,observe(fox,opts){const k=observe(fox,opts);if(k)play(k,fox,opts);}};
}
g.ClassicFoxAudio=Object.freeze({create,watch,render});
})(window);
