import { foxVariantIndex } from './classic-fox-variants.mjs?v=1';
import { loadAnimatedFox, makeFoxPrototype } from './fox-prototype.mjs?v=fox-shapes-1';

const POSE_BASE={sit:'sit',lie:'sleep',sleep:'sleep',sniff:'eat',alert:'assist',crouch:'assist',reunion:'jump',victory:'jump'};
const PREVIEW_CLIP={walk:'walk',trot:'walk',run:'run',wander:'walk',...POSE_BASE};
const PREVIEW_SPEED={walk:42,trot:70,run:112,wander:32};
function byPriority(a,b) { return a.priority-b.priority; }

// One rig per visible pet, reused by ID. Aim the budget at the player pet first.
export function createFoxRenderer({B, scene, source=loadAnimatedFox, max=10,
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
  async function grow() {
    if (disposed||pending||time<retryAt||slots.length>=count||
        (fallback&&slots.length>=Math.min(cap,3))) return;
    pending=true;
    let rig;
    try {
      if (!fallback) {
        try { rig=await source(B,scene,{lod1:true}); }
        catch (err) {
          fallback=true;
          onError?.('Classic fox animation unavailable; using procedural fallback',err);
        }
      }
      if (disposed) { rig?.dispose(); return; }
      if (!rig&&slots.length<Math.min(cap,3)) rig=makeFoxPrototype(B,scene);
      if (!rig) return;
      rig.hide();
      slots.push({rig,id:undefined,active:false,seen:false,nextPose:0,
        phase:0,pose:{},preview:{},offsetY:0,input:{x:0,y:0,angle:0,scale:1,speed:0,state:'idle',
          attack:false,summon:false,walk:false,gait:0}, animated:Boolean(rig.clips)});
    } catch (err) {
      retryAt=time+5;
      onError?.('Classic fox display unavailable',err);
    } finally { pending=false; }
  }
  function sync(foxes,camera,dt) {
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
    const visible=Math.min(count,slots.length);
    for (const slot of slots) {
      slot.seen=false;
      if (!slot.active) continue;
      let retained=false;
      for (let i=0;i<visible;i++) if (candidates[i].pet.id===slot.id) {retained=true;break;}
      if (!retained) hide(slot);
    }
    for (let i=0;i<visible;i++) {
      const pet=candidates[i].pet;
      let slot;
      for (const probe of slots) {
        if (probe.id===pet.id&&probe.active) {slot=probe;break;}
        if (!probe.active&&!slot) slot=probe;
      }
      if (!slot||slot.seen) continue;
      const fresh=!slot.active;
      slot.active=slot.seen=true;
      slot.id=pet.id;
      if (fresh) {slot.phase=0;slot.nextPose=0;slot.previewClip=null;slot.offsetY=0;}
      const p=slot.input;
      slot.rig.setVariant?.(foxVariantIndex(pet.id,pet.variant));
      p.x=pet.x;p.y=pet.y;p.angle=pet.angle||0;p.scale=pet.scale||1;
      const poseAPI=globalThis.ClassicFoxPose,preview=poseAPI?.poses.includes(pet.testClip)?pet.testClip:null;
      const activePose=preview||pet.pose;
      if(preview!==slot.previewClip){slot.previewClip=preview;slot.previewStarted=time;}
      const ages=preview?(time-slot.previewStarted)%poseAPI.duration(preview):pet.poseAge||0;
      p.speed=preview?(PREVIEW_SPEED[preview]||0):pet.speed||0;
      p.state=POSE_BASE[activePose]||(activePose==='scan'?'look':pet.state||'idle');
      p.attack=!preview&&Boolean(pet.attack);
      p.testClip=preview?(PREVIEW_CLIP[preview]||'idle'):pet.testClip||null;
      p.summon=Boolean(pet.summon)||(p.state==='victory'&&pet.actionAge<.65);p.walk=p.speed>3;
      const h=groundY?.(p.x,p.y)||0;
      if (pet.lead||fresh||candidates[i].priority<radius2*.31||time>=slot.nextPose) {
        slot.nextPose=time+1/18;
        if (!slot.animated) {
          slot.phase+=Math.min(.3,Math.max(0,dt||0)*p.speed*.095);
          p.gait=slot.phase;
        }
        const probe=slot.preview;
        if(preview){probe.pose=preview;probe.poseAge=ages;probe.phase=ages*10;probe.poseIntensity=1;probe.style=pet.style;}
        p.extraPose=poseAPI?.sample(preview?probe:pet,slot.pose)||null;
        slot.rig.update(p,time,groundY);
        slot.offsetY=slot.rig.root.position.y;slot.rig.root.position.y+=h;
      } else {
        // Only pose sampling is throttled, not screen movement or floor alignment.
        slot.rig.root.position.set(p.x,h+slot.offsetY,p.y);
      }
    }
    if (!pending&&slots.length<count) void grow();
  }
  function hideAll() { for (const slot of slots) hide(slot); }
  function dispose() {
    disposed=true;
    for (const slot of slots) slot.rig.dispose();
    slots.length=0;
  }
  return {sync,hide:hideAll,dispose,info:()=>({active:slots.filter(s=>s.active).length,animated:slots.filter(s=>s.active&&s.animated).length,pool:slots.length,fallback})};
}
