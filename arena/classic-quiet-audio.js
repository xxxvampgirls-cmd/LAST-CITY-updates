/* Shared Classic sound events: original nonverbal cues, gait and menu music. */
(function () {
  'use strict';
  const cueBank = [["Миньоны — электронный язык", [["Выход отряда", [440, 660, 880, 660]], ["Приветствие", [650, 950, 740]], ["Смех", [780, 580, 780, 580, 980]], ["Боевой клич", [300, 480, 960]], ["Атака", [220, 420, 180]], ["Получение удара", [900, 320]], ["Испуг", [1100, 1450, 400]], ["Побег", [800, 1100, 1350, 900]], ["Башня разрушена", [440, 550, 660, 880, 1100]], ["Радость", [700, 1050, 1400, 1050]], ["Грусть", [650, 440, 260]], ["Поломка", [400, 180, 80]], ["Возрождение", [180, 360, 720, 1080]], ["Переговоры", [520, 790, 420, 630, 840]], ["Недовольство", [260, 310, 220]], ["Шаги механические", [100, 160, 100, 160]], ["Марш отряда", [130, 200, 130, 200, 130, 200]], ["Поиск цели", [620, 625, 900]], ["Приказ атаковать", [330, 330, 660]], ["Победа отряда", [520, 780, 1040, 1560]]]], ["Меню — интерфейс", [["Открытие меню", [330, 440, 660]], ["Выбор героя", [440, 660, 880]], ["Смена героя", [660, 440, 550]], ["Выбор карты", [330, 495, 740]], ["Поворот карусели", [700, 500]], ["Нажатие кнопки", [650]], ["Назад", [550, 330]], ["Подтверждение", [520, 780]], ["Ошибка", [220, 180]], ["Начало поиска", [330, 440, 550, 660]], ["Матч найден", [440, 660, 880, 1320]], ["Вход в битву", [220, 330, 440, 880]], ["Открытие коллекции", [520, 780, 1040]], ["Получение награды", [660, 880, 1320]], ["Яйцо трескается", [180, 90, 240]], ["Питомец появился", [440, 880, 1100]], ["Покупка", [780, 1040]], ["Настройки", [440, 520]], ["Переключатель", [800, 400]], ["Повышение уровня", [330, 440, 660, 990]]]]];
  const footsteps=window.ClassicFootsteps;
  const surfaces=footsteps?.surfaces??['stone','grass','sand','snow','wood','water'];
  const palettes = [
    [146.83,220,293.66,329.63,392,440],
    [130.81,196,261.63,293.66,349.23,392],
    [110,164.81,220,261.63,293.66,329.63],
    [164.81,246.94,329.63,369.99,440,493.88],
    [98,146.83,196,233.08,261.63,293.66]
  ];
  const phrase=[0,2,3,null,4,2,null,1,0,2,5,null,3,1,null,null];
  const gaitMass={
    'Сакура':.88, 'Ниндзя':.86, 'Ронин':1, 'Лесной голем':1.20, 'Они':.94,
    'Тануки':.82, 'Серебряный ниндзя':.80, 'Хранитель леса':1.04, 'Кицунэ':.88,
    'Лавовый голем':1.20, 'Энергоголем':1.12
  };
  // Small local nature Foley. River texture is continuous (no ocean-like
  // swells): layered filtered turbulence plus short, dispersed droplets.
  const sat=v=>Math.max(0,Math.min(1,v));
  const smooth=v=>{v=sat(v);return v*v*(3-2*v);};
  function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  function waterBuffer(c){
    const rate=Math.min(c.sampleRate,24000),n=Math.round(rate*8),overlap=Math.round(rate*.18);
    const b=c.createBuffer(1,n,rate),data=b.getChannelData(0),raw=new Float32Array(n+overlap),rnd=seeded(538127);
    let fast=0,mid=0,low=0,detail=0,next=0;
    const bubbles=Array.from({length:3},()=>({amp:0,phase:0,hz:0,fall:0}));
    let bi=0;
    for(let i=0;i<raw.length;i++){
      const noise=rnd()*2-1;
      fast+=.37*(noise-fast);mid+=.071*(noise-mid);low+=.015*(noise-low);
      detail+=.006*((rnd()*2-1)-detail);
      if(i>=next){
        const v=bubbles[bi++%bubbles.length];
        v.amp=.035+rnd()*.077;v.phase=rnd()*Math.PI*2;v.hz=530+rnd()*1340;v.fall=Math.exp(-1/(rate*(.008+rnd()*.017)));
        next=i+Math.round(rate*(.025+rnd()*.093));
      }
      let trickle=0;
      for(const v of bubbles){
        v.phase+=Math.PI*2*v.hz/rate;v.hz*=.99995;
        trickle+=Math.sin(v.phase)*v.amp;v.amp*=v.fall;
      }
      raw[i]=(.46*(fast-mid)+.27*(mid-low)+.065*(noise-fast)+.11*low)*(1+detail*.42)+trickle;
    }
    // Crossfade tail into the loop entrance; no click or periodic fade to silence.
    for(let i=0;i<n;i++){const u=i<overlap?smooth(i/overlap):1;data[i]=i<overlap?raw[n+i]*(1-u)+raw[i]*u:raw[i];}
    return b;
  }
  function rustleBuffer(c,variant){
    const rate=Math.min(c.sampleRate,24000),n=Math.round(rate*(.33+.034*variant)),b=c.createBuffer(1,n,rate),data=b.getChannelData(0);
    const rnd=seeded(63187+variant*1739),bursts=Array.from({length:5+variant},(_,i)=>({at:.016+i*.045+rnd()*.043,width:.012+rnd()*.037,amp:.28+rnd()*.72}));
    let fast=0,mid=0,low=0;
    for(let i=0;i<n;i++){
      const w=rnd()*2-1,t=i/rate;fast+=.55*(w-fast);mid+=.12*(w-mid);low+=.025*(w-low);
      let grains=0;for(const v of bursts){const x=(t-v.at)/v.width;grains+=Math.exp(-x*x)*v.amp;}
      const edge=Math.min(1,i/(rate*.008),(n-1-i)/(rate*.024));
      data[i]=((fast-mid)*.65+(mid-low)*.17+(w-fast)*.16)*grains*edge*.65;
    }
    return b;
  }
  function nearestWater(river,p,size){
    // The river follows the map diagonal; refine along the real curved centre.
    const max=Number.isFinite(size)?size:1600,limit=t=>Math.max(0,Math.min(max,t));
    let t=limit((p.x+p.y)*.5),best=river.stream(t),d=Math.hypot(best.x-p.x,best.y-p.y);
    for(const step of [128,48,18,6]){
      const left=limit(t-step),right=limit(t+step);
      for(const at of [left,right]){const v=river.stream(at),q=Math.hypot(v.x-p.x,v.y-p.y);if(q<d){best=v;d=q;t=at;}}
    }
    return {source:best,range:Math.max(0,d-35)};
  }
  function natureFoley(){
    let water=null,waterBody=null,rustleBodies=[],position=null,contact=null,walk=0,last=-Infinity,variant=0;
    const rustles=new Set();
    function stopWater(){if(!water)return;const {o,level,c}=water;water=null;level.gain.setTargetAtTime(0,c.currentTime,.045);try{o.stop(c.currentTime+.18)}catch{}}
    function stop(){
      stopWater();position=contact=null;walk=0;last=-Infinity;
      for(const v of rustles){v.level.gain.setTargetAtTime(0,v.c.currentTime,.025);try{v.o.stop(v.c.currentTime+.10)}catch{}}
      rustles.clear();
    }
    function updateWater(s,c,out,p){
      if(!s.river?.stream){stopWater();return;}
      const {source,range}=nearestWater(s.river,p,s.size),amount=1-smooth((range-12)/280);
      if(!water&&amount<=.001)return;
      if(water&&water.c!==c){stopWater();waterBody=null;}
      if(!water){
        waterBody??=window.ClassicNatureRecordings?.buffer(c,'river')??waterBuffer(c);
        const o=c.createBufferSource(),filter=c.createBiquadFilter(),level=c.createGain(),pan=c.createStereoPanner?.();
        o.buffer=waterBody;o.loop=true;filter.type='lowpass';filter.frequency.value=1500;filter.Q.value=.35;level.gain.value=0;
        o.connect(filter).connect(level);if(pan)level.connect(pan).connect(out);else level.connect(out);
        o.onended=()=>{o.disconnect();filter.disconnect();level.disconnect();pan?.disconnect();};
        water={o,filter,level,pan,c};o.start(c.currentTime);
      }
      const t=c.currentTime,night=sat(Number(s.night)||0);
      water.level.gain.setTargetAtTime(.14*amount*(1-night*.12),t,.22);
      water.filter.frequency.setTargetAtTime(1000+2600*amount,t,.22);
      water.pan?.pan.setTargetAtTime(Math.max(-.85,Math.min(.85,(s.pan?.(source)??0)*1.22)),t,.14);
    }
    function brush(s,c,out,p,zone,strength){
      // The source is the local player/bush contact, never another hero.
      if(rustles.size>=2)return;
      const i=variant++%4,o=c.createBufferSource(),level=c.createGain(),pan=c.createStereoPanner?.();
      rustleBodies[i]??=window.ClassicNatureRecordings?.buffer(c,'bush',i)??rustleBuffer(c,i);o.buffer=rustleBodies[i];level.gain.value=.16+.07*strength;
      o.connect(level);if(pan){pan.pan.value=(s.pan?.(zone)??0)*.65;level.connect(pan).connect(out);}else level.connect(out);
      const voice={o,level,c};rustles.add(voice);
      o.onended=()=>{rustles.delete(voice);o.disconnect();level.disconnect();pan?.disconnect();};
      o.start(c.currentTime);
    }
    function updateBrush(s,c,out,p){
      const t=c.currentTime,prior=position,d=prior?.hero===p?Math.hypot(p.x-prior.x,p.y-prior.y):0;
      position={hero:p,x:p.x,y:p.y};
      let zone=null,depth=-Infinity;
      for(const b of s.bushes??[]){const v=(b.r||0)+5-Math.hypot(p.x-b.x,p.y-b.y);if(v>0&&v>depth){depth=v;zone=b;}}
      const entering=zone&&zone!==contact;contact=zone;
      if(!zone||d>48||prior?.hero!==p){walk=0;return;}
      if(d<=.45)return;
      walk+=d;
      if((entering||walk>=30)&&t-last>=.36){brush(s,c,out,p,zone,sat(depth/18));walk=0;last=t;}
    }
    return {stop,tick(s){
      const c=s.ctx,p=s.player,out=s.output?.('ambience');
      if(!s.on||s.map!==0||!s.match||s.paused||!p||p.hp<=0||!out||c?.state!=='running'||document.hidden){stop();return;}
      updateWater(s,c,out,p);updateBrush(s,c,out,p);
    }};
  }
  function createClassicQuietAudio(get) {
    let lastRobot=-Infinity, active=0, pos=null, walked=0, lastStep=0, stepSide=0, musicAt=0, musicStep=0;
    let menu=null, menuGain=null, menuGoal=null, menuPending=false, badMenu=false, pauseMusic=null, matchStart=0, inBattle=false;
    let ambient=null, ambientBody=null;
    const nature=natureFoley();
    let battle=null,battleGain=null,battleWanted=false,battlePending=null,badBattle=false;
    // Background music shares the existing music slider, not the combat FX bus.
    function wantsBattle(s){return !!(s.on&&s.match&&!s.paused&&!document.hidden&&s.map===0);}
    function syncBattle(force=false){
      const s=get(),c=s.ctx,wanted=wantsBattle(s),changed=wanted!==battleWanted;
      battleWanted=wanted;
      if(!wanted){
        if(battle&&!battle.paused)battle.pause();
        if(battle&&!s.match&&battle.currentTime>0)battle.currentTime=0;
        return;
      }
      if(!c||badBattle||!s.output?.('music'))return;
      if(!battle){
        battle=new Audio('./sakura-battle.mp3?v=1762');battle.loop=true;
        battle.addEventListener('error',()=>{badBattle=true;battle.pause();},{once:true});
        battleGain=c.createGain();battleGain.gain.value=0;
        c.createMediaElementSource(battle).connect(battleGain).connect(s.output('music'));
      }
      if(changed||force){
        if(changed)battleGain.gain.setValueAtTime(0,c.currentTime);
        battleGain.gain.setTargetAtTime(.20,c.currentTime,.4);
        if(battle.paused&&!battlePending){
          battlePending=battle.play().catch(()=>{}).finally(()=>{
            battlePending=null;if(!wantsBattle(get()))battle.pause();
          });
        }
      }
    }
    function stopBattle(){battleWanted=false;if(battle&&!battle.paused)battle.pause();}
    const lastVariation=new Map(), cueTimes=new Map();
    function handleEnd(o,...nodes) {
      ++active;
      o.onended=()=>{--active; o.disconnect(); nodes.forEach(n=>n.disconnect());};
    }
    function tone(notes,level,robotic,source,bus) {
      const s=get(),c=s.ctx,out=s.output?.(bus);
      if(!s.on||!out||c.state!=='running'||document.hidden||active>=24) return;
      const dist=source&&s.player ? Math.hypot(source.x-s.player.x,source.y-s.player.y) : 0;
      if(dist>550) return;
      const variant=.95+Math.random()*.10, noteCount=Math.min(notes.length,5,24-active);
      for(let i=0;i<noteCount;i++){
        const t=c.currentTime+i*.081,d=robotic?.105:.17,o=c.createOscillator(),g=c.createGain();
        const hz=notes[i]*variant;
        o.type=robotic?'triangle':'sine';
        o.frequency.setValueAtTime(hz,t);
        o.frequency.exponentialRampToValueAtTime(hz*(robotic?(i%2?.76:1.15):.997),t+d);
        g.gain.setValueAtTime(.0001,t);
        g.gain.exponentialRampToValueAtTime(Math.max(.0002,level/(1+dist/150)),t+.014);
        g.gain.exponentialRampToValueAtTime(.0001,t+d);
        o.connect(g);
        const p=source&&s.player&&c.createStereoPanner?.();
        if(p){p.pan.value=s.pan?.(source)??0;g.connect(p).connect(out);handleEnd(o,g,p);}
        else{g.connect(out);handleEnd(o,g);}
        o.start(t);o.stop(t+d+.012);
      }
    }
    function cue(group,i,source) {
      const event=cueBank[group]?.[1]?.[i];
      if(!event) return;
      const t=performance.now(),k=group*32+i;
      if(t-(cueTimes.get(k)??-Infinity)<(group===0?230:65)) return;
      cueTimes.set(k,t);
      tone(event[1],group===0?.054:.08,group===0,source,group===0?'fx':'ui');
    }
    function step(surface='stone',hero='',source=null) {
      const s=get(),c=s.ctx,out=s.output?.('fx');
      if(!footsteps||!s.on||!out||c.state!=='running'||document.hidden||active>=24)return;
      const kind=surfaces.includes(surface)?surface:'stone';
      const voice=Object.hasOwn(gaitMass,hero)?hero:'Ронин',id=voice+':'+kind;
      const prev=lastVariation.get(id),choice=prev===undefined?Math.floor(Math.random()*6):(prev+1+Math.floor(Math.random()*5))%6;
      lastVariation.set(id,choice);
      const mass=gaitMass[voice];
      const o=c.createBufferSource(),g=c.createGain(),pan=c.createStereoPanner?.();
      o.buffer=((s.map===0||s.preview)&&kind==='grass'?window.ClassicNatureRecordings?.buffer(c,'grass',choice):null)??footsteps.buffer(c,kind,voice,choice);o.playbackRate.value=.97+choice*.012;
      g.gain.value=.47*mass;
      o.connect(g);
      if(pan){pan.pan.value=source ? (s.pan?.(source)??0) : .12*(stepSide?1:-1);g.connect(pan).connect(out);handleEnd(o,g,pan);}
      else{g.connect(out);handleEnd(o,g);}
      stepSide^=1;o.start();
    }
    function sync(force=false) {
      const s=get(),c=s.ctx;
      syncBattle(force);
      if(!s.on||!c) return;
      if(s.match!==inBattle && c.state==='running'){
        inBattle=s.match;
        if(inBattle){matchStart=c.currentTime+2;musicAt=matchStart;musicStep=0;}
      }
      if(!menu&&!badMenu&&!s.match&&s.output?.('music')){
        menu=new Audio('./dance_free.mp3?v=menu1760');
        menu.loop=true;
        menu.addEventListener('playing',()=>get().onMenuState?.());
        menu.addEventListener('pause',()=>get().onMenuState?.());
        menu.addEventListener('error',()=>{badMenu=true;menu.pause();},{once:true});
        menuGain=c.createGain();menuGain.gain.value=0;
        c.createMediaElementSource(menu).connect(menuGain).connect(s.output('music'));
      }
      if(!menu||badMenu)return;
      const goal=s.match?0:.82;
      if(goal!==menuGoal){
        menuGoal=goal; clearTimeout(pauseMusic);
        const t=c.currentTime,a=menuGain.gain;
        if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
        else {const current=a.value; a.cancelScheduledValues(t); a.setValueAtTime(current,t);}
        a.linearRampToValueAtTime(goal,t+(s.match?2:.42));
        if(s.match)pauseMusic=setTimeout(()=>{if(get().match)menu.pause();},2050);
      }
      if(!s.match&&menu.paused&&(!menuPending||force)){
        menuPending=true; menu.play().catch(()=>{}).finally(()=>{menuPending=false;get().onMenuState?.();});
      }
    }
    function stopAmbience() {
      nature.stop();
      if(!ambient)return;
      const {voice,filter,level,c}=ambient;
      level.gain.setTargetAtTime(0,c.currentTime,.05);
      voice.stop(c.currentTime+.24);
      ambient=null;
    }
    function ambience(map) {
      const s=get(),c=s.ctx,out=s.output?.('ambience');
      if(!s.on||!out||c.state!=='running'||document.hidden)return;
      const night=map===0?Math.max(0,Math.min(1,Number(s.night)||0)):0;
      // Sakura's old global surf-like noise is now a quiet diffuse breeze.
      // Running water itself is local and follows the real river.
      const local=map===0&&!!s.environment,pitch=local?570:[470,185,320,620,245][map]??470,volume=local?.038:.19;
      if(ambient?.map===map&&ambient.local===local){
        if(Math.abs(night-(ambient.night??0))>.025){ambient.night=night;ambient.filter.frequency.setTargetAtTime(pitch-night*210,c.currentTime,1.2);ambient.level.gain.setTargetAtTime(volume*(1-night*.24),c.currentTime,1.2)}
        return;
      }
      stopAmbience();
      if(!ambientBody){
        const rate=c.sampleRate, n=rate*4;
        ambientBody=c.createBuffer(1,n,rate);
        const data=ambientBody.getChannelData(0);
        let seed=78457, soft=0;
        for(let i=0;i<n;i++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          soft+=.047*((seed/2147483648-1)-soft);
          const edge=Math.min(1,i/(rate*.035),(n-1-i)/(rate*.035));
          data[i]=soft*edge*(.78+.22*Math.sin(6.283*i/n));
        }
      }
      const voice=c.createBufferSource(),filter=c.createBiquadFilter(),level=c.createGain();
      voice.buffer=ambientBody;voice.loop=true;filter.type='bandpass';filter.frequency.value=pitch-night*210;filter.Q.value=.65;
      level.gain.value=0;level.gain.setTargetAtTime(local?volume*(1-night*.24):.19-night*.045,c.currentTime,.2);
      voice.connect(filter).connect(level).connect(out);
      voice.onended=()=>{voice.disconnect();filter.disconnect();level.disconnect();};
      voice.start();ambient={map,voice,filter,level,c,night,local};
    }
    function tick() {
      const s=get(),c=s.ctx;
      syncBattle();
      if(!s.on||!c||document.hidden){pos=null;walked=0;stopAmbience();return;}
      if(s.match!==inBattle)sync();
      if(!s.match||s.paused){pos=null;walked=0;if(!s.preview)stopAmbience();else nature.stop();return;}
      ambience(s.map||0);nature.tick(s);
      if(!s.player||s.player.hp<=0){pos=null;walked=0;return;}
      const p=s.player, t=performance.now();
      const d=pos&&pos.hero===p?Math.hypot(p.x-pos.x,p.y-pos.y):0;
      pos={hero:p,x:p.x,y:p.y};
      if(d>48){walked=0;}else if(d>.45){walked+=d;}
      const distance=17*(gaitMass[p.spec?.name]??1);
      if(d>.45&&d<=48&&walked>=distance&&t-lastStep>=175){
        walked=0;lastStep=t;step(s.surface?.(p),p.spec?.name);
      }
      if(s.map!==0&&c.state==='running'&&c.currentTime>=musicAt&&c.currentTime>=matchStart){
        const map=Math.max(0,Math.min(4,s.map||0)), line=palettes[map], note=phrase[musicStep++%phrase.length];
        musicAt=c.currentTime+.69+map*.024;
        if(note!==null)tone([line[note]],.038,false,null,'music');
      }
    }
    const timer=setInterval(tick,64);
    return {
      cue,step,sync,ambience,stopAmbience,
      menuTime:()=>menu&&!badMenu?menu.currentTime:null,
      menuPlaying:()=>!!menu&&!badMenu&&!menu.paused,
      attack(a){if(a.kind==='minion'&&performance.now()-lastRobot>2000&&Math.random()<.22){lastRobot=performance.now();cue(0,4,a);}},
      death(a,b){
        if(b.kind==='tower')cue(0,8,b);
        if(b.kind==='minion'&&performance.now()-lastRobot>2000){lastRobot=performance.now();cue(0,11,b);}
      },
      stop(){stopBattle();stopAmbience();clearTimeout(pauseMusic);menu?.pause();menuGoal=null;},
      dispose(){stopBattle();stopAmbience();clearInterval(timer);clearTimeout(pauseMusic);menu?.pause();}
    };
  }
  window.createClassicQuietAudio=createClassicQuietAudio;
  window.classicSoundCatalog=Object.freeze({
    cues:cueBank.map(([group,items])=>[group,items.map(([label])=>label)]),
    surfaces, heroes:Object.keys(gaitMass)
  });
})();
