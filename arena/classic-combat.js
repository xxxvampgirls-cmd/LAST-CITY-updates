function motion(h,name,duration){
  if(h.spec?.name!==window.classicLead)return;
  h.motion=name;h.motionId=(h.motionId||0)+1;
  h.duration=duration;h.motionUntil=time+duration;h.guardUntil=time+6;
}
function classicPose(h){
  return {time:renderClock,dead:!alive(h),guard:h.guardUntil>time,evolved:h.lv>=12||h===player&&heroLevel(h.i)>=100,
    motion:h.motionUntil>time?h.motion:null,motionId:h.motionId,duration:h.duration||1,left:Math.max(0,(h.motionUntil||0)-time)};
}
function classicCommand(id){
  if(!cameraInputAllowed()||!alive(player)||player.spec.name!==window.classicLead||player.dashMotion?.end>time)return;
  const h=player;
  if(h.cd>time)return;
  if(id==='block'&&!(h.blockCD>time)){
    h.blockCD=time+5;h.shield=Math.max(h.shield||0,time+1);h.cd=time+1;motion(h,'Block',1);
  }else if(id==='dodge'&&!(h.dodgeCD>time)){
    h.dodgeCD=time+4;h.cd=time+.32;clearAttack();route=[];target=null;
    const side=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0);
    const dir=h.angle+(side?side*Math.PI/2:Math.PI);
    h.dashMotion={x:.4*Math.cos(dir),y:.4*Math.sin(dir),end:h.cd,face:h.angle};
    motion(h,side<0?'DodgeLeft':side?'DodgeRight':'DodgeBackward',.32);
  }else if(id==='heavy'&&!(h.heavyCD>time)){
    const b=targetLegal(lockedTarget)?lockedTarget:chooseTarget();
    if(!b||D(h,b)>h.spec.range+28||!lineClear(h,b))return say('Подойди к цели');
    h.heavyCD=time+6;h.cd=time+.95;h.angle=Math.atan2(b.y-h.y,b.x-h.x);
    motion(h,'JumpAttack',.95);
    pendingHits.push({a:h,b,crescent:window.axeNinja,amount:damageForPlayer()*2,at:time+(window.axeNinja?.76:.487),range:h.spec.range+32});
  }
}
window.addEventListener('keydown',e=>{
  const id={KeyB:'block',KeyV:'dodge',KeyX:'heavy'}[e.code];
  if(id&&!e.repeat&&!e.target.closest('input,select,textarea'))classicCommand(id);
});
// Use the Classic mixer settings declared by the page.
for(const [key,title] of [['fx','Эффекты'],['music','Музыка']]){
  const label=document.createElement('label'),slider=document.createElement('input');
  slider.type='range';slider.min=0;slider.max=1;slider.step=.01;slider.style.width='84px';
  try{classicVolume[key]=clamp(Number(localStorage.getItem('lc.audio.'+key)??classicVolume[key]),0,1)}catch{}
  slider.value=classicVolume[key];slider.oninput=()=>{
    classicVolume[key]=+slider.value;
    try{localStorage.setItem('lc.audio.'+key,slider.value)}catch{}
  };
  label.append(title,slider);document.getElementById('resumeMenu').before(label);
}
let musicStep=0;
setInterval(()=>{
  if(!inMatch||paused||over||!soundOn||!classicVolume.music||audioCtx?.state!=='running'||document.hidden)return;
  const notes=[146.83,220,293.66,329.63,392,0,329.63,220,130.81,196,293.66,0,261.63,220,196,0];
  const hz=notes[musicStep++%notes.length];if(!hz)return;
  const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045*classicVolume.music,t+.06);
  g.gain.exponentialRampToValueAtTime(.0001,t+1.7);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(t+1.8);
},630);

function updateStance(h,manual){
  if(window.axeNinja)return;
  if(h.motionUntil>time){
    if(manual&&['DrawSword','SheatheSword','ReturnToGuard'].includes(h.motion))h.motionUntil=time;
    if(/^Attack|SpinAttack|Block|JumpAttack/.test(h.motion))h.drawn=true;
    if(h.motion==='Death'||h.motion==='Respawn')h.drawn=false;
    return
  }
  if(manual||h.walk>time||h.nextScan>time)return;
  h.nextScan=time+.2;
  const threat=near(h,combatLists().legal[1-h.team],h.drawn?205:Math.min(115,h.spec.range+40),visibleTarget);
  if(threat){
    if(!h.drawn){motion(h,'DrawSword',.74);h.drawn=true}
    h.guardUntil=time+6
  }else if(h.drawn&&h.guardUntil<time){
    h.drawn=false;motion(h,'SheatheSword',.9);h.guardUntil=0
  }
}
