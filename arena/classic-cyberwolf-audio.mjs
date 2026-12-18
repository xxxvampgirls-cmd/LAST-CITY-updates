// Original WebAudio sound design for the Classic forest Cyberwolf. No samples
// or downloads: short filtered-noise transients plus pitch-shaped oscillators.
const wolf = Object.freeze({
  step:    [180,.15, 1, [[0,'noise',430,105,.083,.075],[0,'triangle',88,44,.064,.045]]],
  warning: [410,.75, 3, [[0,'sawtooth',61,82,.31,.090],[.12,'square',49,66,.30,.043],[.23,'noise',370,155,.22,.07]]],
  attack:  [350,.27, 4, [[0,'noise',3200,290,.115,.142],[0,'square',138,48,.16,.094],[.035,'triangle',620,148,.13,.074]]],
  death:   [440,1.8,5, [[0,'noise',1100,160,.19,.11],[0,'sawtooth',118,37,.44,.077],[.23,'square',142,35,.26,.060]]],
  respawn: [340,1.5,2, [[0,'triangle',54,157,.34,.074],[.19,'triangle',196,294,.22,.052],[.30,'sine',440,460,.22,.04]]],
});
// Dry, asymmetric ticks and grainy impacts; no sustained wolf-like growl.
const scarab=Object.freeze({
  step:    [160,.12,1,[[0,'triangle',910,275,.030,.080],[.031,'noise',2000,680,.038,.064]]],
  warning: [395,.84,3,[[0,'pulse',88,54,.16,.078],[.10,'noise',470,220,.16,.114],[.23,'pulse',103,55,.13,.071],[.33,'noise',820,180,.15,.100]]],
  attack:  [368,.32,4,[[0,'triangle',1600,380,.042,.140],[.047,'square',480,166,.082,.052],[.106,'noise',2850,300,.29,.165],[.113,'sine',79,39,.17,.101]]],
  death:   [430,1.8,5,[[0,'square',460,67,.11,.091],[.065,'noise',1700,220,.42,.130],[.19,'triangle',200,37,.32,.082]]],
  respawn: [325,1.5,2,[[0,'noise',550,1800,.32,.092],[.20,'triangle',317,520,.13,.068],[.33,'square',710,270,.13,.067]]],
});
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));

export function createCyberwolfAudio({context,destination,volume=()=>1,motif='wolf'}={}) {
  const cues=motif==='scarab'?scarab:wolf;
  let ctx, owned=false, armed=false, dead=false, noise;
  const last = new Map(), events=new Set();
  const shared = () => typeof context==='function'?context():context;
  async function unlock(){
    if(dead)return false;
    try{
      ctx=shared()||ctx;
      if(!ctx&&!context){
        const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(Audio){ctx=new Audio();owned=true;}
      }
      armed=Boolean(ctx||context);
      if(ctx?.state==='suspended')await ctx.resume();
      return ctx?.state==='running';
    }catch{return false;}
  }
  function noiseBuffer(c){
    if(noise)return noise;
    noise=c.createBuffer(1,Math.ceil(c.sampleRate*.48),c.sampleRate);
    const data=noise.getChannelData(0);
    let seed=78457;
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[i]=seed/2147483648-1;
    }
    return noise;
  }
  function play(kind,source,listener){
    const c=shared()||ctx;
    if(dead||!armed||!c||c.state!=='running'||!Object.hasOwn(cues,kind))return false;
    const loud=clamp(Number(volume())||0,0,1);
    if(!loud)return false;
    const [range,interval,priority,parts]=cues[kind];
    const dx=source&&listener?source.x-listener.x:0;
    const dz=source&&listener?(source.z??source.y)-(listener.z??listener.y):0;
    const distance=Math.hypot(dx,dz);
    if(!Number.isFinite(distance)||distance>=range)return false;
    const now=c.currentTime;
    if(now<(last.get(kind)??-Infinity)+interval)return false;
    if(events.size>=(motif==='scarab'?4:5)){
      let weakest;
      for(const event of events)if(!weakest||event.priority<weakest.priority)weakest=event;
      if(weakest.priority>=priority)return false;
      weakest.stop();
    }
    const level=loud*(1-distance/range)**1.6;
    const output=c.createGain();output.gain.value=level;
    const pan=c.createStereoPanner?.();
    if(pan){pan.pan.value=clamp(dx/145,-.85,.85);output.connect(pan);pan.connect(destination||c.destination);}
    else output.connect(destination||c.destination);
    const voices=[];
    const event={priority,stop(){
      events.delete(event);
      for(const v of voices)try{v.stop();}catch{}
      output.disconnect();pan?.disconnect();
    }};
    events.add(event);let live=0;
    for(const [delay,type,start,end,duration,amplitude] of parts){
      const t=now+delay, gain=c.createGain();
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.linearRampToValueAtTime(amplitude,t+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      gain.connect(output);
      let voice,filter;
      if(type==='noise'){
        voice=c.createBufferSource(); voice.buffer=noiseBuffer(c);
        filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=.8;
        voice.connect(filter);filter.connect(gain);
      }else{voice=c.createOscillator();voice.type=type==='pulse'?'sawtooth':type;voice.connect(gain);}
      const freq=(filter||voice).frequency;
      freq.setValueAtTime(start,t);freq.exponentialRampToValueAtTime(end,t+duration);
      live++;voices.push(voice);
      voice.onended=()=>{voice.disconnect();filter?.disconnect();gain.disconnect();if(!--live){events.delete(event);output.disconnect();pan?.disconnect();}};
      voice.start(t);voice.stop(t+duration+.015);
    }
    last.set(kind,now);
    return true;
  }
  function dispose(){
    dead=true;
    for(const event of events)event.stop();
    if(owned)ctx?.close()?.catch(()=>{});
  }
  return {unlock,play,dispose};
}

export const createScarabAudio=options=>createCyberwolfAudio({...options,motif:'scarab'});
