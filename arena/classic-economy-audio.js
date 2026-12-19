/* Classic UI and reward signals. Original sound design; no samples, speech or network. */
(function (g) {
'use strict';
const rate=24000, tau=2*Math.PI;
const spec=Object.freeze({
 coin:{ms:173,bus:'fx',count:6,min:.094,gain:.61,peak:.50},
 buy:{ms:231,bus:'ui',count:3,min:.13,gain:.46,peak:.50},
 crack:{ms:357,bus:'ui',count:3,min:.22,gain:.55,peak:.55},
 hatch:{ms:518,bus:'ui',count:2,min:.30,gain:.47,peak:.52},
 reward:{ms:683,bus:'ui',count:2,min:.30,gain:.45,peak:.52},
 level:{ms:421,bus:'ui',count:3,min:.24,gain:.43,peak:.49}
});
const names=Object.keys(spec), banks=new WeakMap(), warming=new WeakSet();
const env=(t,attack,fall)=>Math.min(1,t/attack)*Math.exp(-t/fall);
function render(name, variant=0) {
 const s=Object.hasOwn(spec,name)?spec[name]:null;
 if(!s)return new Float32Array();
 variant=((Math.trunc(variant)%s.count)+s.count)%s.count;
 const a=new Float32Array(s.ms*24), length=s.ms/1000;
 let rng=((variant+23)*197371+names.indexOf(name)*931223)>>>0,lo=0,hi=0,peak=0;
 const tone=(t,offset,f,decay,attack=.005,sweep=0)=>{
   const u=t-offset;
   return u>0?env(u,attack,decay)*Math.sin(tau*(f*u+sweep*(1-Math.exp(-u*24)))):0;
 };
 const tick=(t,offset,decay)=>t>offset?env(t-offset,.0015,decay):0;
 const coinPitch=[1023,1109,1181,1049,1237,1133][variant%6];
 const shift=1+variant*.018;
 for(let i=0;i<a.length;i++){
  const t=i/rate;
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const n=rng/2147483648-1;
  lo+=(n-lo)*.064;hi+=(n-hi)*.39;
  const grit=hi-lo,air=n-hi;
  let x=0;
  switch(name){
   case 'coin':
    x=.39*tone(t,.002,coinPitch,.042,.002)+.25*tone(t,.002,coinPitch*1.58,.021,.002)
     +.17*tone(t,.001,coinPitch*2.30,.010,.001)+.27*grit*tick(t,0,.010)
     +.14*tone(t,.027,coinPitch*.81,.045,.002)+.09*air*tick(t,.027,.006);
    break;
   case 'buy':
    x=.36*tone(t,.001,265*shift,.029,.002)+.30*grit*tick(t,0,.011)
     +.29*tone(t,.048,493.88*shift,.057)+.16*tone(t,.075,659.25*shift,.048)
     +.08*tone(t,.085,991*shift,.029);
    break;
   case 'crack':
    x=.57*grit*tick(t,.018,.011)+.38*air*tick(t,.019,.007)
     +.39*grit*tick(t,.098+variant*.006,.018)+.26*air*tick(t,.101,.016)
     +.37*tone(t,.105,151*shift,.050,.003,.2)+.26*grit*tick(t,.174,.040)
     +.10*tone(t,.213,492*shift,.039);
    break;
   case 'hatch':
    x=.24*grit*tick(t,.009,.034)+.21*tone(t,.020,349.23*shift,.18,.036,.08)
     +.33*tone(t,.061,523.25*shift,.145,.024,.12)+.21*tone(t,.119,698.46*shift,.12,.018)
     +.12*tone(t,.196,1046.5*shift,.08,.019)+.095*tone(t,.243,1396.91*shift,.055,.009)
     +.07*air*tick(t,.116,.07);
    break;
   case 'reward':
    x=.26*tone(t,.022,329.63*shift,.21,.019)+.24*tone(t,.074,493.88*shift,.18,.012)
     +.33*tone(t,.152,659.25*shift,.175,.016)+.15*tone(t,.225,987.77*shift,.14,.014)
     +.09*grit*tick(t,.075,.018)+.09*tone(t,.255,1318.51*shift,.12,.013);
    break;
   case 'level':
    x=.23*tone(t,.008,294.33*shift,.105,.018)+.33*tone(t,.063,440*shift,.096,.02,.18)
     +.30*tone(t,.114,587.33*shift,.104,.018)+.13*tone(t,.155,880*shift,.076,.009)
     +.095*grit*tick(t,.036,.045);
    break;
  }
  x*=Math.min(1,Math.max(0,(length-t)/.044));a[i]=x;peak=Math.max(peak,Math.abs(x));
 }
 const factor=s.peak/Math.max(.001,peak);
 for(let i=0;i<a.length;i++)a[i]*=factor;
 return a;
}
function limiter() {
 const last=Object.create(null);
 return (name,at)=>{
  if(!Object.hasOwn(spec,name)||!Number.isFinite(at)||at-(last[name]??-Infinity)<spec[name].min)return false;
  last[name]=at;return true;
 };
}
function buffer(ctx,name,variant) {
 if(!banks.has(ctx))banks.set(ctx,Object.create(null));
 const b=banks.get(ctx),key=name+':'+variant;
 if(!b[key]){
  const pcm=render(name,variant),node=ctx.createBuffer(1,pcm.length,rate);
  node.getChannelData(0).set(pcm);b[key]=node;
 }
 return b[key];
}
function warm(ctx) {
 if(!ctx||warming.has(ctx))return;
 warming.add(ctx);
 const queue=names.flatMap(name=>Array.from({length:spec[name].count},(_,i)=>[name,i]));
 const defer=f=>g.requestIdleCallback?g.requestIdleCallback(f,{timeout:500}):g.setTimeout(f,85);
 const next=()=>{if(ctx.state!=='closed'&&queue.length){buffer(ctx,...queue.shift());if(queue.length)defer(next);}};
 defer(next);
}
function create(read) {
 const admit=limiter(), cursor=Object.create(null);
 let active=0,coinVoices=0;
 return {play(name){
  const s=Object.hasOwn(spec,name)?spec[name]:null,v=read(),c=v?.ctx;
  if(!s||!v?.on||c?.state!=='running'||v.level?.[s.bus]===0||document.hidden)return false;
  const out=v.output?.(s.bus);
  if(!out)return false;
  const isCoin=name==='coin';
  if(active>=5||(isCoin&&coinVoices>=2)||!admit(name,c.currentTime))return true;
  const i=cursor[name]??0,voice=c.createBufferSource(),gain=c.createGain();
  cursor[name]=(i+1)%s.count;
  voice.buffer=buffer(c,name,i);gain.gain.value=s.gain;
  voice.connect(gain);gain.connect(out);
  active++;if(isCoin)coinVoices++;
  voice.onended=()=>{active--;if(isCoin)coinVoices--;voice.disconnect();gain.disconnect();};
  voice.start();return true;
 }};
}
g.ClassicEconomyAudio=Object.freeze({create,render,limiter,warm});
})(window);
