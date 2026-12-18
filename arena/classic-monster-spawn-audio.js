/* Classic forest birth signals. Original synthesized cues; no assets. */
(function () {
  'use strict';
  // Each timbre has its own two-note interval and contour. Rise cells are distinct
  // from combat sounds; warning is the single quieter opening fragment.
  const colors = {
    cyberwolf:   ['triangle',184,277,221,.22,325],
    scarab:      ['square',386,670,495,.12,305],
    plasmabeast: ['sine',410,895,1180,.27,390],
    golem:       ['triangle',121,181,241,.32,340],
    drone:       ['square',530,460,735,.17,320],
    orebeetle:   ['triangle',303,191,454,.14,270],
    lord:        ['sine',146,219,511,.43,520],
    guardian:    ['sine',280,392,784,.37,470],
  };
  const names={'Энергоголем':'golem','Дрон-охотник':'drone','Рудный жук':'orebeetle',
    'Хранитель':'guardian','Лорд':'lord','Киберволк':'cyberwolf',
    'Плазмозверь':'plasmabeast','Скарабей':'scarab'};
  const resolve=(type)=>{const key=typeof type==='string'?type:(type?.species||type?.name||type?.kind);return Object.hasOwn(colors,key)?key:names[key];};
  function createClassicMonsterSpawnAudio({context,volume=()=>1,destination}={}){
    const active=new Set();
    let blocked=false,last=-Infinity;
    const per=new Map();
    function play(type,kind,source,listener){
      if(blocked||(kind!=='warning'&&kind!=='respawn'))return false;
      const key=resolve(type), c=typeof context==='function'?context():context;
      if(!key||!c||c.state!=='running')return false;
      const settings=colors[key], [wave,a,b,d,duration,radius]=settings;
      const dx=source&&listener?source.x-listener.x:0,dy=source&&listener?(source.z??source.y)-(listener.z??listener.y):0;
      const range=kind==='warning'?radius*.78:radius;
      const dist=Math.hypot(dx,dy), now=c.currentTime;
      const mix=Math.min(1,Math.max(0,Number(volume())||0));
      if(!mix||!Number.isFinite(dist)||dist>=range||active.size>=3||now-last<.16)return false;
      const token=key+':'+kind;
      if(now-(per.get(token)??-Infinity)<.85)return false;
      const sink=(typeof destination==='function'?destination():destination)||c.destination;
      const g=c.createGain(), pan=c.createStereoPanner?.(), notes=[];
      const listenerHeading=listener?.yaw||0;
      const stereoX=dx*Math.cos(listenerHeading)+dy*Math.sin(listenerHeading);
      g.gain.value=mix*(1-dist/range)**1.8*(kind==='warning'?.042:.075)/(1+active.size*.58);
      if(pan){
        pan.pan.value=Math.max(-.76,Math.min(.76,stereoX/155));
        g.connect(pan);pan.connect(sink);
      }else g.connect(sink);
      const event={stop(){
        if(!active.delete(event))return;
        for(const note of notes){try{note.stop();}catch{}}
        g.disconnect();pan?.disconnect();
      }};
      active.add(event);
      const parts=kind==='warning'?[[0,a,b,.72]]:
        [[0,b,a,1],[duration*.44,d,b,.53]];
      let remaining=parts.length;
      for(const [delay,f0,f1,scale] of parts){
        const osc=c.createOscillator(),env=c.createGain(),t=now+delay,life=duration*scale;
        osc.type=wave;osc.frequency.setValueAtTime(f0,t);
        osc.frequency.exponentialRampToValueAtTime(f1,t+life*.85);
        env.gain.setValueAtTime(.0001,t);
        env.gain.linearRampToValueAtTime(wave==='square'?.48:.82,t+Math.min(.035,life*.28));
        env.gain.exponentialRampToValueAtTime(.0001,t+life);
        osc.connect(env);env.connect(g);notes.push(osc);
        osc.onended=()=>{osc.disconnect();env.disconnect();if(!--remaining)event.stop();};
        osc.start(t);osc.stop(t+life+.012);
      }
      last=now;per.set(token,now);return true;
    }
    return {play,dispose(){blocked=true;for(const event of active)event.stop();}};
  }
  globalThis.createClassicMonsterSpawnAudio=createClassicMonsterSpawnAudio;
})();
