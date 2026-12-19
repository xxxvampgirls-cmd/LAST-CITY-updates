/* Original Classic ranged attacks. No samples, voices or network requests. */
(function(g){
'use strict';
const rate=24000, tau=2*Math.PI;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const profiles=Object.freeze({
 arrowLaunch:{length:.17,peak:.63,gain:.49,radius:510,near:142,gap:.075,repeat:.3},
 arrowImpact:{length:.195,peak:.62,gain:.43,radius:480,near:136,gap:.07,repeat:.1},
 spellLaunch:{length:.245,peak:.58,gain:.46,radius:530,near:157,gap:.085,repeat:.3},
 spellImpact:{length:.315,peak:.65,gain:.46,radius:500,near:150,gap:.09,repeat:.1}
});
const kinds=Object.keys(profiles), variants=5;
const buffers=new WeakMap(), warming=new WeakSet();
function role(source){
 if(source?.kind!=='hero')return null;
 return source.spec?.role==='Стрелок'?'arrow':source.spec?.role==='Маг'?'spell':null;
}
function render(kind,variant=0){
 const p=profiles[kind];if(!p)return new Float32Array(0);
 const i=clamp(Math.trunc(variant)||0,0,variants-1), detune=1+(i-2)*.036;
 const wave=new Float32Array(Math.ceil(rate*p.length));
 let seed=((i+1)*0x781ccb1f+(kinds.indexOf(kind)+1)*0xa9957)>>>0, low=0,mid=0,peak=0;
 function ring(t,delay,hz,glide,decay){
  const u=t-delay;
  return u<0?0:Math.min(1,u/.004)*Math.exp(-u/decay)*Math.sin(tau*(hz*detune*u+glide*(1-Math.exp(-u*24))));
 }
 for(let n=0;n<wave.length;n++){
  const t=n/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1;
  low+=(white-low)*.037;mid+=(white-mid)*.34;
  const air=mid-low, splinter=white-mid;
  let sample;
  if(kind==='arrowLaunch'){
   // A plucked bowstring, finger snap, and a short fletching flutter.
   const u=Math.max(t-.014,0);
   sample=.48*ring(t,0,134,.11,.034)+.30*ring(t,.001,276,.07,.017)+.16*ring(t,0,521,.08,.010)
    +.23*splinter*Math.exp(-t/.008)
    +.35*air*Math.min(1,u/.018)*Math.exp(-u/.043)*(.73+.27*Math.sin(tau*(74*u-110*u*u)));
  }else if(kind==='arrowImpact'){
   // A dry point, a low body transient, then a quiet shaft rattle.
   sample=.53*ring(t,0,91,.20,.045)+.25*ring(t,0,154,.09,.021)
    +(.33*air+.19*splinter)*Math.exp(-t/.018)+.20*ring(t,.028,282,.08,.022)
    +.09*ring(t,.052+i*.002,410,.09,.018);
  }else if(kind==='spellLaunch'){
   // An inhaling mana sweep and harmonics that bloom outward instead of clicking.
   const rise=Math.min(1,t/.032)*Math.exp(-t/.104);
   sample=rise*(.35*Math.sin(tau*detune*(214*t+450*t*t))
    +.19*Math.sin(tau*detune*(324*t+630*t*t)+.65*Math.sin(tau*26*t))+.22*air)
    +.20*ring(t,.07,804,.19,.059)+.13*ring(t,.11,1107,-.13,.048);
  }else{
   // A compact energy bloom with a glassy tail, separate from wood/body impact.
   sample=.49*ring(t,0,106,.77,.063)+.22*ring(t,.01,242,-.16,.069)
    +.21*ring(t,.03,780,-.19,.081)+.17*ring(t,.066,1185,-.28,.065)
    +.10*ring(t,.098,1579,-.31,.052)+(.34*air+.13*splinter)*Math.exp(-t/.05);
  }
  wave[n]=sample*Math.min(1,t/.003)*clamp((p.length-t)/.025,0,1);
  peak=Math.max(peak,Math.abs(wave[n]));
 }
 const trim=p.peak/Math.max(.001,peak);
 for(let n=0;n<wave.length;n++)wave[n]*=trim;
 return wave;
}
function spatial(kind,source,listener,pan=0){
 const p=profiles[kind];if(!p)return {gain:0,pan:0};
 const d=source&&listener?Math.hypot(source.x-listener.x,source.y-listener.y):0;
 return {gain:(1-clamp(d/p.radius,0,1))**2/(1+d/p.near),pan:clamp(Number(pan)||0,-.85,.85)};
}
function makeLimiter(){
 const last=Object.create(null),sourceTimes=new WeakMap();
 return (kind,source,t,local=false)=>{
  const p=profiles[kind];if(!p||!Number.isFinite(t)||t-(last[kind]??-Infinity)<p.gap*(local?.58:1))return false;
  if(source&&typeof source==='object'){
   const times=sourceTimes.get(source)??Object.create(null);
   if(t-(times[kind]??-Infinity)<p.repeat)return false;
   times[kind]=t;sourceTimes.set(source,times);
  }
  last[kind]=t;return true;
 };
}
function buffer(ctx,kind,index){
 if(!buffers.has(ctx))buffers.set(ctx,Object.create(null));
 const bank=buffers.get(ctx), key=kind+':'+index;
 if(!bank[key]){
  const wave=render(kind,index), b=ctx.createBuffer(1,wave.length,rate);
  b.getChannelData(0).set(wave);bank[key]=b;
 }
 return bank[key];
}
function warm(ctx){
 if(!ctx||warming.has(ctx))return;
 warming.add(ctx);
 let j=0;
 const idle=f=>g.requestIdleCallback?g.requestIdleCallback(f,{timeout:1100}):g.setTimeout(f,110);
 function step(){
  if(ctx.state==='closed')return;
  buffer(ctx,kinds[j%kinds.length],Math.floor(j/kinds.length));
  if(++j<kinds.length*variants)idle(step);
 }
 g.setTimeout(()=>idle(step),160);
}
function create(get){
 const admit=makeLimiter(), cursor=Object.create(null);
 let active=0;
 function play(kind,source,{local=false,emitter=source}={}){
  const p=profiles[kind],s=get(),c=s.ctx;
  if(!p||!s.on||!c||c.state!=='running'||!s.output||g.document?.hidden)return false;
  const v=spatial(kind,source,s.player,source?s.pan?.(source):0);
  if(v.gain<.006||active>=(local?8:6)||!admit(kind,emitter,c.currentTime,local))return true;
  const n=c.createBufferSource(), gain=c.createGain();
  const pan=source&&s.player&&c.createStereoPanner?.();
  const i=cursor[kind]??0;cursor[kind]=(i+1)%variants;
  n.buffer=buffer(c,kind,i);gain.gain.value=p.gain*v.gain*(local?1:.76);
  n.connect(gain);
  if(pan){pan.pan.value=v.pan;gain.connect(pan).connect(s.output);}else gain.connect(s.output);
  ++active;n.onended=()=>{--active;n.disconnect();gain.disconnect();pan?.disconnect();};
  n.start();return true;
 }
 return {play};
}
g.ClassicRangedAudio=Object.freeze({create,role,render,makeLimiter,spatial,warm});
})(window);
