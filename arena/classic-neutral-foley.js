/* Original neutral creature foley: crumbling pebbles, struck crystal and bells. */
(function(g){
'use strict';
const rate=24000, tau=2*Math.PI, variants=5;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const banks=Object.freeze({
 golem:Object.freeze({step:[201,.28,285,.35],attack:[276,.45,465,.52],death:[579,.47,575,1.1]}),
 guardian:Object.freeze({step:[194,.25,280,.38],attack:[316,.46,505,.60],warning:[705,.55,610,1.4],impact:[547,.51,625,.8],death:[641,.51,650,1.2]})
});
const cache=new WeakMap();
function species(z){
 return z?.kind==='guardian'?'guardian':z?.kind==='camp'&&z.type==='blue'&&z.name==='Энергоголем'?'golem':null;
}
function supported(id,kind){return Object.hasOwn(banks,id)&&Object.hasOwn(banks[id],kind);}
function render(id,kind,variant=0){
 if(!supported(id,kind))return new Float32Array(0);
 const i=clamp(Math.trunc(variant)||0,0,variants-1), guardian=id==='guardian';
 const [ms]=banks[id][kind], pcm=new Float32Array(ms*24), v=1+(i-2)*.032;
 let seed=(0x4ef4db1*(i+13)+(guardian?4191:6077)*ms)>>>0,lo=0,hi=0,max=0;
 function struck(t,start,f,scale,decay){
  const u=t-start;if(u<0)return 0;
  return Math.min(1,u/.006)*Math.exp(-u/decay)*Math.sin(tau*(v*f*u+scale*(1-Math.exp(-u*20))));
 }
 for(let n=0;n<pcm.length;n++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1,t=n/rate;
  lo+=(white-lo)*.04;hi+=(white-hi)*.24;
  const grit=hi-lo, chink=white-hi;
  let x;
  if(kind==='step'){
   x=(guardian?.28:.39)*struck(t,0,guardian?94:65,.38,.045)
    +(guardian?.19:.53)*grit*Math.exp(-t/.048)
    +.17*struck(t,.027,guardian?608:174,.07,.030)+.13*lo*Math.exp(-t/.081);
  }else if(kind==='attack'){
   x=.47*struck(t,.015,guardian?110:76,.41,.055)+.32*grit*Math.exp(-t/.044)
    +.21*chink*Math.exp(-t/.015)+.31*struck(t,.033,guardian?532:227,.11,.061)
    +.22*struck(t,.092,guardian?802:408,-.17,.054);
  }else if(kind==='warning'){
   const tremolo=.74+.26*Math.sin(tau*(4*t+9*t*t));
   const body=.49*struck(t,.012,171,.49,.24)+.22*struck(t,.102,355,.49,.21)+.18*struck(t,.22,602,.44,.20);
   x=tremolo*body+.12*grit*Math.min(1,t/.15)*Math.exp(-t/.27)+.20*struck(t,.41,883,.29,.11);
  }else if(kind==='impact'){
   x=.49*struck(t,0,53,.4,.151)+.24*lo*Math.exp(-t/.178)+.41*struck(t,.022,190,.28,.125)
    +.21*struck(t,.055,417,-.17,.14)+.15*struck(t,.089,747,.19,.115)+.26*grit*Math.exp(-t/.073);
  }else{
   x=.45*struck(t,0,guardian?59:43,.65,.165)+.43*grit*Math.exp(-t/.18)
    +.27*struck(t,.056,guardian?382:92,.37,.115)+.28*struck(t,.137+i*.006,guardian?610:142,.31,.085)
    +.15*struck(t,.252,guardian?247:53,-.16,.08)+.11*chink*Math.exp(-t/.027);
  }
  pcm[n]=x*Math.min(1,t/.005)*clamp((ms/1000-t)/.039,0,1);max=Math.max(max,Math.abs(pcm[n]));
 }
 const gain=(kind==='step'?.54:.69)/Math.max(max,.001);
 for(let n=0;n<pcm.length;n++)pcm[n]*=gain;
 return pcm;
}
function buffer(c,id,k,v){
 if(!cache.has(c))cache.set(c,Object.create(null));
 const b=cache.get(c), key=id+':'+k+':'+v;
 if(!b[key]){
  const wave=render(id,k,v),sample=c.createBuffer(1,wave.length,rate);
  sample.getChannelData(0).set(wave);b[key]=sample;
 }
 return b[key];
}
function create(get){
 const latest=new WeakMap(), global=Object.create(null), next=Object.create(null);
 let active=0;
 function play(id,kind,source=null,{local=false,preview=false}={}){
  if(!supported(id,kind))return false;
  const s=get(),c=s.ctx;if(!s.on||!c||c.state!=='running'||!s.output||g.document?.hidden)return false;
  const [,gain,radius,repeat]=banks[id][kind];
  const d=source&&s.player?Math.hypot(source.x-s.player.x,source.y-s.player.y):0;
  const v=(1-clamp(d/radius,0,1))**2/(1+d/170), priority=kind==='warning'||kind==='impact'||kind==='death';
  if(v<.005||active>=(priority?8:5))return true;
  const key=id+':'+kind,t=c.currentTime;
  if(!preview){
   const times=source&&(latest.get(source)??Object.create(null));
   if(times&&t-(times[kind]??-Infinity)<repeat||!local&&t-(global[key]??-Infinity)<(kind==='step'?.19:.1))return true;
   if(times){times[kind]=t;latest.set(source,times);}
   global[key]=t;
  }
  const sample=c.createBufferSource(), volume=c.createGain(), pan=source&&s.player&&c.createStereoPanner?.(), i=next[key]??0;
  next[key]=(i+1)%variants;sample.buffer=buffer(c,id,kind,i);
  volume.gain.value=v*gain*(local||preview?1:.79);
  sample.connect(volume);
  if(pan){pan.pan.value=clamp(s.pan?.(source)??0,-.85,.85);volume.connect(pan).connect(s.output);}else volume.connect(s.output);
  ++active;sample.onended=()=>{--active;sample.disconnect();volume.disconnect();pan?.disconnect();};sample.start();
  return true;
 }
 return {play};
}
g.ClassicNeutralFoley=Object.freeze({create,render,species,supported});
})(window);
