/* Original Classic ability motifs. No speech, downloads, or shared samples. */
(function(g){
'use strict';
const hz=24000, tau=Math.PI*2, variants=3;
const limit=(x,min,max)=>Math.min(max,Math.max(min,x));
const profiles=Object.freeze([
 // Name, body frequency, overtone ratio, glide, texture, pulse Hz, ring balance.
 ['Цветение клинка',178,2.42, .82,.21,25,.52],
 ['Лунная буря',76,1.51,-.43,.41,13,.24],
 ['Щит рассвета',148,1.33, .22,.11,9,.66],
 ['Глаз ворона',169,3.67,1.28,.48,39,.34],
 ['Солнечная вспышка',208,2.99, .56,.18,17,.75],
 ['Ярость тени',64,2.13,-.90,.49,21,.19],
 ['Жало бездны',119,4.08,1.30,.38,32,.37],
 ['Крепость Кицунэ',192,1.50, .18,.13,11,.61],
 ['Каскад синдиката',101,3.22, .70,.31,58,.40],
 ['Дыхание дракона',58,1.42,-.29,.61,7,.23],
 ['Багровое затмение',92,2.51,-.73,.32,15,.44]
].map(p=>Object.freeze(p)));
const cache=new WeakMap(), warming=new WeakSet();
function render(id,stage,variant=0){
 const p=profiles[id];if(!p||!['cast','contact'].includes(stage))return new Float32Array(0);
 const contact=stage==='contact', ms=(contact?375:223)+id*(contact?7:5), length=ms/1000, n=ms*24;
 const samples=new Float32Array(n),[,base,ratio,glide,texture,pulse,ring]=p;
 const v=limit(Math.trunc(variant)||0,0,2), f=base*(1+(v-1)*.026);
 let seed=(0x18d63c19*(1+id)+0x11e72b*(v+5)+(contact?0x5e1ab:0))>>>0, low=0,mid=0,peak=0;
 const tone=(t,k,g)=>Math.sin(tau*(f*k*t+g*(1-Math.exp(-t*16))));
 for(let i=0;i<n;i++){
  const t=i/hz;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1;
  low+=(white-low)*.032;mid+=(white-mid)*.28;
  const grit=mid-low;
  const mod=.76+.24*Math.sin(tau*pulse*t);
  let x;
  if(contact){
   const tail=Math.max(0,t-.027);
   x=Math.exp(-t/(.066+.078*ring))*(.6*tone(t,1,glide*.48)+.23*tone(t,ratio,glide*.68))+
     texture*(1.12*grit+.53*low)*Math.exp(-t/.093)*mod+
     ring*.34*Math.min(1,tail/.012)*tone(tail,ratio*1.7,-glide*.38)*Math.exp(-tail/.107);
  }else{
   const rise=Math.min(1,t/(.056+.018*ring)), time=t+.004;
   x=rise*Math.exp(-t/.105)*(.47*tone(time,1,glide)+.41*ring*tone(time,ratio,glide*.86)+
     texture*(.86*grit+.24*low)*mod+.10*tone(t,1.5,-glide*.43));
  }
  samples[i]=x*Math.min(1,t/.004)*limit((length-t)/.037,0,1);
  peak=Math.max(peak,Math.abs(samples[i]));
 }
 const scale=(contact?.69:.61)/Math.max(.001,peak);
 for(let i=0;i<n;i++)samples[i]*=scale;
 return samples;
}
function buffer(c,index,stage,i){
 if(!cache.has(c))cache.set(c,Object.create(null));
 const b=cache.get(c), key=index+':'+stage+':'+i;
 if(!b[key]){
  const pcm=render(index,stage,i), audio=c.createBuffer(1,pcm.length,hz);
  audio.getChannelData(0).set(pcm);b[key]=audio;
 }
 return b[key];
}
function warm(c){
 if(!c||warming.has(c))return;
 warming.add(c);let i=0;
 const idle=f=>g.requestIdleCallback?g.requestIdleCallback(f,{timeout:1300}):g.setTimeout(f,130);
 function step(){
  if(c.state==='closed')return;
  buffer(c,i>>1,i%2?'contact':'cast',0);
  if(++i<2*profiles.length)idle(step);
 }
 g.setTimeout(()=>idle(step),400);
}
function create(get){
 const refined=!/[?&]phase9=0(?:&|$)/.test(g.location?.search||'');
 const delivered=new WeakSet(), cycle=Object.create(null), last=Object.create(null);
 let voices=0;
 function play(event,source,stage,{local=false}={}){
  const index=event?.index, s=get(), c=s.ctx, confirm=stage==='contact';
  if(!profiles[index]||!s.on||!s.output||!c||c.state!=='running'||g.document?.hidden)return false;
  if(confirm&&delivered.has(event))return true;
  const d=source&&s.player?Math.hypot(source.x-s.player.x,source.y-s.player.y):0;
  const v=(1-limit(d/670,0,1))**2/(1+d/180);
  if(v<.005)return true;
  if(voices>=(local?7:5)||!local&&c.currentTime-(last[stage]??-Infinity)<.092)return true;
  if(confirm)delivered.add(event);
  if(!local)last[stage]=c.currentTime;
  const id=index+':'+stage, i=cycle[id]??0;cycle[id]=(i+1)%variants;
  const sample=c.createBufferSource(), volume=c.createGain(), pan=source&&s.player&&c.createStereoPanner?.();
  sample.buffer=buffer(c,index,stage,i);// Reduce crowd build-up while retaining the local contact transient.
  const gain=v*(confirm?.50:.45)*(local?1:.74);
  volume.gain.value=refined?gain/Math.sqrt(1+voices*(local?.12:.32)):gain;
  sample.connect(volume);
  if(pan){pan.pan.value=limit(s.pan?.(source)??0,-.86,.86);volume.connect(pan).connect(s.output);}else volume.connect(s.output);
  ++voices;sample.onended=()=>{--voices;sample.disconnect();volume.disconnect();pan?.disconnect();};
  sample.start();return true;
 }
 return {cast:(e,p,o)=>play(e,p,'cast',o),contact:(e,p,o)=>play(e,p,'contact',o)};
}
g.ClassicUltimateAudio=Object.freeze({create,profiles,render,warm});
})(window);
