/* Classic contact palette. Original synthetic body layers + CC0 recorded transients. */
(function () {
  'use strict';
  const roster=[
    ['steel-contact',305,6120,.62], ['steel-contact',235,4880,.74],
    ['wood-contact',105,2920,.94], ['steel-contact',275,5150,.59],
    ['steel-contact',526,3780,.47], ['steel-contact',195,6740,.59],
    ['wood-contact',155,3050,.74], ['steel-contact',438,4500,.52],
    ['wood-contact',91,2480,.91], ['steel-contact',363,4070,.65],
    ['wood-contact',324,4650,.49]
  ];
  const clipNames=['steel-contact','steel-heavy','wood-contact','swing-air','shield-contact'];
  const cached=new WeakMap();
  function describe({style=0,kind='hit',hard=false,blocked=false,target='hero'}={}){
    const [record,body,filter,power]=roster[style]??roster[0];
    if(kind==='swing')return {clip:'swing-air',body:0,filter,power:power*.65};
    if(blocked)return {clip:'shield-contact',body:Math.min(580,body*1.45),filter:6500,power:.66};
    if(target==='tower'||target==='base')return {clip:'wood-contact',body:hard?72:119,filter:2300,power:hard?.98:.76};
    if(hard)return {clip:'steel-heavy',body:body*.48,filter:Math.min(5100,filter),power:Math.min(1,power*1.32)};
    return {clip:record,body,filter,power};
  }
  function variations(rand=Math.random){
    let buffer=[],last=-1;
    return ()=>{
      if(!buffer.length){
        buffer=[0,1,2,3,4,5];
        for(let i=buffer.length-1;i>0;i--){
          const j=Math.floor(rand()*(i+1));[buffer[i],buffer[j]]=[buffer[j],buffer[i]];
        }
        if(buffer.at(-1)===last)[buffer[0],buffer[5]]=[buffer[5],buffer[0]];
      }
      last=buffer.pop();return last;
    };
  }
  function preload(ctx) {
    if(!cached.has(ctx)){
      const clips=Object.create(null);
      const promise=Promise.allSettled(clipNames.map(async key=>{
        const url='./audio/classic/contact/'+key;
        const decode=async extension=>{
          const response=await fetch(url+extension);
          if(!response.ok)throw Error(key+extension);
          return ctx.decodeAudioData(await response.arrayBuffer());
        };
        try{clips[key]=await decode('.ogg');}
        catch{clips[key]=await decode('.mp3');}
      }));
      cached.set(ctx,{promise,clips});
    }
    return cached.get(ctx).promise;
  }
  function create(get) {
    let live=0,lastRemote=-Infinity;
    const pick=variations(),bySource=new WeakMap();
    function play(event,source) {
      const s=get(),c=s.ctx;
      if(!s.on||!c||c.state!=='running'||!s.output||document.hidden)return false;
      const profile=describe(event),buffer=cached.get(c)?.clips[profile.clip];
      if(!buffer)return false; // preserve the existing effect until the recording is ready
      const t=c.currentTime,dist=source&&s.player?Math.hypot(source.x-s.player.x,source.y-s.player.y):0;
      if(dist>620||live>=12)return true; // handled, intentionally culled
      if(event.local!==true&&t-lastRemote<.065)return true;
      if(source&&typeof source==='object'){
        const limits=bySource.get(source)??{swing:-Infinity,hit:-Infinity};
        const key=event.kind==='swing'?'swing':'hit';
        if(t-limits[key]<.05)return true;
        limits[key]=t;bySource.set(source,limits);
      }
      if(!event.local)lastRemote=t;
      const version=pick(), rates=[.93,.96,.99,1.015,1.04,1.075];
      const voice=c.createBufferSource(), filter=c.createBiquadFilter(),master=c.createGain();
      const panner=source&&s.player&&c.createStereoPanner?.();
      voice.buffer=buffer;voice.playbackRate.value=rates[version];
      filter.type='lowpass';filter.frequency.value=profile.filter*(.97+.012*version);filter.Q.value=.58;
      master.gain.value=profile.power*(event.local?1:.76)/(1+dist/135);
      voice.connect(filter).connect(master);
      if(panner){panner.pan.value=s.pan?.(source)??0;master.connect(panner).connect(s.output);}
      else master.connect(s.output);
      ++live;
      voice.onended=()=>{--live;voice.disconnect();filter.disconnect();master.disconnect();panner?.disconnect();};
      if(profile.body){
        const note=c.createOscillator(),env=c.createGain();
        const length=event.hard?.13:.062;
        note.type='sine';
        note.frequency.setValueAtTime(profile.body,t);
        note.frequency.exponentialRampToValueAtTime(profile.body*(event.blocked?.81:.55),t+length);
        env.gain.setValueAtTime(.0001,t);
        env.gain.linearRampToValueAtTime(event.hard?.14:.065,t+.004);
        env.gain.exponentialRampToValueAtTime(.0001,t+length);
        note.connect(env).connect(master);note.onended=()=>{note.disconnect();env.disconnect();};
        note.start(t);note.stop(t+length+.01);
      }
      voice.start(t);return true;
    }
    return {play};
  }
  window.ClassicRecordedContacts=Object.freeze({create,preload,describe,variations});
})();
