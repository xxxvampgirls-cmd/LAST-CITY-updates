/* Original game-only transients. No voices, samples or network requests. */
(function(g){
'use strict';
const rate=24000, T=2*Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const kinds=Object.freeze({
  towerShot:{length:.26, gain:.62, radius:585, near:162, gap:.105, emitter:.42, peak:.73},
  towerDown:{length:.86, gain:.58, radius:700, near:215, gap:.24, emitter:1.3, peak:.70},
  robotShot:{length:.134,gain:.28,radius:310,near:106,gap:.095,emitter:.29,peak:.56},
  robotDown:{length:.224,gain:.29,radius:350,near:119,gap:.115,emitter:.49,peak:.57},
  ford:{length:.39,gain:.32,radius:365,near:116,gap:.22,emitter:.5,peak:.56},
  leaves:{length:.31,gain:.20,radius:250,near:100,gap:.25,emitter:.48,peak:.46},
  settle:{length:.48,gain:.34,radius:460,near:156,gap:.34,emitter:.7,peak:.60}
});
const buffers=new WeakMap(),warming=new WeakSet();
const palette=Object.keys(kinds);
function render(kind,index=0){
  const opt=kinds[kind];
  if(!opt)return new Float32Array(0);
  const n=Math.ceil(rate*opt.length), wave=new Float32Array(n), v=1+(index%4-1.5)*.062;
  let seed=((index+17)*0x55d1ab3+(palette.indexOf(kind)+4)*0xab35)>>>0;
  let noiseLow=0,noiseMid=0,peak=0;
  const ripple=(t,delay,base,length,ring)=>{
    const u=t-delay;
    return u<0?0:Math.exp(-u/length)*Math.sin(T*(base*u+ring*(1-Math.exp(-u*32))));
  };
  for(let i=0;i<n;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=(seed/2147483648)-1;
    noiseLow+=(white-noiseLow)*.031; noiseMid+=(white-noiseMid)*.218;
    const grit=noiseMid-noiseLow, tick=white-noiseMid;
    let x;
    if(kind==='ford'){
      x=.44*grit*Math.exp(-t*10)+.32*noiseLow*Math.exp(-t*6)
        +.09*ripple(t,.053,362*v,.052,-3.3)+.06*ripple(t,.141,516*v,.068,-4.2);
    }else if(kind==='leaves'){
      x=(.45*grit+.15*tick)*Math.exp(-t*9)*(.6+.4*Math.sin(t*135+v));
    }else if(kind==='settle'){
      x=.32*ripple(t,.012,104*v,.057,.46)+.18*ripple(t,.093,238*v,.05,.3)
        +.22*ripple(t,.221,79*v,.052,.16)+grit*(.18+.11*Math.cos(57*t))*Math.exp(-t*6);
    }else if(kind==='towerShot'){
      x=.58*ripple(t,.006,69*v,.056,.41)+.31*grit*Math.exp(-t/.023)+.22*tick*Math.exp(-t/.008)+
         .23*ripple(t,.016,138*v,.052,.37)+.085*ripple(t,.049,286*v,.03,.62);
    }else if(kind==='towerDown'){
      x=.54*ripple(t,.004,39*v,.16,.49)+.37*noiseLow*Math.exp(-t/.20)+.31*grit*Math.exp(-t/.25)+
         .31*ripple(t,.065,77*v,.10,.62)+.22*ripple(t,.16+.008*index,102*v,.077,.42)+
         .17*ripple(t,.29+.01*index,48*v,.085,.47)+.12*ripple(t,.40,85*v,.062,.33)+
         .11*tick*Math.exp(-t/.019);
    }else if(kind==='robotShot'){
      x=.33*ripple(t,.002,370*v,.029,.59)+.26*ripple(t,.012,705*v,.024,.485)+
         .16*ripple(t,.046,500*v,.016,.18)+.27*tick*Math.exp(-t/.010)+.20*grit*Math.exp(-t/.026);
    }else{
      x=.44*ripple(t,.002,465*v,.040,.62)+.38*ripple(t,.049,250*v,.048,.305)+
         .18*ripple(t,.098,177*v,.026,.22)+.24*grit*Math.exp(-t/.062)+.17*tick*Math.exp(-t/.013);
    }
    x*=Math.min(1,t/.0025)*clamp((opt.length-t)/.029,0,1);
    wave[i]=x;peak=Math.max(peak,Math.abs(x));
  }
  const gain=opt.peak/Math.max(.001,peak);
  for(let i=0;i<n;i++)wave[i]*=gain;
  return wave;
}
function spatial(kind,source,listener,pan=0){
  const opt=kinds[kind];if(!opt)return {gain:0,pan:0};
  const d=source&&listener?Math.hypot(source.x-listener.x,source.y-listener.y):0;
  const f=clamp(d/opt.radius,0,1);
  return {gain:(1-f)*(1-f)/(1+d/opt.near),pan:clamp(Number(pan)||0,-.85,.85)};
}
function makeLimiter(){
  const sources=new WeakMap(), last=Object.create(null);
  return (kind,source,when,local=false)=>{
    const opt=kinds[kind];if(!opt||!Number.isFinite(when))return false;
    if(when-(last[kind]??-Infinity)<opt.gap*(local&&kind!=='robotShot'?.66:1))return false;
    if(source&&typeof source==='object'){
      const sourceTime=sources.get(source)??Object.create(null);
      if(when-(sourceTime[kind]??-Infinity)<opt.emitter)return false;
      sourceTime[kind]=when;sources.set(source,sourceTime);
    }
    last[kind]=when;return true;
  };
}
function sampleBank(ctx,kind,i){
  if(!buffers.has(ctx))buffers.set(ctx,Object.create(null));
  const b=buffers.get(ctx), id=kind+':'+i;
  if(!b[id]){
    const data=render(kind,i), audio=ctx.createBuffer(1,data.length,rate);
    audio.getChannelData(0).set(data);b[id]=audio;
  }
  return b[id];
}
function warm(ctx){
  if(!ctx||warming.has(ctx))return;
  warming.add(ctx);
  let i=0;
  const defer=fn=>typeof g.requestIdleCallback==='function'?g.requestIdleCallback(fn,{timeout:800}):g.setTimeout(fn,80);
  function next(){
    if(ctx.state==='closed')return;
    sampleBank(ctx,palette[i%palette.length],Math.floor(i/palette.length));
    if(++i<4*palette.length)defer(next);
  }
  defer(next);
}
function create(get){
  const admit=makeLimiter(), cursor=Object.create(null);
  let voices=0, regular=0;
  function play(kind,source,{local=false}={}){
    const opt=kinds[kind], s=get(),c=s.ctx;
    if(!opt||!s.on||!c||c.state!=='running'||!s.output||document.hidden)return false;
    const volume=spatial(kind,source,s.player,source?s.pan?.(source):0);
    const collapse=kind==='towerDown';
    if(volume.gain<.005||voices>=8||(!collapse&&regular>=6)||!admit(kind,source,c.currentTime,local))return true;
    const sample=c.createBufferSource(), level=c.createGain(), p=source&&s.player&&c.createStereoPanner?.();
    const i=cursor[kind]??0;cursor[kind]=(i+1)%4;
    sample.buffer=sampleBank(c,kind,i);
    level.gain.value=opt.gain*volume.gain*(local?1:.77);
    sample.connect(level);
    if(p){p.pan.value=volume.pan;level.connect(p).connect(s.output);}else level.connect(s.output);
    ++voices;if(!collapse)++regular;
    sample.onended=()=>{--voices;if(!collapse)--regular;sample.disconnect();level.disconnect();p?.disconnect();};
    sample.start();return true;
  }
  return {play};
}
g.ClassicFrontlineAudio=Object.freeze({create,render,makeLimiter,spatial,warm});
})(window);
