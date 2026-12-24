import { loadCompanionRig } from './classic-companion-rig.mjs?v=petroster1';
import { foxVariantIndex } from './classic-fox-variants.mjs?v=1';
import { loadAnimatedFox, makeFoxPrototype } from './fox-prototype.mjs?v=fox-shelter1';

const POSE_BASE={sit:'sit',lie:'sleep',sleep:'sleep',sniff:'eat',alert:'assist',crouch:'assist',reunion:'jump',victory:'jump'};
const PREVIEW_CLIP={walk:'walk',trot:'walk',run:'run',wander:'walk',...POSE_BASE};
const PREVIEW_SPEED={walk:42,trot:70,run:112,wander:32};
const speciesOf=p=>p?.species==='cat'||p?.species==='owl'||p?.species==='panda'||p?.species==='polar'||p?.species==='smile'||p?.species==='shustrik'||p?.species==='tigritsa'||p?.species==='polosatik'||p?.species==='buran'||p?.species==='oreshek'||p?.species==='pushinka'||['volchok','hohotala','persik','rychka','saharok'].includes(p?.species)?p.species:'fox';
function byPriority(a,b) { return a.priority-b.priority; }

// One rig per visible pet, reused by ID. Aim the budget at the player pet first.
export function createFoxRenderer({B, scene, source=loadAnimatedFox, otherSource=loadCompanionRig, max=10,
  visibleDistance=450, groundY, onError=console.warn}={}) {
  const cap=Math.min(10,Math.max(1,Math.floor(max)||1));
  const candidates=Array.from({length:cap},()=>({pet:null,priority:Infinity}));
  const slots=[];
  let count=0, pending=false, disposed=false, fallback=false, time=0;
  let retryAt=0;
  const hide=slot=>{
    if (!slot.active) return;
    slot.rig.hide();
    slot.active=false;
    slot.id=undefined;
  };
  async function grow(species) {
    if (disposed||pending||time<retryAt) return;
    if (species==='fox'&&fallback&&slots.filter(s=>s.species==='fox').length>=Math.min(cap,3)) return;
    if (slots.length>=cap) {
      const old=slots.findIndex(s=>!s.active&&s.species!==species);
      if(old<0)return;
      slots.splice(old,1)[0].rig.dispose();
    }
    pending=true;
    let rig;
    try {
      if (species!=='fox')rig=await otherSource(B,scene,species,{lod1:true});
      else if (!fallback) {
        try { rig=await source(B,scene,{lod1:true}); }
        catch (err) {
          fallback=true;
          onError?.('Classic fox animation unavailable; using procedural fallback',err);
        }
      }
      if (disposed) { rig?.dispose(); return; }
      if (!rig&&species==='fox') rig=makeFoxPrototype(B,scene);
      if (!rig) return;
      rig.hide();
      slots.push({rig,species,id:undefined,active:false,seen:false,nextPose:0,
        phase:0,pose:{},preview:{},socialPose:{},offsetY:0,input:{x:0,y:0,angle:0,scale:1,speed:0,state:'idle',
          attack:false,summon:false,walk:false,gait:0}, animated:Boolean(rig.clips)});
    } catch (err) {
      retryAt=time+5;
      onError?.('Classic companion display unavailable: '+species,err);
    } finally { pending=false; }
  }
  function sync(foxes,camera,dt,celebrationAge=0,grounded=false) {
    if (disposed) return;
    time+=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
    const radius2=visibleDistance**2;
    count=0;
    // Fixed reusable selection buffer; no per-frame map/filter/new pose values.
    for (const pet of foxes) {
      if (!pet||pet.visible===false||pet.id==null||!Number.isFinite(pet.x)||!Number.isFinite(pet.y)) continue;
      const dx=pet.x-camera.x, dz=pet.y-camera.z, d2=dx*dx+dz*dz;
      if (d2>radius2&&!pet.lead) continue;
      const score=pet.lead?-1:d2;
      if (count<cap) {
        candidates[count].pet=pet;
        candidates[count++].priority=score;
      } else {
        let worst=0;
        for (let i=1;i<count;i++) if (candidates[i].priority>candidates[worst].priority) worst=i;
        if (score<candidates[worst].priority) {
          candidates[worst].priority=score;
          candidates[worst].pet=pet;
        }
      }
    }
    for (let i=count;i<cap;i++) {candidates[i].priority=Infinity;candidates[i].pet=null;}
    candidates.sort(byPriority);
    let missing=null;
    for (const slot of slots) {
      slot.seen=false;
      if (!slot.active) continue;
      let retained=false;
      for (let i=0;i<count;i++) if (candidates[i].pet.id===slot.id&&speciesOf(candidates[i].pet)===slot.species) {retained=true;break;}
      if (!retained) hide(slot);
    }
    for (let i=0;i<count;i++) {
      const pet=candidates[i].pet,species=speciesOf(pet);
      let slot;
      for (const probe of slots) {
        if(probe.species!==species)continue;
        if (probe.id===pet.id&&probe.active) {slot=probe;break;}
        if (!probe.active&&!slot) slot=probe;
      }
      if (!slot){missing??=species;continue;}
      if(slot.seen)continue;
      const fresh=!slot.active;
      slot.active=slot.seen=true;
      slot.id=pet.id;
      if (fresh) {slot.phase=0;slot.nextPose=0;slot.previewClip=null;slot.offsetY=0;}
      const p=slot.input;
      slot.rig.setVariant?.(foxVariantIndex(pet.id,pet.variant));
      p.x=pet.x;p.y=pet.y;p.angle=pet.angle||0;p.scale=pet.scale||1;p.shelterAlpha=pet.shelterAlpha??1;p.shelterLift=pet.shelterLift||0;
      const poseAPI=globalThis.ClassicFoxPose,preview=poseAPI?.poses.includes(pet.testClip)?pet.testClip:null;
      const social=!preview&&pet.social,activePose=preview||social?.pose||pet.pose;
      if(social){const delta=social.angle-p.angle;
        p.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*social.weight;}
      if(preview!==slot.previewClip){slot.previewClip=preview;slot.previewStarted=time;}
      const ages=preview?(time-slot.previewStarted)%poseAPI.duration(preview):pet.poseAge||0;
      p.speed=preview?(PREVIEW_SPEED[preview]||0):social?0:pet.speed||0;
      p.state=POSE_BASE[activePose]||(activePose==='scan'?'look':pet.state||'idle');
      if (species==='cat'&&activePose==='groom')p.state='eat';
      if (species==='cat'&&activePose==='play-bow')p.state='assist';
      if (species==='owl'&&social)p.state='look';
      if (species==='panda'){
        if(social)p.state='greet';
        else if(activePose==='groom')p.state='bamboo';
        else if(activePose==='stretch'||activePose==='yawn')p.state='look';
      }
      if(species==='polar'){
        if(social||activePose==='crouch')p.state='greet';
        else if(activePose==='sniff')p.state='curious';
        else if(activePose==='stretch')p.state='look';
      }
      if(species==='smile'){
        if(social||activePose==='play-bow')p.state=species==='buran'&&activePose==='play-bow'?'play-bow':'greet';
        else if(activePose==='groom')p.state='blossom';
      }
      if(species==='polosatik'){
        if(social)p.state='greet';
        else if(activePose==='groom')p.state='wash';
        else if(activePose==='sniff')p.state='nosy';
      }
      if(species==='tigritsa'){
        if(social||activePose==='play-bow')p.state=species==='buran'&&activePose==='play-bow'?'play-bow':'greet';
        else if(activePose==='stretch')p.state='stretch';
        else if(activePose==='sniff')p.state='curious';
      }
      if(['buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok'].includes(species)){
        if(social||activePose==='play-bow')p.state=species==='buran'&&activePose==='play-bow'?'play-bow':'greet';
        else if(activePose==='sniff')p.state='sniff';
        else if(activePose==='groom')p.state='eat';
      }
      if(species==='shustrik'&&social)p.state='greet';
      p.attack=!preview&&Boolean(pet.attack);
      p.testClip=preview?(PREVIEW_CLIP[preview]||'idle'):pet.testClip||null;
      if(species==='smile'&&preview==='groom')p.testClip='blossom';
      if(species==='smile'&&preview==='play-bow')p.testClip='offer';
      if(species==='polosatik'&&['groom','sniff','play-bow'].includes(preview))p.testClip=preview==='groom'?'wash':preview==='play-bow'?'greet':'sniff';
      if(species==='tigritsa'&&['stretch','sniff','play-bow'].includes(preview))p.testClip=preview==='play-bow'?'greet':preview;
      if(species==='shustrik'&&preview==='scan')p.testClip='lookout';
      if(species==='polar'&&preview==='sniff')p.testClip='sniff';
      if(species==='polar'&&preview==='crouch')p.testClip='shy';
      if(species==='panda'&&preview==='groom')p.testClip='eat';
      if((['buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok'].includes(species))&&preview){
       const motion={groom:'eat',sniff:'sniff','play-bow':['buran','volchok','persik','saharok'].includes(species)?'jump':'greet',scan:['buran','volchok','persik','saharok'].includes(species)?'idle_alt':'idle',sit:'idle',lie:'idle',sleep:'idle',alert:['buran','volchok','persik','saharok'].includes(species)?'idle_alt':'idle',crouch:'idle'};
       p.testClip=motion[preview]||p.testClip;
      }
      if(species==='buran'&&preview){
       const own={trot:'trot','play-bow':'play_bow',scan:'look',sleep:'sleep',lie:'sleep',alert:'defend'};
       p.testClip=own[preview]||p.testClip;
      }
      const emotion=!pet.testClip&&globalThis.ClassicPetEmotions?.emotionClip(species,{pose:activePose,terminal:pet.terminal,age:activePose==='victory'?celebrationAge:ages,speed:p.speed,attacking:p.attack,preview:!!preview,social:!!social});
      if(emotion){p.testClip=emotion;if(pet.terminal&&activePose==='victory'){p.attack=false;p.summon=false;p.speed=0;p.state=emotion==='idle'||emotion==='idle_alt'?'idle':'victory';}}
      p.summon=!emotion&&(Boolean(pet.summon)||(p.state==='victory'&&pet.actionAge<.65));p.walk=p.speed>3;
      const h=groundY?.(p.x,p.y)||0;
      if (pet.lead||fresh||Boolean(social)!==slot.social||candidates[i].priority<radius2*.31||time>=slot.nextPose) {
        slot.nextPose=time+1/18;slot.social=Boolean(social);
        if (!slot.animated) {
          slot.phase+=Math.min(.3,Math.max(0,dt||0)*p.speed*.095);
          p.gait=slot.phase;
        }
        const probe=slot.preview;
        if(preview){probe.pose=preview;probe.poseAge=ages;probe.phase=ages*10;probe.poseIntensity=1;probe.style=pet.style;}
        p.extraPose=species==='fox'&&!(pet.terminal&&activePose==='victory'&&celebrationAge>=2.2)?poseAPI?.sample(preview?probe:pet,slot.pose)||null:null;
        if(social&&p.extraPose){
          probe.pose=social.pose;probe.poseAge=social.age;probe.phase=pet.phase||0;probe.poseIntensity=.9;probe.style=pet.style;
          const greeting=poseAPI.sample(probe,slot.socialPose);
          for(const k of poseAPI.channels)p.extraPose[k]+=(greeting[k]-p.extraPose[k])*social.weight;
        }
        slot.rig.update(p,time,groundY,grounded);
        slot.offsetY=slot.rig.root.position.y;slot.rig.root.position.y+=h;
      } else {
        // Only pose sampling is throttled, not screen movement or floor alignment.
        slot.rig.root.position.set(p.x,h+slot.offsetY,p.y);
      }
    }
    if (missing&&!pending) void grow(missing);
  }
  function hideAll() { for (const slot of slots) hide(slot); }
  function dispose() {
    disposed=true;
    for (const slot of slots) slot.rig.dispose();
    slots.length=0;
  }
  return {sync,hide:hideAll,dispose,info(){
    const visible=slots.filter(s=>s.active);
    return {active:visible.length,animated:visible.filter(s=>s.animated).length,pool:slots.length,fallback,
      companions:visible.map(s=>({id:s.id,species:s.species,clip:s.rig.action||null,social:s.social||false}))};
  }};
}
