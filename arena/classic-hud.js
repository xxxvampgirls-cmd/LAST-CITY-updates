/* Classic HUD. Match state and input handlers come from index.html. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const stage = el('stage');
  const hud = document.createElement('div');
  hud.id = 'classicHUD';
  hud.innerHTML = `
    <section id="lcHero">
      <div id="lcHealth" role="meter" aria-label="Здоровье" aria-valuemin="0">
        <div class="lcPortrait"><img id="lcFace" alt=""></div><strong id="lcLv"></strong>
      </div>
      <div class="lcHeroText">
        <strong id="lcName"></strong>
        <span id="lcHP"></span>
        <div id="lcXp" role="meter" aria-label="Опыт до нового уровня" aria-valuemin="0" aria-valuemax="70"><div></div></div>
      </div>
    </section>
    <div id="lcCartography"><canvas id="lcRadar" width="320" height="320" tabindex="0" aria-label="Мини-карта. Перетащите для обзора. Ввод открывает всю карту." title="Перетащите для обзора"></canvas></div>
    <section id="lcScores" aria-label="Счёт матча">
      <span id="lcBlue"></span><time id="lcClock"></time><span id="lcRed"></span>
    </section>
    <div id="lcStatus">
      <button id="lcLordObjective" type="button" hidden>
        <span class="lcLordGlyph" aria-hidden="true">◆</span>
        <span class="lcLordText"><strong id="lcLordTitle"></strong><small id="lcLordDetail"></small></span>
        <span class="lcLordLook" aria-hidden="true">◎</span>
      </button>
      <span id="lcLordAnnouncement" role="status" aria-live="polite" aria-atomic="true"></span>
      <span id="lcVersion"></span>
    </div>
    <div id="lcRevive" hidden></div>
  `;
  stage.append(hud);
  // Keep the existing quick offer anchored to the true objective panel width.
  const quickOffer=el("classicQuickOffer");if(quickOffer)el("lcStatus").append(quickOffer);
  const version = window.LAST_CITY_TEST?.version || '136.0';
  el('lcVersion').textContent = 'CLASSIC · ' + version;
  el('battleNotice').setAttribute('role', 'status');
  el('pcHelp').textContent = 'WASD · движение　/　C · камера　/　F · модуль';

  const toolbar = document.querySelector('main .toolbar');
  const quality = document.createElement('label');
  quality.id = 'lcQuality';
  quality.innerHTML = 'Качество <select id="classicQuality"><option>Low</option><option>Medium</option><option>High</option><option>Ultra</option></select>';
  toolbar.insertBefore(quality, el('resumeMenu'));
  const select = el('classicQuality');
  const rate=document.createElement('select');
  rate.id='frameRate';rate.title='Лимит FPS';
  const rates=[[30,'ECO 30'],[60,'Balanced 60'],[90,'Performance 90'],[120,'Ultra Performance 120'],[144,'144 FPS'],[0,'Unlimited']];
  for(const [f,label] of rates)rate.add(new Option(label,f));
  quality.append(rate);
  const celestialLabel=document.createElement('label');
  celestialLabel.innerHTML='Время суток <select id="classicDayNight" aria-label="Время суток · Сад сакуры"><option value="dynamic">Динамическое</option><option value="day">День</option><option value="night">Ночь</option></select>';
  quality.after(celestialLabel);
  const celestial=el('classicDayNight');
  try{const saved=localStorage.getItem('classic.dayNight');if(['dynamic','day','night'].includes(saved))celestial.value=saved}catch{}
  celestial.onchange=()=>{try{localStorage.setItem('classic.dayNight',celestial.value)}catch{}};
  const shadowLabel=document.createElement('label'),longShadows=document.createElement('input');
  longShadows.type='checkbox';longShadows.id='classicLongShadows';
  // Preset is the default. A new preference key migrates the old default-off
  // value; explicit manual overrides remain possible outside Ultra.
  const shadowPresetKey='classic.longShadows.preset';let shadowPresetTier=null;
  function syncShadowPreset(reset=false){
    let override=null;
    try{if(reset)localStorage.removeItem(shadowPresetKey);else override=localStorage.getItem(shadowPresetKey)}catch{}
    shadowPresetTier=select.value;longShadows.disabled=select.value==='Ultra';
    longShadows.checked=longShadows.disabled||(override===select.value+':1')||(override!==select.value+':0'&&select.value!=='Low');
    try{localStorage.setItem('classic.longShadows',longShadows.checked?'1':'0')}catch{}
  }
  longShadows.onchange=()=>{
    if(select.value==='Ultra')longShadows.checked=true;
    try{localStorage.setItem(shadowPresetKey,select.value+':'+(longShadows.checked?'1':'0'));localStorage.setItem('classic.longShadows',longShadows.checked?'1':'0')}catch{}
  };
  shadowLabel.append(longShadows,'Длинные тени · следующий матч');celestialLabel.after(shadowLabel);
  const toggles=['Слабые вспышки','Без тряски'].map((title,i)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';
    const key='classic.accessible.'+i;
    input.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{if(localStorage.getItem(key)!=null)input.checked=localStorage.getItem(key)==='1'}catch{}
    input.onchange=()=>{try{localStorage.setItem(key,input.checked?'1':'0')}catch{}};
    label.append(input,title);toolbar.insertBefore(label,el('resumeMenu'));return input;
  });
  rate.value=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<6?'60':'120';
  try{const r=localStorage.getItem('classic.fps');if(rates.some(([f])=>String(f)===r))rate.value=r}catch{}
  rate.onchange=()=>{try{localStorage.setItem('classic.fps',rate.value)}catch{}};
  const foxStatus=document.createElement('span');
  foxStatus.id='foxStatus';el('lcName').after(foxStatus);
  const storageKey = 'last-city.classic.quality';
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch {}
  const qualityProfiles = ['Low', 'Medium', 'High', 'Ultra'];
  const requestedQuality = qualityProfiles.find(value => value.toLowerCase() === new URLSearchParams(location.search).get('quality')?.toLowerCase());
  select.value = requestedQuality || (qualityProfiles.includes(saved) ? saved :
    matchMedia('(pointer: coarse)').matches ? 'Medium' : 'High');
  syncShadowPreset();
  select.onchange = () => {
    try { localStorage.setItem(storageKey, select.value); } catch {}
    syncShadowPreset(true);
    window.dispatchEvent(new CustomEvent('classicquality', {detail: select.value}));
  };
  const devButton = document.createElement('button');
  devButton.id = 'lcDevAccess';
  devButton.textContent = 'Разработчик · T';
  devButton.onclick = () => {
    toggleMenu(false);
    toggleDevSection();
  };
  toolbar.append(devButton);
  el('menuTitle').textContent = 'CLASSIC  /  ' + version;
  // Each icon is rendered in CSS, so text updates from the existing skill timers are safe.
  const glyphs = {
    hit: '<path d="M12 36C28 28 42 13 55 4c-6 14-18 31-36 39z"/><path d="M8 30l18 19M16 39 5 54l4 4 12-16" fill="none" stroke-width="4"/><path d="M34 13c-14 6-24 14-28 21 3-10 12-19 28-21Z" opacity=".55"/>',
    heavy: '<path d="m10 9 18 8 19 24-9 7-22-24zM27 48l21-16 4 4-22 16zM41 44l8-5 9 14-5 4z"/><path d="M8 29 3 41l15 1-2 12 12-6-7-1 1-11-13 1Z" opacity=".65"/>',
    ult: '<path d="M32 3c5 15-10 17 1 30 5-5 10-11 9-17 18 15 10 37-5 42 5-9 3-13-3-18-7 9-12 10-8 18C11 54 5 35 15 23c0 7 2 9 6 10C14 18 28 16 32 3Z"/>',
    pet: '<path d="M9 8l16 10 14 0L55 8l-4 24-5 12-14 12-14-12-5-12z"/><path stroke="#15575a" stroke-width="4" fill="none" d="m18 29 9 6m19-6-9 6M29 45h6"/>',
    dash: '<path d="M21 9 55 32 21 55l12-23zM4 23h18l3 6H11zm2 12h19l-3 6H3Z"/>',
    dodge: '<path d="M14 17a24 24 0 1 1-5 27l7-4a16 16 0 1 0 4-17l9 6L6 33 8 9Z"/><path d="m19 38 20-12-9 17z"/>',
    block: '<path d="M32 5C24 11 16 13 10 13c0 24 3 33 22 46C51 46 54 37 54 13 48 13 40 11 32 5Zm0 8 14 6c0 12-3 21-14 30Z"/>',
    shop: '<path d="M10 26h44l-5 27H15Z" fill="none" stroke-width="5"/><path d="M22 27a10 10 0 0 1 20-8v8M32 34v9" stroke-width="5" fill="none"/>'
  };
  const glyphCentre={hit:[-2,-1],heavy:[-1.5,1],ult:[-.79,-1.5],pet:[0,0],dash:[-3,0],dodge:[-1.57,1.54],block:[0,0],shop:[0,.62],home:[0,-2],module:[0,0],targetMode:[0,0],tacticButton:[3,.06],rally:[0,-2],retreat:[.5,0],lord:[0,-2],defend:[0,0],attack:[0,-.5],more:[0,0],targetHero:[0,0],targetTower:[0,3.5]};
  function icon(key) {
    const [cx,cy]=glyphCentre[key]||[0,0];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + cx + ' ' + cy + ' 64 64" fill="#fff1cb" stroke="#fff1cb" stroke-linejoin="round" stroke-linecap="round">' + glyphs[key] + '</svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  function hudPreference(id,label,key,options,defaultValue){const wrapper=document.createElement("label"),input=document.createElement("select");wrapper.id=id==="classicHudSize"?"lcHudSize":"lcHudOpacity";input.id=id;for(const [value,title]of options){const option=new Option(title,value);input.add(option)}wrapper.append(document.createTextNode(label),input);toolbar.insertBefore(wrapper,el("resumeMenu"));let saved=defaultValue;try{const v=localStorage.getItem(key);if(options.some(([value])=>value===v))saved=v}catch{}input.value=saved;const apply=()=>{stage.dataset[id==="classicHudSize"?"hudSize":"hudOpacity"]=input.value;try{localStorage.setItem(key,input.value)}catch{}};input.addEventListener("change",apply);apply()}
  hudPreference("classicHudSize","Размер кнопок","classic.hud.size",[["compact","Компактные"],["normal","Обычные"],["large","Крупные"]],"normal");
  hudPreference("classicHudOpacity","Прозрачность кнопок","classic.hud.fan.opacity",[["100","100%"],["85","85%"],["70","70%"]],"85");
  glyphs.home='<path d="M32 6 5 29h9v25h36V29h9Z" fill="none" stroke-width="5"/><path d="M26 53V36h12v17" fill="none" stroke-width="5"/>';
  glyphs.module='<path d="M33 4 12 34h17l-3 26 26-34H35z"/>';
  glyphs.targetMode='<circle cx="32" cy="32" r="18" fill="none" stroke-width="4"/><path d="M32 4v15m0 26v15M4 32h15m26 0h15" stroke-width="4" fill="none"/><circle cx="32" cy="32" r="4"/>';
  // Icon-only utility and command wheel: original linework, distinct silhouettes.
  glyphs.tacticButton='<path d="M14 57V8m2 3c12-13 22 12 40-1v28c-17 13-30-12-40 1" fill="none" stroke-width="5"/><path d="M15 57h16" fill="none" stroke-width="4"/>';
  glyphs.rally='<circle cx="32" cy="14" r="7"/><circle cx="13" cy="30" r="5"/><circle cx="51" cy="30" r="5"/><path d="M18 53v-8c0-10 6-16 14-16s14 6 14 16v8ZM4 51v-9c0-5 4-8 9-8h1v17zm56 0v-9c0-5-4-8-9-8h-1v17z"/>';
  glyphs.retreat='<path d="M30 8 6 32l24 24V41h17c7 0 10 4 12 11V34c0-9-5-13-14-13H30Z"/>';
  glyphs.lord='<path d="M8 17l13 12L32 8l11 21 13-12-6 29H14Z" fill="none" stroke-width="4"/><path d="M14 52h36M26 36l6 6 6-6" fill="none" stroke-width="4"/><circle cx="32" cy="19" r="2"/>';
  glyphs.defend='<path d="M32 5C23 11 15 13 7 13c1 24 6 35 25 46 19-11 24-22 25-46-8 0-16-2-25-8Z" fill="none" stroke-width="4"/><path d="M20 24v-8h7v6h10v-6h7v8l-4 6v15H24V30ZM31 33h3v9h-3z"/>';
  glyphs.attack='<path d="m8 7 12 5 31 31-6 6L14 18Zm48 0-12 5-31 31 6 6 31-31Z"/><path d="m39 47 10-10m-34 0 10 10m23 1 8 8m-40-8-8 8" fill="none" stroke-width="5"/>';
  glyphs.more='<circle cx="13" cy="32" r="5"/><circle cx="32" cy="32" r="5"/><circle cx="51" cy="32" r="5"/>';
  glyphs.targetHero='<circle cx="32" cy="22" r="9"/><path d="M14 49c0-13 9-19 18-19s18 6 18 19Z"/><path d="M32 3v6m-29 23h7m44 0h7m-29 23v6" fill="none" stroke-width="3"/>';
  glyphs.targetTower='<path d="M15 13h9v8h16v-8h9v13l-6 7v20H21V33l-6-7Zm13 26v14h8V39Z"/><path d="M7 58h50" fill="none" stroke-width="3"/>';
  for(const key of ["home","module","targetMode","tacticButton"])el(key)?.style.setProperty("--utility-glyph",icon(key));
  el("module")?.setAttribute("title","Модуль");
  el("module")?.setAttribute("aria-label","Модуль");
  const targetMode=el("targetMode");
  targetMode?.style.setProperty("--target-hero",icon("targetHero"));
  targetMode?.style.setProperty("--target-tower",icon("targetTower"));
  for(const command of ["rally","retreat","lord","defend","attack"])stage.querySelector('[data-tactic="'+command+'"]')?.style.setProperty("--utility-glyph",icon(command));
  el("tacticExtra")?.querySelector("summary")?.style.setProperty("--utility-glyph",icon("more"));
  const shop = el('quickShop');
  shop.style.setProperty('--glyph', icon('shop'));
  shop.innerHTML = '<span id="lcGold"></span>';
  const skills = stage.querySelector('.skills');
  const compass=document.createElement('button'),flip=document.createElement('button');
  compass.id='lcCompass';flip.id='lcFlip';flip.textContent='180°';
  compass.title='Исходный ракурс';flip.title='Развернуть камеру';
  compass.onclick=()=>{if(thirdPerson){thirdYawGoal=player.angle||0;thirdPitch=0;return}orbit+=Math.atan2(Math.sin(homeYaw-orbit),Math.cos(homeYaw-orbit));tiltGoal=0;returnCamera()};
  flip.onclick=()=>{if(thirdPerson)thirdYawGoal+=Math.PI;else orbit+=Math.PI;};
  const camera=el('cameraControls'),toggle=document.createElement('button');
  toggle.id='cameraToggle';toggle.type='button';toggle.setAttribute('aria-controls','zoomOut zoomValue zoomIn cameraFollow lcCompass lcFlip');
  function expandCamera(open){
    camera.classList.toggle('expanded',open);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'Свернуть':'Камера';
  }
  toggle.onclick=()=>expandCamera(!camera.classList.contains('expanded'));
  camera.prepend(toggle);expandCamera(false);
  const wide=matchMedia('(orientation:landscape)');
  function dockCamera(){(wide.matches?camera:hud).append(compass,flip);expandCamera(false)}
  wide.addEventListener('change',dockCamera);dockCamera();
  stage.addEventListener('pointerdown',e=>{if(camera.classList.contains('expanded')&&!camera.contains(e.target))expandCamera(false)},true);
  const seals=[
   'M32 6Q56 32 32 58Q8 32 32 6M6 32Q32 8 58 32Q32 56 6 32',
   'M45 6A26 26 0 1 0 58 44A24 24 0 0 1 45 6',
   'M32 5L54 15V32Q51 49 32 59Q13 49 10 32V15ZM32 16V47M20 29H44',
   'M5 32Q32 2 59 32Q32 62 5 32ZM32 19L40 32L32 45L24 32Z',
   'M32 4L39 22L58 15L45 32L58 49L39 42L32 60L25 42L6 49L19 32L6 15L25 22Z',
   'M7 49L49 7L47 21L14 54ZM23 11L55 46L49 54L14 13Z',
   'M12 51Q48 54 47 16L36 23L46 5L59 24L51 21Q57 60 12 51',
   'M7 11L25 22H39L57 11L51 42L32 56L13 42ZM15 28L26 35M49 28L38 35',
   'M35 4L10 37H28L21 60L55 24H36L45 4Z',
   'M13 53Q3 34 24 18L22 32Q40 21 34 5Q62 30 49 50L35 57Q43 42 31 36Q33 48 21 55Z'
  ];
  let seal=-1;
  const commands = {
    hit:['Атака','Space','cd',.72], dash:['Рывок','Q','dash',5],
    ult:[window.axeNinja&&selected===1?'Буря':'Ульта','R','ult',16], pet:['Спутник','E','petCd',8],
    block:['Блок','B','blockCD',5], dodge:['Уворот','V','dodgeCD',4],
    heavy:[window.axeNinja?'Раскол':'Сильная атака','X','heavyCD',6]
  };
  const slots = [];
  for (const [id,[label,key,prop,duration]] of Object.entries(commands)) {
    let button = skills.querySelector('[data-skill="'+id+'"]');
    const extra = !button;
    if (extra) {
      button = document.createElement('button');
      button.type = 'button';
      button.onclick = () => {
        if (cameraInputAllowed()) window.classicCommand?.(id);
      };
      skills.append(button);
    }
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-keyshortcuts', key);
    button.title = label + ' · ' + key;
    button.dataset.key = key;
    button.dataset.command = id;
    button.style.setProperty('--glyph', icon(id));
    slots.push({button,prop,duration,extra,id,label});
  }
  // Mouse/touch already starts an attack on pointerdown. Retain keyboard activation.
  const attack = skills.querySelector('[data-skill="hit"]');
  attack.onclick = event => { if (!event?.detail && !attackHeld) act('hit'); };

  const map = el('lcRadar'), brush = map.getContext('2d');
  const terrain = document.createElement('canvas');
  terrain.width = terrain.height = map.width;
  let lastPaths;
  const spawnWindow=new WeakMap();
  const team = ['#49d7ff','#ff6966'];
  function routeLine(ctx, path, color, width) {
    ctx.beginPath();
    path.forEach((p, i) => i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));
    ctx.strokeStyle=color;
    ctx.lineWidth=width*S;
    ctx.stroke();
  }
  function mark(ctx, p, radius, fill, border) {
    ctx.beginPath();
    ctx.arc(p.x,p.y,S*radius,0,2*Math.PI);
    ctx.fillStyle=fill;
    ctx.fill();
    if (border) {ctx.strokeStyle=border;ctx.lineWidth=S*.006;ctx.stroke();}
  }
  function paintTerrain() {
    const bg = terrain.getContext('2d'), k = terrain.width/S;
    bg.setTransform(k,0,0,k,0,0);
    bg.fillStyle='#132630';bg.fillRect(0,0,S,S);
    const tint=bg.createLinearGradient(0,S,S,0);
    tint.addColorStop(0,'#1e5971');tint.addColorStop(.44,'#204542');
    tint.addColorStop(.56,'#264337');tint.addColorStop(1,'#6f3939');
    bg.fillStyle=tint;bg.fillRect(0,0,S,S);
    for (const p of bush) mark(bg,p,p.r/S,'#3a644d');
    for (const p of rocks) mark(bg,p,p.r/S,'#152e35');
    bg.lineJoin='round';bg.lineCap='round';
    for (const road of cross) routeLine(bg,road,'#617459',.012);
    // Same anti-symmetric river centre line as makeValley in classic-terrain.mjs.
    const river=Array.from({length:65},(_,i)=>{
      const u=i/64, d=Math.sin(4*Math.PI*u)*Math.min(52,S*.026)+Math.sin(10*Math.PI*u)*8;
      return {x:u*S+d,y:u*S-d};
    });
    if(typeof iceHighlands==='undefined'||!iceHighlands)routeLine(bg,river,'#277191',74/S);
    for (const path of paths) {
      routeLine(bg,path,'#252f2a',.046);
      routeLine(bg,path,'#9e926f',.035);
      routeLine(bg,path,'#cfb994',.014);
    }
    if(typeof iceHighlands!=='undefined'&&iceHighlands)iceHighlands.paintMap(bg,true);
    lastPaths=paths;
  }
  function paintMap() {
    if (lastPaths!==paths) paintTerrain();
    const k=map.width/S;
    brush.setTransform(1,0,0,1,0,0);
    brush.drawImage(terrain,0,0);
    brush.setTransform(k,0,0,k,0,0);
    for (const p of camps) if (alive(p)) mark(brush,p,.011,'#f3ce72','#172125');
    for (const p of minions) if (alive(p)) mark(brush,p,p.kind==='siege'?.016:.007,team[p.team]);
    for (const p of [...towers,...bases]) {
      if (!alive(p)) continue;
      const size=(p.kind==='base'?.069:.035)*S;
      brush.fillStyle=team[p.team];brush.strokeStyle='#11232c';brush.lineWidth=.007*S;
      brush.fillRect(p.x-size/2,p.y-size/2,size,size);
      brush.strokeRect(p.x-size/2,p.y-size/2,size,size);
    }
    for (const p of bosses) {
      mark(brush,p,.03,alive(p)?'#d985ff':'#192431','#f8d9f6');
      if(p.kind==='lord'){
        const d=.017*S;
        brush.beginPath();brush.moveTo(p.x,p.y-d);brush.lineTo(p.x+d,p.y);
        brush.lineTo(p.x,p.y+d);brush.lineTo(p.x-d,p.y);brush.closePath();
        brush.fillStyle=alive(p)?'#4b1e68':'#f3b9fc';brush.fill();
      }
      if (!alive(p)) {
        const remaining=Math.max(0,p.resp-time);
        const previous=spawnWindow.get(p);
        if(!previous || previous.until!==p.resp) spawnWindow.set(p,{until:p.resp,total:Math.max(1,remaining)});
        brush.beginPath();brush.arc(p.x,p.y,.03*S,-Math.PI/2,(.75-Math.min(1,remaining/spawnWindow.get(p).total))*2*Math.PI);
        brush.strokeStyle='#cf95ff';brush.lineWidth=.013*S;brush.stroke();
      }
    }
    const corners = [[0,0],[CW,0],[CW,CH],[0,CH],[0,0]].map(([x,y])=>screenGround(x,y,true));
    routeLine(brush,corners,'#fff2c190',.008);
    for (const p of heroes) if (p!==player && alive(p) && (p.team===side || visibleTarget(p))) {
      mark(brush,p,.021,team[p.team],'#102734');
    }
    const c=pv.cam||cam;
    brush.save();brush.translate(c.x,c.y);brush.rotate(thirdPerson?thirdYaw+Math.PI/2:yaw);
    brush.strokeStyle='#fff0b2';brush.lineWidth=S*.009;brush.beginPath();
    brush.moveTo(-S*.06,-S*.085);brush.lineTo(0,-S*.16);brush.lineTo(S*.06,-S*.085);brush.stroke();brush.restore();
    if (alive(player)) {
      mark(brush,player,.037,'#fff7d2','#251b17');
      brush.save();brush.translate(player.x,player.y);brush.rotate(player.angle||0);
      brush.fillStyle='#102734';brush.beginPath();brush.moveTo(.032*S,0);brush.lineTo(-.021*S,-.023*S);
      brush.lineTo(-.01*S,0);brush.lineTo(-.021*S,.023*S);brush.closePath();brush.fill();brush.restore();
    }
  }
  const lordObjective=el('lcLordObjective');
  const clock=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  const lordCompactTitle=window.matchMedia('(orientation:landscape) and (max-width:780px)');
  function objectiveTarget(boss){
    return !alive(boss)&&lordSiege&&alive(lordSiege)?lordSiege:boss.home||boss;
  }
  lordObjective.onclick=()=>{
    if (!cameraInputAllowed()||!el('shop').hidden||!bosses[0]) return;
    const target=objectiveTarget(bosses[0]);
    cameraFocus={x:target.x,y:target.y};
    cameraFree=true;
    updateCameraMode();
    if (overview||cameraGoal<.15) setCameraGoal(.78);
  };
  function updateLordObjective(boss){
    lordObjective.hidden=!boss||over||menuOpen||exitOpen||rotateBlocked||!el('shop').hidden;
    if(!boss||over)return;
    const siege=!alive(boss)&&lordSiege&&alive(lordSiege), ally=siege&&lordSiege.team===side;
    const state=alive(boss)?'available':siege?(ally?'ally':'enemy'):'waiting';
    const wait=Math.max(0,Math.ceil(boss.resp-time));
    const title=state==='waiting'?'Лорд через '+clock(wait):
      state==='available'?'Лорд на арене':ally?'Союзная осада':'Вражеская осада';
    const defender=state==='enemy'&&typeof currentLordDefender==='function'?currentLordDefender(side):null;
    const escort=state==='ally'&&typeof currentLordEscort==='function'?currentLordEscort(side):null;
    const botName=(defender||escort)?.spec?.name||'';
    const duty=botName?(escort?' · прикрытие':' · перехват'):'';
    const detail=state==='waiting'?'Осадная волна за захват':
      state==='available'?(typeof battlefieldCampEnabled==='function'&&battlefieldCampEnabled()?['I · Захватите с союзниками','II · Броня +8%','III · Броня +16%'][ClassicMechanicalLord.stageAt(time)]:'Захватите с союзниками'):botName?botName+duty:ally?'Сопровождайте по центру':'Защитите центр';
    const action=siege?'Показать осаду на карте':'Показать логово Лорда';
    put('lcLordTitle',state==='waiting'&&lordCompactTitle.matches?'Лорд · '+clock(wait):title);put('lcLordDetail',detail);
    const locale=window.classicLocale;
    const label=state==='waiting'&&locale?.language==='en'?locale.text(title)+'. '+locale.text(detail)+'. '+locale.text(action)+'.':title+'. '+detail+'. '+action+'.';
    if(lordObjective.getAttribute('aria-label')!==label)lordObjective.setAttribute('aria-label',label);
    if(lordObjective.title!==action)lordObjective.title=action;
    if (lordObjective.dataset.state!==state||(botName&&lordObjective.dataset.assignedBot!==botName)) {
      put('lcLordAnnouncement',state==='waiting'?'':title+'. '+detail+'.');
    }
    if(lordObjective.dataset.state!==state)lordObjective.dataset.state=state;
    if(lordObjective.dataset.assignedBot!==botName)lordObjective.dataset.assignedBot=botName;
  }
  function pan(event) {
    if (!cameraInputAllowed()) return;
    const rect=map.getBoundingClientRect();
    cameraFocus={x:S*clamp((event.clientX-rect.left)/rect.width,0,1),y:S*clamp((event.clientY-rect.top)/rect.height,0,1)};
    cameraFree=true;
    updateCameraMode();
    if (overview || cameraGoal<.15) setCameraGoal(.78);
  }
  map.addEventListener('pointerdown', e=>{
    if (!cameraInputAllowed()) return;
    e.preventDefault(); map.setPointerCapture(e.pointerId);pan(e);
  });
  map.addEventListener('pointermove', e=>{if(map.hasPointerCapture(e.pointerId))pan(e);});
  map.addEventListener('keydown', e=>{
    if (e.code==='Enter' && cameraInputAllowed()) { e.preventDefault();el('zoomValue').click(); }
  });
  function put(id,v) {
    const t=el(id);
    if (t.textContent!==String(v)) t.textContent=v;
  }
  // Stock quick-offer and owned-list identity are the only triggers. This
  // presentation lane never changes item authority or any active gesture.
  let counterOfferToken=null,counterOwnedToken=null;
  function compactCounterPassive(item,en){
    if(item.counter==='ward'){
      const pct=Math.round(100-strategyCounterDamage(100,false,true,false,true));
      return (en?'Enemy ult damage −':'Урон вражеских ульт −')+pct+'%';
    }
    if(item.counter==='pierce'){
      const withPierce=Math.round(strategyCounterDamage(100,true,false,true,false)),withoutPierce=Math.round(strategyCounterDamage(100,true,false,false,false));
      return en?'Through shield: '+withPierce+'% vs '+withoutPierce+'% damage':'Урон сквозь щит: '+withPierce+'% вместо '+withoutPierce+'%';
    }
    return '';
  }
  function syncCounterPresentation(){
    const offer=quickOfferShown;
    if(offer!==counterOfferToken&&!quickOfferPointer){
      const item=offer?ITEMS[offer.id]:null;
      if(!item?.counter)counterOfferToken=offer;
      else if(offer.en===(document.documentElement.lang==='en')&&quickOffer&&!quickOffer.hidden&&Number(quickOffer.dataset.offer)===offer.id&&Number(quickOffer.dataset.preferred)===offer.preferred&&quickOffer.dataset.offerKind===(offer.fallback?'available':'recommended')){
        const en=offer.en,full=shopItemPassive(item,en),compact=compactCounterPassive(item,en),stockStats=shopItemStats(item,en);
        const stats=quickOffer.querySelector('.lc-quick-offer-stats'),aria=quickOffer.getAttribute('aria-label'),title=quickOffer.title;
        if(stats&&full&&compact&&stats.textContent===stockStats&&aria?.endsWith(' · '+stockStats)&&title.startsWith(aria)){
          const nextAria=aria+' · '+full;
          stats.textContent=stockStats+' · '+compact;quickOffer.setAttribute('aria-label',nextAria);quickOffer.title=nextAria+title.slice(aria.length);counterOfferToken=offer;
        }
      }
    }
    if(!shopRefresh||shopEvolutionTab||!tacticsEnabled()){counterOwnedToken=null;return;}
    const en=document.documentElement.lang==='en',old=counterOwnedToken;
    if(old&&old.refresh===shopRefresh&&old.counterTab===shopCounterTab&&old.inventory===inventory&&old.count===inventory.length&&old.en===en&&(!old.view||old.view.isConnected))return;
    const token={refresh:shopRefresh,counterTab:shopCounterTab,inventory,count:inventory.length,en};
    const item=inventory.find(x=>x.counter==='pierce');if(!item){counterOwnedToken=token;return;}
    const view=el('classicShopLoadout'),key=inventory.map(x=>ITEMS.indexOf(x)).join(',')+'|'+(en?'en':'ru');
    if(!view||view.dataset.key!==key)return;
    const info=view.querySelector('[data-owned-item="'+ITEMS.indexOf(item)+'"] small'),full=shopItemPassive(item,en);
    if(!info||!full||info.title!==full||info.getAttribute('aria-label')!==full)return;
    const compact=compactCounterPassive(item,en);
    if(info.textContent!==compact)info.textContent=compact;
    token.view=view;counterOwnedToken=token;
  }
  let last=0,hero;
  function tick() {
    const now=performance.now();
    if (!inMatch || !player || now-last<66) return;
    last=now;
    syncCounterPresentation();
    if (hero!==player) {
      hero=player;
      put('lcName', player.name);
      const face=el('lcFace');
      face.alt=player.name;
      const customFace=player.spec?.name==='Тануки'?4:player.spec?.name==='Серебряный ниндзя'?5:player.spec?.name==='Хранитель леса'?6:player.spec?.name==='Кицунэ'?7:player.spec?.name==='Лавовый голем'?8:player.spec?.name==='Энергоголем'?9:null;
      face.classList.toggle('concept',customFace==null&&player.name!==window.classicLead);
      face.src=customFace!=null?'hero-portraits/hero-'+customFace+'.webp':player.name===window.classicLead?(window.axeNinja?'classic-ninja.png':'classic-portrait.png?v=136'):window.LC_ART?.[String(selected)] || 'classic-portrait.png?v=136';
    }
    const hp=clamp(player.hp/player.max,0,1), meter=el('lcHealth');
    meter.style.setProperty('--life',hp*100+'%');
    meter.classList.toggle('low',hp<.27);
    meter.setAttribute('aria-valuenow', Math.max(0,Math.ceil(player.hp)));
    meter.setAttribute('aria-valuemax',player.max);
    put('lcHP',Math.max(0,Math.ceil(player.hp))+' / '+player.max);put('lcLv',player.lv);
    const progress=player.lv>=15?70:player.xp%70;
    el('lcXp').setAttribute('aria-valuenow',progress);
    el('lcXp').firstElementChild.style.width=(progress*100/70)+'%';
    put('lcGold',Math.round(player.gold));
    el('lcGold').style.textShadow=player.gold-shownGold>.4?'0 0 8px #ffe376':'';
    el('lcGold').style.color=player.gold-shownGold>.4?'#fff6b9':'';put('lcBlue',score[0]);put('lcRed',score[1]);
    put('lcClock',Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0'));
    const phaseTitle=typeof battlefieldCampEnabled==='function'&&battlefieldCampEnabled()?'Фаза матча: '+battlefieldPhaseNames[battlefieldPhaseAt(time)]+' · '+battlefieldPhaseHints[battlefieldPhaseAt(time)]:'';if(el('lcClock').title!==phaseTitle)el('lcClock').title=phaseTitle;
    updateLordObjective(bosses[0]);
    el('lcRevive').hidden=alive(player)||over;
    if(!alive(player))put('lcRevive','Возрождение · '+Math.max(0,Math.ceil(player.resp-time))+' с');
    const sealIndex=player.team*5+player.i;
    if(sealIndex!==seal&&seals[sealIndex]){
      seal=sealIndex;
      const ult=skills.querySelector('[data-skill="ult"]');
      const color=['#de6294','#c84848','#349da0','#525faf','#d98e35','#4462a1','#27855e','#9c5abb','#d75a37','#a74226'][sealIndex];
      const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#ffdf94" fill-opacity=".44" stroke="#fff5d5" stroke-width="3" stroke-linejoin="round" d="'+seals[sealIndex]+'"/></svg>';
      ult.style.setProperty('--glyph','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
      ult.style.setProperty('--aura',color);ult.title=ULTIMATES[sealIndex].name+' · R';
    }
    for (const {id,button,prop,duration,extra,label} of slots) {
      const left=Math.max(0,(player[prop]||0)-time);
      button.style.setProperty('--charge', (100*clamp(1-left/duration,0,1)).toFixed(1)+'%');
      if(extra){button.hidden=player.spec.name!==window.classicLead;
        button.disabled=left>0||!alive(player);
        button.classList.toggle('recharging',left>0);
        const text=left>0?Math.ceil(left)+' с':label;
        if(button.textContent!==text)button.textContent=text;
      }
    }
    compass.textContent='↥ '+((Math.round(yaw*180/Math.PI)%360+360)%360)+'°';
    const state=({home:'к базе',hunt:'охота',guard:'охрана',follow:'отряд',return:'рядом',explore:'поиск',sit:'сидит',look:'дозор',sleep:'спит',sniff:'след',bite:'атака',rebound:'отскок'})[pet.state]||'рядом';
    put('foxStatus',pet.summoned&&player.spec.name===window.classicLead?'◆ '+state:'');
    paintMap();
  }
  window.classicHUD={tick,get quietLight(){return toggles[0].checked},get quietMotion(){return toggles[1].checked},get limit(){return Number(rate.value)},get quality(){return select.value;},get dayNight(){return celestial.value;},get longShadows(){return select.value==='Ultra'||(select.value===shadowPresetTier?longShadows.checked:select.value!=='Low');}};
})();

