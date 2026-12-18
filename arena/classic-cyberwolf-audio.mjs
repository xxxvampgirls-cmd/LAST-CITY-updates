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
// Heavy bronze resonances plus midrange motor harmonics for phone speakers.
const lord=Object.freeze({
  step:    [300,.35,2,[[0,'sine',89,43,.24,.135],[.017,'triangle',181,79,.20,.088],[.025,'noise',390,112,.12,.085]]],
  warning: [570,1.10,4,[[0,'triangle',304,298,.57,.085],[.045,'sine',693,688,.58,.052],[.06,'sawtooth',57,182,.52,.093],[.43,'triangle',771,752,.42,.055]]],
  attack:  [540,.62,5,[[0,'sine',139,39,.43,.162],[.012,'triangle',310,81,.31,.116],[.04,'noise',2350,290,.40,.155],[.07,'sine',880,540,.48,.086]]],
  death:   [630,2.30,6,[[0,'noise',1300,120,.46,.150],[.08,'sawtooth',113,38,.61,.083],[.23,'triangle',411,388,.62,.092],[.40,'sine',712,688,.73,.063]]],
  respawn: [490,1.80,3,[[0,'triangle',92,153,.29,.100],[.16,'sawtooth',66,129,.43,.056],[.40,'triangle',294,288,.63,.096],[.45,'sine',672,661,.58,.069]]],
});
// Ionized short transients and upward sweeps, rather than an animal growl.
const plasma=Object.freeze({
  step:    [170,.14,1,[[0,'sine',690,332,.055,.061],[.018,'noise',4200,1350,.030,.060]]],
  warning: [420,.69,4,[[0,'noise',2200,4850,.19,.091],[.062,'triangle',289,1280,.22,.084],[.16,'square',1040,3680,.082,.043],[.23,'noise',6100,2750,.095,.075]]],
  attack:  [465,.35,5,[[0,'noise',5950,1400,.16,.142],[0,'sine',1760,275,.19,.099],[.018,'square',880,407,.11,.043],[.076,'triangle',2220,920,.26,.064]]],
  death:   [480,1.8,6,[[0,'noise',5000,380,.25,.123],[.022,'triangle',1150,112,.28,.070],[.075,'sine',271,63,.26,.117],[.22,'noise',3700,600,.12,.076]]],
  respawn: [405,1.4,3,[[0,'sine',286,820,.30,.086],[.104,'triangle',570,1480,.21,.075],[.24,'sine',1190,1990,.16,.064],[.27,'noise',3600,2100,.12,.050]]],
});
// Clockwork quartz bird: bright paired chirps, hinged-wing clicks, a brief capacitor release.
const drone=Object.freeze({
 step:[153,.24,1,[[0,'sine',1520,1840,.065,.036],[.031,'triangle',1070,750,.040,.045]]],
 warning:[390,.78,3,[[0,'sine',532,675,.12,.094],[.18,'triangle',860,1100,.12,.068],[.39,'sine',1250,1675,.18,.076]]],
 attack:[421,.37,4,[[0,'triangle',1990,505,.13,.133],[.013,'noise',4900,670,.22,.103],[.045,'sine',820,265,.17,.058]]],
 hit:[244,.19,2,[[0,'square',770,272,.065,.078],[.025,'triangle',1455,705,.041,.045]]],
 death:[430,1.65,5,[[0,'sine',1540,350,.35,.082],[.115,'noise',2700,360,.27,.105],[.24,'triangle',480,89,.38,.064]]],
 respawn:[365,1.2,2,[[0,'triangle',185,540,.22,.082],[.22,'sine',930,1330,.21,.063]]]
});
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));

export function createCyberwolfAudio({context,destination,volume=()=>1,motif='wolf'}={}) {
  const cues=motif==='drone'?drone:motif==='plasma'?plasma:motif==='lord'?lord:motif==='scarab'?scarab:wolf;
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
    noise=c.createBuffer(1,Math.ceil(c.sampleRate*.56),c.sampleRate);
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
    const sink=(typeof destination==='function'?destination():destination)||c.destination;
    const level=loud*(1-distance/range)**1.6;
    const output=c.createGain();output.gain.value=level*(motif==='lord'?.82:1);
    const pan=c.createStereoPanner?.();
    if(pan){pan.pan.value=clamp(dx/145,-.85,.85);output.connect(pan);pan.connect(sink);}
    else output.connect(sink);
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

export const createLordAudio=options=>createCyberwolfAudio({...options,motif:'lord'});

export const createPlasmaAudio=options=>createCyberwolfAudio({...options,motif:'plasma'});
