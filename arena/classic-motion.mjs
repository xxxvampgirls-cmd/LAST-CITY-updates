import {reverseNeutralBlend} from './classic-motion-transition.mjs?v=1';
import {importedMaykPivots} from './classic-final04-mayk.mjs?v=1';
import {createNinjaForgedAxe,NINJA_AXE_EDGE} from './classic-ninja-forged-axe.mjs?v=1';
import {strikeVariation,contactPhase as alignContact} from './classic-combat-visual.mjs?v=1';
import {bindPersonality,heroHabit} from './classic-personality.mjs?v=habits1770';
import {paint,landmarks} from './classic-skin.mjs';
import {groundCast,strideMotion} from './classic-feet.mjs?v=personality-1';
// Quaternius Universal Animation Library, CC0. See tests/export-ual.py.
// Source armature is Z-up, facing -Y. Store parent-relative deltas in +Z forward.
let library,final04MaykLibrary;
export function loadFinal04MaykLibrary(){
 return final04MaykLibrary??=fetch(new URL('./classic-final04/mayk-ual.bin?v=1',import.meta.url)).then(async r=>{
  if(!r.ok)throw Error('Final04 MAYK UAL '+r.status);const data=await r.arrayBuffer(),n=new DataView(data).getUint32(0,true);
  const clips=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)));if(Object.keys(clips).length!==64||!clips.Dance_Loop)throw Error('Incomplete Final04 MAYK library');
  return {clips,data:new Int16Array(data,4+n)};
 }).catch(e=>{final04MaykLibrary=null;throw e});
}
export function loadLibrary(){
 return library??=fetch(new URL('./classic-ual.bin?v=living1',import.meta.url)).then(async r=>{
  if(!r.ok)throw Error('UAL '+r.status);
  const data=await r.arrayBuffer(),n=new DataView(data).getUint32(0,true);
  return {clips:JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n))),data:new Int16Array(data,4+n)};
 }).catch(e=>{library=null;throw e});
}
// The legacy samples of these aliases consist of one repeated pose. Keep the
// combat scheduler's original names/timings, but select real keyed clips for Oni.glb.
const silverClips=Object.freeze({Sword_Heavy_A:'Sword_Regular_A',Sword_Heavy_B:'Sword_Attack',OverhandThrow:'Sword_Regular_C'});
// Iskra's exported knockback and overhand tracks each contain one pose.
const iskraClips=Object.freeze({Hit_Knockback:'Hit_Chest',OverhandThrow:'Spell_Simple_Shoot'});
const oniClips=Object.freeze({Bow_Shoot:'Oni_Resonator_Shot',OverhandThrow:'Oni_Resonator_Burst'});
// Forest Golem strikes unarmed. Replace only its frozen presentation clips;
// the original profiles and impact scheduler still own the gameplay timing.
const forestGolemClips=Object.freeze({OverhandThrow:'Punch_Jab',Sword_Heavy_C:'Punch_Cross',Sword_Heavy_A:'Punch_Cross'});
// Guardian's library aliases are single-pose placeholders. Rebind the visual tracks only.
const guardianClips=Object.freeze({Sword_Heavy_C:'Sword_Regular_B',Sword_Heavy_A:'Sword_Attack'});
// The mage's legacy third cast is a repeated pose; retain the original hit scheduler.
const energyGolemClips=Object.freeze({OverhandThrow:'Spell_Simple_Shoot'});
// Kitsune needs a keyed torso recoil, not the static knockback placeholder.
const kitsuneClips=Object.freeze({Hit_Knockback:'Hit_Chest'});
// Use the keyed one-handed release for Lava Golem's stationary special shot.
const lavaGolemClips=Object.freeze({OverhandThrow:'Lava_Ember_Burst'});
// The heavy-hit slot pointed to a single pose on these seven runtime rigs.
// Use a keyed recoil distinct from each hero's existing light response.
const strongRecoil=Object.freeze({0:'Hit_Stomach',1:'Hit_Stomach',2:'Hit_Chest',3:'Hit_Stomach',5:'Hit_Chest',6:'Hit_Stomach',8:'Hit_Stomach',9:'Hit_Chest'});
export function presentationClip(id,name){
 if(name==='Hit_Knockback'&&Object.hasOwn(strongRecoil,id))return strongRecoil[id];
 const aliases=id===5?silverClips:id===3?oniClips:id===4?iskraClips:id===2?forestGolemClips:id===6?guardianClips:id===9?energyGolemClips:id===7?kitsuneClips:id===8?lavaGolemClips:null;
 return aliases&&Object.hasOwn(aliases,name)?aliases[name]:name;
}
// Oni carries a left-hand resonator, not the bow named by the legacy clip.
// Preserve the source full-body spell motion and bias the chest, wrists and
// elbows into a one-handed release. The burst winds up wider and recoils more.
const oniBias={
 Oni_Resonator_Shot:[[2,.04,-.13,0],[5,-.19,.12,.13],[6,.13,0,.05],[7,.09,-.17,.04],[11,.10,-.10,.10],[12,-.14,0,0]],
 Oni_Resonator_Burst:[[2,.13,-.23,-.08],[4,-.10,.08,0],[5,-.26,.17,.12],[6,.24,0,.10],[7,.16,-.20,.04],[11,.13,-.14,.08],[12,-.23,0,0]]
};
const lavaBurstBias=[[0,-.10,.05,0],[1,-.10,-.05,0],[2,.10,-.10,-.05],[4,-.12,0,0],[5,-.15,-.04,.10],[6,-.16,0,.03]];
function oniKey(B,base,axis,t){
 const v=t<=.29?t/.29:Math.max(0,(.79-t)/.50),pulse=v*v*(3-2*v);
 const recoil=t>.29?Math.sin(Math.PI*Math.min(1,(t-.29)/.35))*.22:0;
 const q=B.Quaternion.FromEulerAngles(axis[1]*pulse-axis[1]*recoil,axis[2]*pulse,axis[3]*pulse);
 return q.multiply(base).normalize();
}
// The shared UAL bank contains repeated-pose placeholders for these five IDs.
// Rebind only MAYK, retaining the public names and every gameplay timing.
const axeTimeline={
 Sword_Heavy_A:[[0,'Sword_Regular_A',0],[.56,'Sword_Regular_A',.28],[.773,'Sword_Regular_A',.53],[1,'Sword_Regular_A',1]],
 Sword_Heavy_C:[[0,'Sword_Heavy_Combo',.34],[.32,'Sword_Heavy_Combo',.42],[.60,'Sword_Heavy_Combo',.56],[1,'Sword_Heavy_Combo',.69]],
 Sword_Heavy_D:[[0,'Sword_Idle',.13],[.18,'Sword_Heavy_Combo',.07],[.46,'Sword_Heavy_Combo',.22],[.80,'Sword_Heavy_Combo',.35],[1,'Sword_Idle',.13]],
 Sword_GroundPound_RM:[[0,'Sword_Idle',.16],[.20,'NinjaJump_Start',.52],[.40,'NinjaJump_Start',.91],[.63,'Sword_Attack_Standing',.25],[.80,'Sword_Attack_Standing',.38],[.92,'NinjaJump_Land',.52],[1,'Sword_Idle',.16]],
 Sword_Block:[[0,'Sword_Idle',.16],[.18,'Shield_OneShot',.44],[.50,'Shield_OneShot',.50],[.73,'Shield_OneShot',.57],[1,'Sword_Idle',.16]]
};
function axePose(B,clips,data,clip,phase,j){
 const timeline=axeTimeline[clip];
 let a=0;
 while(a<timeline.length-2&&timeline[a+1][0]<phase)a++;
 const [t0,left,p0]=timeline[a],[t1,right,p1]=timeline[a+1];
 const f=Math.max(0,Math.min(1,(phase-t0)/(t1-t0)));
 function sample(name,u){
  const [offset,start,end]=clips[name],x=u*Math.ceil((end-start)/2),lo=Math.floor(x),hi=Math.ceil(x),v=x-lo;
  const k=offset+lo*69,e=offset+hi*69;
  if(j<0)return (data[k]+(data[e]-data[k])*v)/32767;
  const quat=i=>new B.Quaternion(data[i+1+j*4],data[i+2+j*4],data[i+3+j*4],data[i+4+j*4]).normalize();
  return B.Quaternion.Slerp(quat(k),quat(e),v).normalize();
 }
 if(left===right)return sample(left,p0+(p1-p0)*f);
 const lo=sample(left,p0),hi=sample(right,p1),blend=f*f*(3-2*f);
 return j<0?lo+(hi-lo)*blend:B.Quaternion.Slerp(lo,hi,blend).normalize();
}
// Keep the brace visibly distinct from relaxed aim while the shield is active.
const axeBrace={2:[.14,0,0],5:[-.34,.12,-.09],6:[-.27,0,0],11:[-.29,-.12,.11],12:[-.21,0,0],8:[-.12,0,0],14:[-.08,0,0]};
function axeValue(B,clips,data,bone,unit,name,phase,j){
 const v=axePose(B,clips,data,name,phase,j);
 if(j<0){
  const lift=name==='Sword_GroundPound_RM'?.10*Math.sin(Math.PI*phase)**2:0;
  return bone.position.add(new B.Vector3(0,(Math.max(-.09,Math.min(.09,v))+lift)*unit,0));
 }
 if(name==='Sword_Block'&&axeBrace[j]){
  const k=Math.sin(Math.PI*phase)**.75,[x,y,z]=axeBrace[j];
  return B.Quaternion.FromEulerAngles(x*k,y*k,z*k).multiply(v).normalize();
 }
 if(name==='Sword_Heavy_D'&&j===0){
  const turn=Math.max(0,Math.min(1,(phase-.14)/.78));
  return B.Quaternion.RotationAxis(B.Axis.Y,2*Math.PI*turn*turn*(3-2*turn)).multiply(v).normalize();
 }
 return v;
}
export function bindCast(B,scene,a,min,max,{clips,data},file){
 const rigs=autoHeroSkin(a,min,max,B,scene,file);
 for(const {sk} of rigs)a.skeletons.push(sk);
 const sources=Object.entries(clips);
 if(file==='voron'){
  if(clips.Spell_Simple_Shoot)sources.push(['Oni_Resonator_Shot',clips.Spell_Simple_Shoot]);
  if(clips.Spell_Double_Shoot_Loop)sources.push(['Oni_Resonator_Burst',clips.Spell_Double_Shoot_Loop]);
 }
 if(file==='magnific_image-to-3d_lJQ0Xsfgv9'&&clips.Pistol_Shoot)sources.push(['Lava_Ember_Burst',clips.Pistol_Shoot]);
 for(const [name,[offset,start,end]] of sources){
  const group=new B.AnimationGroup(name,scene);
  const axe=file==='mayk'&&Object.hasOwn(axeTimeline,name)&&axeTimeline[name].every(([,source])=>clips[source]);
  const silverGuard=file==='oni'&&name==='Sword_Idle';
  const guard=silverGuard?new Map([
   [5,B.Quaternion.FromEulerAngles(0,0,.18)],
   [6,B.Quaternion.FromEulerAngles(-.30,0,0)],
   [11,B.Quaternion.FromEulerAngles(0,0,-.27)],
   [12,B.Quaternion.FromEulerAngles(-.40,0,0)]
  ]):null;
  for(const {bones} of rigs){
   for(let j=-1;j<bones.length;j++){
    const bone=bones[Math.max(0,j)],keys=[];
    const anim=new B.Animation(name,j<0?'position':'rotationQuaternion',30,
     j<0?B.Animation.ANIMATIONTYPE_VECTOR3:B.Animation.ANIMATIONTYPE_QUATERNION,B.Animation.ANIMATIONLOOPMODE_CYCLE);
    const axis=(name==='Lava_Ember_Burst'?lavaBurstBias:oniBias[name])?.find(v=>v[0]===j);
    for(let k=0;k<=Math.ceil((end-start)/2);k++){
     const i=offset+k*69,p=i+1+j*4;
     const value=j<0?bone.position.add(new B.Vector3(0,data[i]*(max.y-min.y)/32767,0)):
      new B.Quaternion(data[p],data[p+1],data[p+2],data[p+3]).normalize();
     const relaxedGuard=guard?.get(j);
     const frame=Math.min(end-start,k*2);
     keys.push({frame,value:axe?axeValue(B,clips,data,bone,max.y-min.y,name,frame/Math.max(1,end-start),j):relaxedGuard?relaxedGuard.multiply(value).normalize():axis?oniKey(B,value,axis,frame/Math.max(1,end-start)):value});
    }
    anim.setKeys(keys);group.addTargetedAnimation(anim,bone);
   }
  }
  a.animationGroups.push(group);
 }
 return rigs;
}
// Gameplay strike clips and timings are unchanged. Locomotion parameters are
// visual offsets in fitted leg lengths, never movement multipliers.
function motion(strikes,cast,idle,hit,death,dash,strideWalk,strideRun,jog,duty,deathTime){
 return Object.freeze({strikes:Object.freeze(strikes),cast,idle,hit,death,dash,strideWalk,strideRun,jog,duty,deathTime});
}
const profiles={
 0:motion(['Attack01','Attack02','Attack03'],'PetalSweep','Idle_Loop','Hit_Chest','Death01','Sprint_Loop',1.48,2.33,61,.012,1.46),
 1:motion(['Sword_Attack_Standing','Sword_Heavy_A','Sword_Heavy_C'],'Sword_Heavy_D','Sword_Idle','Hit_Chest','Death01','Sprint_Loop',1.44,2.31,56,-.018,1.36),
 2:motion(['Punch_Cross','Punch_Jab','OverhandThrow'],'Kick','Idle_Loop','Hit_Stomach','Death02','Jog_Fwd_Loop',1.30,1.96,62,.035,1.56),
 3:motion(['Bow_Shoot','Bow_Shoot','Bow_Shoot'],'OverhandThrow','Idle_Loop','Hit_Chest','Death01','Sprint_Loop',1.42,2.22,54,-.006,1.42),
 4:motion(['Spell_Simple_Shoot','Spell_Double_Shoot_Loop','OverhandThrow'],'Spell_Double_Enter','Idle_Loop','Hit_Knockback','Death01','Sprint_Loop',1.34,2.12,55,.014,1.46),
 5:motion(['Sword_Heavy_A','Sword_Attack_Standing','OverhandThrow'],'Sword_Heavy_A','Sword_Idle','Hit_Stomach','Death02','Jog_Fwd_Loop',1.32,1.97,63,.043,1.58),
 6:motion(['Sword_Attack_Standing','Punch_Jab','Kick'],'Sword_Heavy_A','Sword_Idle','Hit_Chest','Death01','Sprint_Loop',1.48,2.36,51,-.031,1.32),
 7:motion(['Punch_Jab','Punch_Cross','Kick'],'Spell_Double_Enter','Idle_Loop','Hit_Knockback','Death02','Jog_Fwd_Loop',1.26,1.91,60,.026,1.54),
 8:motion(['Pistol_Shoot','Pistol_Shoot','Pistol_Shoot'],'OverhandThrow','Pistol_Idle_Loop','Hit_Chest','Death01','Sprint_Loop',1.39,2.18,57,.004,1.44),
 9:motion(['Spell_Double_Shoot_Loop','Spell_Simple_Shoot','OverhandThrow'],'Spell_Double_Enter','Idle_Loop','Hit_Stomach','Death02','Jog_Fwd_Loop',1.28,2.02,58,.031,1.5)
};
export function motionProfile(id){return profiles[id]||null}
const strikeIndex=n=>((Math.trunc(n||1)-1)%3+3)%3;
const clamp01=n=>Math.max(0,Math.min(1,n));
const locomotion=/^(Walk_Fwd|Walk_Formal|Jog_Fwd|Sprint)_Loop$/;
const devAliases=Object.freeze({idle:'@idle',walk:'Walk_Fwd_Loop',run:'Jog_Fwd_Loop',sprint:'Sprint_Loop',
 attack:'@attack',attack2:'@attack2',attack3:'@attack3',cast:'@cast',hit:'@hit',death:'@death',
 respawn:'Crouch_Exit',turnLeft:'Turn90_L',turnRight:'Turn90_R',block:'Sword_Block',roll:'Roll',
 dodgeLeft:'Dodge_Left',dodgeRight:'Dodge_Right'});
function devName(h,p){
 const n=Object.hasOwn(devAliases,h.devClip)?devAliases[h.devClip]:h.devClip;
 switch(n){
  case '@idle':return p.idle;case '@attack':return p.strikes[0];case '@attack2':return p.strikes[1];
  case '@attack3':return p.strikes[2];case '@cast':return p.cast;case '@hit':return p.hit;case '@death':return p.death;
  default:return n;
 }
}
// Normalized peak reach audited from tests/contact.py; this still drives original gameplay events.
const reach={Punch_Cross:.30,Punch_Jab:.231,Kick:.485,Sword_Attack_Standing:.283,Sword_Heavy_A:.773,OverhandThrow:.8};
export function impactDelay(a){
 const clip=profiles[a.team*5+a.i]?.strikes[strikeIndex(a.sequence)];
 return reach[clip]*a.period||null;
}
// The authoritative hit still comes from the original match scheduler.
const extraStrikes={
 1:['Sword_Regular_A','Sword_Regular_B','Sword_Regular_C','Sword_Heavy_A','Sword_Attack_Standing'],
 2:['Punch_Cross','Melee_Hook','OverhandThrow','Sword_Heavy_A','Sword_Heavy_C'],
 5:['Sword_Regular_B','Sword_Regular_C','Sword_Heavy_A','Sword_Heavy_B','Sword_Attack_Standing'],
 6:['Sword_Regular_A','Sword_Attack_Standing','Melee_Hook','Sword_Regular_C','Sword_Heavy_C'],
 7:['Punch_Jab','Punch_Cross','Melee_Hook','Shield_OneShot','Kick']
};
const clipContact={...reach,Attack01:.48,Attack02:.52,Attack03:.58,Bow_Shoot:.28,Pistol_Shoot:.26,Lava_Ember_Burst:.26,Spell_Simple_Shoot:.39,
 Spell_Double_Shoot_Loop:.39,Melee_Hook:.48,Shield_OneShot:.46,
 Sword_Regular_A:.44,Sword_Regular_B:.49,Sword_Regular_C:.55,
 Sword_Heavy_B:.52,Sword_Heavy_C:.60,Sword_Heavy_D:.67,Sword_Attack:.50,Oni_Resonator_Shot:.39};
const calmChoices=[
 ['Ready_Loop','Inspect_Loop','PetalIdle_Loop'],['Sword_Idle','Idle_FoldArms_Loop'],['Idle_Shield_Loop','Idle_FoldArms_Loop','Idle_Torch_Loop'],
 ['Idle_Lantern_Loop','Idle_FoldArms_Loop'],['Spell_Simple_Idle_Loop','Idle_Lantern_Loop','Idle_Talking_Loop'],
 ['Sword_Idle','Idle_FoldArms_Loop'],['Sword_Idle','Idle_Lantern_Loop'],
 ['Idle_Shield_Loop','Idle_Talking_Loop'],['Pistol_Idle_Loop','Idle_FoldArms_Loop'],
 ['Spell_Simple_Idle_Loop','Idle_Lantern_Loop']
];
const channelPoses=[
 ['Idle_Loop'],['Sword_Idle','Sword_Block'],['Idle_Shield_Loop','Shield_Block'],
 ['Rifle_Idle_Loop','Yes'],['Spell_Simple_Idle_Loop','Cast_Long'],
 ['Idle_Battle_Loop','Yes'],['Sword_Idle_Loop','Crouch_Idle_Loop'],
 ['Idle_Shield_Loop','Crouch_Idle_Loop'],['Pistol_Idle_Loop','Pistol_Aim_Loop'],
 ['Spell_Simple_Idle_Loop','Yes'],
];
const responsiveGait=new URLSearchParams(globalThis.location?.search).get('nextControls')==='1';
const stanceLock=responsiveGait&&new URLSearchParams(globalThis.location?.search).get('phase3')==='1';
const cinePose=new URLSearchParams(globalThis.location?.search).get('phase8')!=='0';
// Ease away from the endpoints and accelerate through the existing contact.
const phrasing=new URLSearchParams(globalThis.location?.search).get('phase9')!=='0';
// Strong anticipation for heavy tools, compact release for ranged heroes.
const anticipation=[.26,.36,.43,.13,.19,.32,.46,.39,.17,.24];
export function strikeTiming(t,contact,id){
 if(!(contact>.06&&contact<.94&&t>0&&t<1))return t;
 const before=t<contact,u=before?t/contact:(1-t)/(1-contact);
 const weight=phrasing?(anticipation[id]??.28):.28;
 const q=u*(1-weight+weight*u);
 return before?contact*q:1-(1-contact)*q;
}
export function playCast(u,h,t,height){
 const p=profiles[h.id];
 if(!p)return;
 const dt=Math.max(0,Math.min(.1,t-(u.time??t)));
 const dx=h.x-(u.x??h.x),dz=h.y-(u.y??h.y),d=Math.hypot(dx,dz);
 u.x=h.x;u.y=h.y;u.time=t;
 const angle=Math.PI/2-(h.angle||0),delta=angle-u.root.rotation.y;
 const yaw=Math.atan2(Math.sin(delta),Math.cos(delta));
 const turnRate=h.attack?32:responsiveGait?19+9*Math.abs(yaw)/Math.PI:18;
 u.root.rotation.y+=u.active?yaw*(1-Math.exp(-dt*turnRate)):yaw;
 const pace=Number.isFinite(h.speed)?Math.max(0,h.speed):dt?Math.min(270,d/dt):0;
 if(dt){
  const old=u.speed??pace;u.speed=old+(pace-old)*(1-Math.exp(-dt*(pace>old?(responsiveGait?23:18):(responsiveGait?24:14))));
 }
 const moving=!!h.walk&&((u.speed??pace)>4||d>.15)&&d<45;
 if(moving)u.running=(u.speed??pace)>(p.jog+(u.running?-7:3));
 const strike=h.strike>0,burst=moving&&(u.speed??pace)>135;
 const airSwing=h.id===5&&!strike&&h.attack>0&&!h.cast&&!h.hit&&!h.dash&&!h.dead&&!h.spawn;
 const command=h.id===1&&({Attack01:p.strikes[0],Attack02:p.strikes[1],Attack03:p.strikes[2],
    JumpAttack:'Sword_GroundPound_RM',SpinAttack:p.cast,Block:'Sword_Block',Roll:'Roll',
    DodgeLeft:'Dodge_Left',DodgeRight:'Dodge_Right',DodgeBackward:'Dodge_Left'})[h.motion];
 const map=u.groupByName??=new Map(u.a.animationGroups.map(x=>[x.name,x]));
 const forced=typeof h.devClip==='string'?map.get(presentationClip(h.id,devName(h,p))):null;
 const channel=Number.isFinite(h.recall)&&!h.dead&&!h.spawn
   ?(channelPoses[h.id]?.map(name=>map.get(name)).find(Boolean)||map.get(p.idle)):null;
 const context=h.personality,variant=strikeVariation(h.id,h.sequence);
 const habit=!forced&&!channel&&!moving&&!strike&&!h.attack&&!h.cast&&!h.hit&&!h.dash&&!h.dead&&!h.spawn&&!h.victory&&!command?(h.ownerMoment?{name:'companion-reply',phase:h.ownerMoment.phase}:heroHabit(h.id,context)):null;
 u.nativeHabit=h.id===0?habit:null;
 const alternate=strike&&Number.isFinite(h.visualContact)&&extraStrikes[h.id]?.[variant];
 const alternateClip=alternate&&presentationClip(h.id,alternate);
 // The lead's two combo follow-ups already have authoritative action IDs.
 // Do not substitute a random light swing for the axe combo finisher.
 const comboFollow=command&&/^Attack0[23]$/.test(h.motion)&&map.has(command);
 const strikeClip=comboFollow?command:alternateClip&&map.has(alternateClip)?alternateClip:presentationClip(h.id,p.strikes[strikeIndex(h.sequence)]);
 let idle=p.idle;
 if(moving||h.attack||h.cast||h.hit||h.dash||h.dead||h.spawn)u.restAt=t;
 else if(u.restAt==null)u.restAt=t;
 const relaxed=Math.max(0,t-u.restAt);
 const quiet=calmChoices[h.id];
 if(context?.intent==='guard')idle=({2:'Idle_Shield_Loop',4:'Spell_Simple_Idle_Loop',7:'Idle_Shield_Loop',9:'Spell_Simple_Idle_Loop'})[h.id]||p.idle;
 else if(context?.intent==='alert')idle=quiet?.[0]||p.idle;
 else if(quiet?.length&&relaxed>3.5&&((relaxed+h.id*.57)%7.3)<3.4)
  idle=quiet[Math.floor(relaxed/7.3)%quiet.length];
 if(habit)idle=p.idle;
 if(!map.has(idle))idle=p.idle;
 const walk=(u.speed??pace)<36&&map.has('Walk_Formal_Loop')?'Walk_Formal_Loop':'Walk_Fwd_Loop';
 const victory=h.id===0?'Victory':'Dance_Loop',celebrate=h.victory&&map.has(victory);
 let hitClip=h.hit?presentationClip(h.id,context?.hitStrength>.75?'Hit_Knockback':p.hit):null;
 // Native mobile Sakura has its own Knockback alias, unlike the original GLB.
 if(h.id===0&&hitClip&&!map.has(hitClip)&&map.has('Hit_Knockback'))hitClip='Hit_Knockback';
 const clip=h.dead?p.death:h.spawn?'Crouch_Exit':celebrate?victory:(command&&(!strike||!/^Attack0/.test(h.motion)))?command:(h.cast?presentationClip(h.id,p.cast):
   strike?strikeClip:h.hit?hitClip:
   airSwing?presentationClip(h.id,p.strikes[0]):h.dash||burst?p.dash:moving?(u.running?'Jog_Fwd_Loop':walk):idle);
 const special=h.dash&&!h.dead&&!h.spawn&&!command&&!strike&&!h.cast?
  (h.id===8?'Slide_Start':null):null;
 const petBeat=!h.dead&&!h.spawn&&!moving&&!command&&!strike&&!h.cast&&!h.hit&&!h.dash&&!celebrate&&
  context?.intent==='pet'&&[3,4,7].includes(h.id)&&((relaxed+h.id*.31)%8)<1.12;
 const g=forced||channel||(special&&map.get(special))||(petBeat&&map.get('Yes'))||map.get(clip)||map.get(p.idle);
 if(!g)return;
 const strikeAction=strike&&!h.dead&&!h.spawn&&!h.cast&&g.name===strikeClip;
 const specialMove=!!special&&g.name===special,idleGesture=petBeat&&g.name==='Yes';
 const loop=forced?(h.devClipLoop??g.name.endsWith('_Loop')):(celebrate||!specialMove&&!idleGesture&&!command&&!airSwing&&!h.dead&&!h.spawn&&!h.cast&&!strike&&!h.hit);
 const serial=forced?(h.devClipSerial??h.devClip):channel?'recall':
  h.dead?'death':h.spawn?'spawn':command?`move:${h.motionId??h.motion}`:
  h.cast?'cast':strike?`strike:${h.sequence}`:h.hit?'hit':airSwing?'air-swing':specialMove?'dash':idleGesture?'pet-yes':'neutral';
 const restarted=u.active!==g||u.loop!==loop||u.serial!==serial||u.forced!==!!forced;
 if(restarted&&!reverseNeutralBlend(u,g,loop,serial,!!forced,t)){
  if(u.previous)u.previous.stop();
  u.previous=u.active===g?null:u.active;
  u.previousSerial=u.previous?u.serial:null;u.previousLoop=!!u.previous&&u.loop;
  g.stop();g.start(loop,1);u.active=g;u.loop=loop;u.serial=serial;u.forced=!!forced;
  u.fade=u.previous?0:1;u.began=t;u.sampled=null;
 }
 const gaitClip=locomotion.test(g.name);
 const travel=moving&&loop&&!h.dash&&!forced&&!channel&&!celebrate&&gaitClip;
 // A moving retargeted strike keeps the authored upper body, but drives the legs
 // from actual world displacement exactly as locomotion does.
 const travelStrike=u.rigs.length>0&&moving&&!h.dead&&!h.spawn&&!h.dash&&!h.hit&&!forced&&!channel&&!celebrate&&
  (strike||h.cast||airSwing||/^Attack0[123]|SpinAttack/.test(h.motion||''))&&h.motion!=='JumpAttack';
 const locomoting=travel||travelStrike;
 if(stanceLock){
  if(locomoting)u.plantStop=null;
  else if(u.wasWalking)u.plantStop=t;
  u.wasWalking=locomoting;
 }
 const step=dt/(p.duty>.02?.155:.115);
 u.mix=clamp01((u.mix||0)+(locomoting?step:-step));
 const old=u.runWeight??0;
 u.runWeight=locomoting?clamp01(old+Math.max(-step,Math.min(step,Number(u.running)-old))):old;
 const weight=u.runWeight;
 const ref=u.rigs[0];
 const length=ref?ref.bones[9].position.length()+ref.bones[10].position.length():24;
 const authored=h.id===0?({Walk_Fwd_Loop:.76,Walk_Formal_Loop:.59,Jog_Fwd_Loop:1.015,Sprint_Loop:1.2})[g.name]:0;
 const cycle=authored?authored*u.root.scaling.x:Math.max(1,length*(p.strideWalk+(p.strideRun-p.strideWalk)*weight)*(ref?.unit??1));
 // Preserve phase on crossfades. Exclude warps, respawn and stationary jitter.
 const strideDelta=responsiveGait?(!dt||h.spawn||h.dead||h.dash||d>Math.max(12,dt*420)||d<.002?0:d/Math.max(.001,Math.abs(cycle))):d/cycle;
 const scrub=Number.isFinite(h.devClipPhase)&&forced;
 const timed=!loop&&!forced;
 let contactPhase=0;
 if(scrub||timed){
  const since=Math.max(0,t-u.began);
  const duration=h.dead?p.deathTime:h.spawn?1:command?h.duration:h.cast?.5:strike?h.period:airSwing?.34:specialMove?.42:idleGesture?1.1:.24;
  const age=h.dead?(h.deathAge??since):h.spawn?(h.spawnAge??since):since;
  let phase=scrub?clamp01(h.devClipPhase):
    !strikeAction&&command&&Number.isFinite(h.left)&&h.duration>0?clamp01(1-h.left/h.duration):
    strike&&!h.cast&&!h.dead&&!h.spawn&&h.period>0?clamp01(1-h.strike/h.period):
    clamp01(age/Math.max(.01,duration||.24));
  // A repeated contact extends recoilUntil even if the selected clip/serial is
  // unchanged. Bound the clip phase by the latest authoritative .18s recoil
  // age. Preserve the existing .24s sampling and initial observed blend.
  if(serial==='hit'&&g.name===hitClip&&Number.isFinite(h.hit)&&h.hit>0){
   const latest=clamp01((1-clamp01(h.hit))*.18/.24);
   if(phase>latest+1e-7)phase=latest;
  }
  if(strikeAction&&!scrub)phase=alignContact(cinePose&&u.premiumMotion?strikeTiming(phase,h.visualContact,h.id):phase,h.visualContact,clipContact[g.name]);
  else if(h.cast&&!scrub&&!h.dead&&!h.spawn&&((h.id===6&&g.name==='Sword_Attack')||(h.id===8&&g.name==='Lava_Ember_Burst')))
   phase=alignContact(phase,.18/.5,clipContact[g.name]);
  contactPhase=phase;g.pause();g.goToFrame(g.from+phase*(g.to-g.from));u.sampled=g;
 }else if(travel){
  // One distance-driven phase across travel clips, preserved on jog/stride swaps.
  u.phase=((u.phase||0)+strideDelta)%1;
  for(const track of [g,u.previous]){
   if(!track||!locomotion.test(track.name))continue;
   track.pause();track.goToFrame(track.from+u.phase*(track.to-track.from));
  }
  u.sampled=g;
 }else if(u.sampled===g){g.restart();u.sampled=null}
 if(travelStrike)u.phase=((u.phase||0)+strideDelta)%1;
 const forward=Math.PI/2-u.root.rotation.y;
 const movingBySpeed=Number.isFinite(h.speedX)&&Number.isFinite(h.speedY)&&Math.hypot(h.speedX,h.speedY)>3;
 if(movingBySpeed||d>.03){
  u.direction=movingBySpeed?strideMotion({dx:h.speedX,dz:h.speedY,angle:forward})
   :strideMotion({dx,dz,angle:forward});
 }
 const personal=u.personalityLayer??={mode:'off',phase:0,weight:0,variant:0};
 const mode=forced||channel||h.dead||h.spawn||h.dash||h.hit||celebrate?'off':(strike||h.cast||airSwing||/^Attack[0-9]|SpinAttack/.test(h.motion||''))?'attack':travel?'walk':habit?'habit':'idle';
 personal.mode=mode;personal.intent=context?.intent;
 personal.phase=mode==='attack'?contactPhase:mode==='walk'?(u.phase||0):mode==='habit'?habit.phase:relaxed;
 personal.weight=mode==='habit'?1:mode==='walk'?u.mix:mode==='idle'?['alert','guard'].includes(context?.intent)?.64:
  context?.intent==='recover'?.72:context?.intent==='pet'?1:.82:mode==='attack'?Math.max(.38,u.fade):0;
 personal.variant=h.cast?2:variant;
 for(const rig of u.rigs){
  rig.personality=personal;rig.personalityId=h.id;
  if(rig.scarf)rig.scarfMotion={time:t,speed:clamp01((u.speed||0)/135),turn:Math.max(-1,Math.min(1,yaw/.5)),strike:!!(strike||h.cast||/^Attack0[123]/.test(h.motion||'')),strikePhase:contactPhase,dead:!!h.dead};
  // Keep the final support through the whole 150 ms release, even when the
  // faster jog crossfade has already reached zero. Do not allocate per idle frame.
  const settling=stanceLock&&u.plantStop!=null&&t-u.plantStop<.15;
  if((!loop&&!travelStrike)||h.dash||d>=45||(!u.mix&&!settling)||forced){
   if(stanceLock)rig.anchors?.clear();else rig.anchors=null;
  }
  rig.groundedStrike=!forced&&!h.dead&&!h.dash&&!h.spawn&&(strike||airSwing||/^Attack[0-9]/.test(h.motion||'')||h.id===1&&/^(SpinAttack|Block)$/.test(h.motion||''))&&h.motion!=='JumpAttack';
  rig.slashing=h.id===1&&(forced?/Attack|Sword_|GroundPound/.test(g.name):!h.dead&&(strike||h.cast||/^Attack|SpinAttack|JumpAttack/.test(h.motion||'')));
  if(stanceLock&&(channel||celebrate||h.spawn||h.dead))rig.anchors?.clear();
  rig.gait=(loop||travelStrike)&&!h.dash&&!forced&&!channel&&!celebrate?{phase:u.phase||0,stride:cycle/rig.unit,run:weight,mix:u.mix,
    height,x:h.x,z:h.y,angle:forward,travel:locomoting,stanceLock,stopAge:u.plantStop==null?Infinity:t-u.plantStop,direction:u.direction,duty:p.duty,personalityId:h.id}:null;
 }
 if(u.previous){
  u.fade=clamp01(u.fade+dt/(loop?.16:.085));
  u.previous.setWeightForAllAnimatables(1-u.fade*u.fade*(3-2*u.fade));
  if(u.fade===1){u.previous.stop();u.previous=null}
 }
 g.setWeightForAllAnimatables(u.fade*u.fade*(3-2*u.fade));
 return g.name;
}
// Ninja: the two scarf strips are part of the original connected mesh.
// The measured rest-space mask after x=.32 contains exactly two strip components;
// no shoulder, face, hand or weapon vertices. Keep the collar and seam pinned.
export function ninjaScarfMask(x,y,z){
 // The lower tail curves below y=.75: 87 connected distal vertices
 // missed by the old rectangle (the neighbouring arm is on positive z).
 const lowerTip=x>.49&&y>=.68&&y<.75&&z<-.13;
 if(!lowerTip&&(x<=.32||y<.75||y>1.22||z>=.08))return null;
 const smooth=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)};
 const strip=y>.91?0:1,along=Math.max(0,(x-.32)*.72+(-z-(strip===0?.07:.04))*.69);
 return {strip,blend:smooth(.32,.365,x)*smooth(0,.115,along),tip:smooth(.10,.32,along)};
}
function bindNinjaScarf(B,sk,bones,pts,p,ids,weights,moreIds,moreWeights){
 if(p.length!==24253*3)return null;
 let count=0;for(let i=0;i<p.length;i+=3)if(ninjaScarfMask(p[i],p[i+1],p[i+2]))count++;
 if(count<550||count>1200)return null;
 const chains=[];
 for(const [strip,y,z] of [[0,.97,-.07],[1,.86,-.04]]){
  const origin=new B.Vector3(.32,y,z),tip=new B.Vector3(.48,y+(strip===0?.055:-.016),z-.12);
  const base=new B.Bone('scarf-'+strip+'-base',sk,bones[3],B.Matrix.Translation(origin.x-pts[3].x,origin.y-pts[3].y,origin.z-pts[3].z));
  const end=new B.Bone('scarf-'+strip+'-tip',sk,base,B.Matrix.Translation(tip.x-origin.x,tip.y-origin.y,tip.z-origin.z));
  chains.push([base,end]);
 }
 for(let i=0;i<p.length/3;i++){
  const mask=ninjaScarfMask(p[3*i],p[3*i+1],p[3*i+2]);if(!mask||mask.blend<1e-7)continue;
  const candidates=new Map();
  for(let k=0;k<8;k++){const j=4*i+k%4,id=(k<4?ids:moreIds)[j],w=(k<4?weights:moreWeights)[j]*(1-mask.blend);if(w>0)candidates.set(id,(candidates.get(id)||0)+w)}
  const [base,end]=chains[mask.strip];candidates.set(base.getIndex(),mask.blend*(1-mask.tip));candidates.set(end.getIndex(),mask.blend*mask.tip);
  const ranked=[...candidates].sort((a,b)=>b[1]-a[1]).slice(0,8),sum=ranked.reduce((v,r)=>v+r[1],0)||1;
  for(let k=0;k<8;k++){const j=4*i+k%4,item=ranked[k];(k<4?ids:moreIds)[j]=item?.[0]||0;(k<4?weights:moreWeights)[j]=(item?.[1]||0)/sum}
 }
 let time=0,speed=0,turn=0,tailSpeed=0,tailTurn=0,impulse=0,tailImpulse=0,lastSimulation;
 const q=B.Quaternion.FromEulerAngles(0,0,0);
 return {count,chains,update(dt,request){
  if(Number.isFinite(request?.time)){dt=request.time-(lastSimulation??request.time);lastSimulation=request.time;}
  dt=Math.min(.06,Math.max(0,dt));
  const blend=1-Math.exp(-dt*9),lag=1-Math.exp(-dt*4.8),dead=!!request?.dead;
  speed+=((dead?0:request?.speed||0)-speed)*blend;turn+=((dead?0:request?.turn||0)-turn)*blend;
  tailSpeed+=(speed-tailSpeed)*lag;tailTurn+=(turn-tailTurn)*lag;
  const kick=request?.strike&&!dead?Math.sin(Math.PI*clamp01(request.strikePhase||0)):0;
  impulse+=(kick-impulse)*blend;tailImpulse+=(impulse-tailImpulse)*lag;
  const damp=dead?.20:1;time+=dt*(2.2+4.1*speed);
  for(let i=0;i<chains.length;i++){
   const phase=time+i*1.63,baseAmp=(.065+.13*speed)*damp,tailAmp=(.095+.21*tailSpeed)*damp;
   const [base,end]=chains[i];
   B.Quaternion.FromEulerAnglesToRef(baseAmp*.65*Math.sin(phase-.7),(-.12*speed-.15*turn+.11*impulse)*damp+baseAmp*.48*Math.cos(phase),baseAmp*.48*Math.sin(phase+.5)+.06*impulse*damp,q);
   base.setRotationQuaternion(q,B.Space.LOCAL);
   B.Quaternion.FromEulerAnglesToRef(tailAmp*.9*Math.sin(phase-1.05),(-.13*tailSpeed-.18*tailTurn-.17*tailImpulse)*damp+tailAmp*.5*Math.cos(phase-.9),tailAmp*.72*Math.sin(phase-.45)+.09*tailImpulse*damp,q);
   end.setRotationQuaternion(q,B.Space.LOCAL);
  }
 }};
}
 function autoHeroSkin(a,min,max,B,scene,file){const H=max.y-min.y,W=max.x-min.x,cx=(min.x+max.x)/2,cz=(min.z+max.z)/2;const V=(x,y,z=0)=>new B.Vector3(cx+x*W,min.y+y*H,cz+z*H);// Normalized joint landmarks measured on the individual character silhouettes.
 const [ax,shoulder,ex,ey,wx,wrist,hx,waist,chin]=landmarks[file];
 const arm=ax*H/W,leg=hx*H/W;
 const defs=[['pelvis',-1,V(0,waist)],['spine',0,V(0,(waist+shoulder)/2)],
 ['chest',1,V(0,shoulder)],['neck',2,V(0,chin)],['head',3,V(0,chin+.045)]];
 for(const side of [-1,1]){
  const n=defs.length;
  defs.push(['shoulder'+side,2,V(side*arm,shoulder)],['elbow'+side,n,V(side*ex*H/W,ey)],
   ['hand'+side,n+1,V(side*wx*H/W,wrist)],['hip'+side,0,V(side*leg,waist)],
   ['knee'+side,n+3,V(side*leg*1.1,waist*.54)],['foot'+side,n+4,V(side*leg*1.18,waist*.16)]);
 }
 const rigs=[];for(const m of a.meshes){const imported=file==='mayk'&&m.skeleton?.bones.some(b=>b.name==='IK_hand.R'),oldSkeleton=imported?m.skeleton:null;if((m.skeleton&&!imported)||!m.getTotalVertices())continue;const p=m.getVerticesData(B.VertexBuffer.PositionKind);if(!p)continue;m.computeWorldMatrix(true);const inv=m.getWorldMatrix().clone().invert(),pts=defs.map(d=>B.Vector3.TransformCoordinates(d[2],inv)),mapped=imported?importedMaykPivots(B,m,pts):null,sk=new B.Skeleton('auto-'+m.name,'auto-'+m.uniqueId,scene),bones=[];for(let i=0;i<defs.length;i++){const par=defs[i][1],v=par<0?pts[i]:pts[i].subtract(pts[par]);bones.push(new B.Bone(defs[i][0],sk,par<0?null:bones[par],B.Matrix.Translation(v.x,v.y,v.z)));}const ids=mapped?.ids||new Float32Array(p.length/3*4),weights=mapped?.weights||new Float32Array(ids.length);const world=m.getWorldMatrix();const {moreIds,moreWeights}=mapped?{moreIds:new Float32Array(ids.length),moreWeights:new Float32Array(ids.length)}:paint(p,m.getIndices(),ids,weights,file,H,world,cx,min.y);
 const scarf=file==='mayk'?bindNinjaScarf(B,sk,bones,pts,p,ids,weights,moreIds,moreWeights):null;
 m.setVerticesData(B.VertexBuffer.MatricesIndicesKind,ids,false,4);m.setVerticesData(B.VertexBuffer.MatricesWeightsKind,weights,false,4);m.setVerticesData(B.VertexBuffer.MatricesIndicesExtraKind,moreIds,false,4);
 m.setVerticesData(B.VertexBuffer.MatricesWeightsExtraKind,moreWeights,false,4);
 m.numBoneInfluencers=8;m.skeleton=sk;if(oldSkeleton){const i=a.skeletons.indexOf(oldSkeleton);if(i>=0)a.skeletons.splice(i,1);oldSkeleton.dispose()}const clearance=({krayn:.39,voron:.14,'magnific_image-to-3d_WD4HkERcXe':.49,'magnific_image-to-3d_lJQ0Xsfgv9':.42})[file]||0;
 // The glTF root can reflect local X before the actor yaw is applied.
 // Use the bind transform, never infer handedness from a running turn.
 const lateralSign=world.m[0]<0&&Math.abs(world.m[0])>Math.abs(world.m[2])?-1:1;
 const rig={bones,sk,scarf,clearance,lateralSign,rest:pts,legs:[[8,.5],[14,0]],unit:48/H};
 // Cache actual weighted palm centroids and per-bone first moments once.
 // Runtime attachment requires no per-frame vertex scan.
 if(imported&&file==='mayk'){
  const patches=[7,13].map(id=>{
   const center=B.Vector3.Zero(),moments=new Map();let count=0;
   for(let v=0;v<p.length/3;v++){
    let weight=0;for(let j=0;j<4;j++)if(ids[4*v+j]===id)weight+=weights[4*v+j];
    if(weight<=.65)continue;
    const point=B.Vector3.FromArray(p,v*3);center.addInPlace(point);count++;
    for(let j=0;j<4;j++){
     const ix=4*v+j,w=weights[ix],bone=ids[ix];if(w<=0)continue;
     const m=moments.get(bone)||{bone,vec:B.Vector3.Zero(),weight:0};
     m.vec.addInPlace(point.subtract(pts[bone]).scale(w));m.weight+=w;moments.set(bone,m);
    }
   }
   return {offset:count>10?center.scale(1/count).subtract(pts[id]):B.Vector3.Zero(),moments:[...moments.values()].map(m=>({bone:m.bone,vec:m.vec.scale(1/count),weight:m.weight/count}))};
  });
  if(patches.every(p=>p.moments.length)){rig.palmOffsets=patches.map(p=>p.offset);rig.palmMoments=patches.map(p=>p.moments);}
 }
 rigs.push(rig);
 // Cache bind-space sole samples. Retargeted strikes preserve their
 // original knee and ankle curves but the supporting foot must meet the floor.
 const soles=[];
 let bottom=Infinity;
 for(let j=1;j<p.length;j+=3)bottom=Math.min(bottom,p[j]);
 for(let i=0;i<p.length/3;i++)if(p[3*i+1]<bottom+H*.04)soles.push(i);
 const style=bindPersonality(B,bones);
 const observer=scene.onBeforeRenderObservable.add(()=>{
  if(!m.isEnabled())return;
  style.apply(rig.personalityId,rig.personality);
  rig.scarf?.update(scene.getEngine().getDeltaTime()/1000,rig.scarfMotion);
  if(rig.gait)groundCast(B,rig,rig.gait);
  else if(rig.groundedStrike){
   sk.computeAbsoluteMatrices(true);
   const rows=bones.map(b=>b.getAbsoluteTransform().m);
   let floor=Infinity;
   for(const i of soles){
    let y=0;
    for(let k=0;k<8;k++){
     const j=4*i+(k%4),w=(k<4?weights:moreWeights)[j];
     if(!w)continue;
     const id=(k<4?ids:moreIds)[j],r=rows[id],a=pts[id];
     y+=w*((p[3*i]-a.x)*r[1]+(p[3*i+1]-a.y)*r[5]+(p[3*i+2]-a.z)*r[9]+r[13]);
    }
    floor=Math.min(floor,y);
   }
   if(Number.isFinite(floor)){
    const pos=bones[0].position.clone();pos.y+=bottom-floor+(file.endsWith('lJQ0Xsfgv9')?rig.clearance/rig.unit:0);
    bones[0].position=pos;sk.computeAbsoluteMatrices(true);
   }
  }
 });
 const after=scene.onAfterRenderObservable.add(()=>style.restore());
 m.onDisposeObservable.addOnce(()=>{scene.onBeforeRenderObservable.remove(observer);scene.onAfterRenderObservable.remove(after)});if(file==="mayk")equipNinja(B,scene,m,sk,H,rig);}return rigs}

// GPT PR232 numeric IK guard: preserve the existing authored wrist targets,
// but project an unreachable request into the true arm annulus.
function projectMaykWrist(B,start,requested,upper,lower,authored,outerFactor=1){
 const V=B.Vector3;if(![upper,lower,outerFactor].every(Number.isFinite)||upper<=0||lower<=0)return null;
 const eps=Math.min(upper,lower)*1e-4,min=Math.abs(upper-lower)+eps,max=Math.max(min,Math.min(upper+lower-eps,(upper+lower)*outerFactor));
 const raw=requested.subtract(start),len=raw.length();if(!Number.isFinite(len))return null;
 let dir=len>1e-8?raw.scale(1/len):authored?.clone();
 if(!dir||!dir.asArray().every(Number.isFinite)||dir.lengthSquared()<1e-12)dir=V.Right();else dir.normalize();
 const d=Math.max(min,Math.min(max,len)),end=start.add(dir.scale(d));
 return {end,dir,d,residual:V.Distance(end,requested)};
}
export function solveMaykArmReach(B,start,requested,upper,lower,authored,pole,outerFactor=1){
 const p=projectMaykWrist(B,start,requested,upper,lower,authored,outerFactor);if(!p)return null;
 const V=B.Vector3,{dir,d,end}=p,along=Math.max(-upper,Math.min(upper,(upper*upper-lower*lower+d*d)/(2*d)));
 const safePole=pole?.asArray().every(Number.isFinite)?pole:V.Zero();let bend=safePole.subtract(dir.scale(V.Dot(safePole,dir)));
 if(bend.lengthSquared()<1e-10){const axis=[V.Right(),V.Up(),V.Forward()].sort((a,b)=>Math.abs(V.Dot(a,dir))-Math.abs(V.Dot(b,dir)))[0];bend=axis.subtract(dir.scale(V.Dot(axis,dir)));}
 bend.normalize();const elbow=start.add(dir.scale(along)).add(bend.scale(Math.sqrt(Math.max(0,upper*upper-along*along))));
 return {...p,elbow};
}
function equipNinja(B,scene,m,sk,H,rig){
 const V=B.Vector3,Q=B.Quaternion;
 const history=[],trail=new B.Mesh('Ninja crescent trace',scene);
 trail.isPickable=false;trail.alwaysSelectAsActiveMesh=true;trail.hasVertexAlpha=true;
 const mat=trail.material=new B.StandardMaterial('Moon edge',scene);
 mat.disableLighting=true;mat.emissiveColor=new B.Color3(.19,.81,1);
 mat.backFaceCulling=false;mat.alphaMode=B.Engine.ALPHA_ADD;mat.alpha=.72;mat.disableDepthWrite=true;
 const xyz=new Float32Array(16*3),tint=[],faces=[];
 for(let j=0;j<8;j++){
  tint.push(.32,.66,1,0,1,1,1,1-j/7);
  if(j){const k=2*j;faces.push(k-2,k-1,k,k,k-1,k+1)}
 }
 trail.setVerticesData('position',xyz,true);trail.setVerticesData('color',tint);trail.setIndices(faces);
 trail.setEnabled(false);
 function sampleEdge(){
  const now=performance.now();
  if(!m.isEnabled()||!rig.slashing){history.length=0;trail.setEnabled(false);return}
  if(history.length&&now-history[0].t<10)return;
  const w=prop.computeWorldMatrix(true);
  const tip=V.TransformCoordinates(new V(...NINJA_AXE_EDGE.tip),w);
  if(history.length&&(now-history[0].t>100||V.Distance(tip,history[0].tip)>50))history.length=0;
  history.unshift({t:now,tip,heel:V.TransformCoordinates(new V(...NINJA_AXE_EDGE.heel),w)});
  if(history.length>8)history.pop();
  for(let j=0;j<8;j++){
   const point=history[Math.min(j,history.length-1)];
   point.heel.toArray(xyz,j*6);point.tip.toArray(xyz,j*6+3);
  }
  trail.updateVerticesData('position',xyz);trail.setEnabled(history.length>1);
 }
 m.onDisposeObservable.addOnce(()=>{trail.dispose();mat.dispose()});
 // Stable mount ID: the carry inspector resolves this transform by name.
 const prop=new B.TransformNode('Kitsune • crescent',scene);
 prop.parent=m;prop.scaling.setAll(H);prop.rotationQuaternion=Q.Identity();
 const forged=createNinjaForgedAxe(B,scene);forged.parent=prop;
 const bones=sk.bones,at=i=>bones[i].getAbsolutePosition();
 const reachQuery=new URLSearchParams(globalThis.location?.search||''),reachRequested=reachQuery.get('maykReachGuard')==='1',reachQA=reachQuery.get('maykReachGuardQA')==='1';
 const useReach=()=>reachRequested&&(!reachQA||scene.metadata?.maykReachGuard!==false);
 function palmGrip(){
  const guarded=useReach();let reachResidual=0,segmentError=0;
  const chest=at(2),shoulder=at(5),other=at(11),r=at(7),l=at(13);
  const side=shoulder.subtract(other).normalize(),auth=r.subtract(l).normalize(),swing=rig.slashing?1:0,front=new V(0,0,1);
  // Hold across the torso with a diagonal guard, instead of across the face.
  const axis=side.scale(1.05).add(new V(0,swing?Math.max(-.58,Math.min(.65,auth.y*.68)):.27,swing?Math.max(-.42,Math.min(.7,auth.z*.8)):.12)).normalize();
  const guard=chest.add(new V(.035*H,-.075*H,.17*H)),center=V.Lerp(guard,V.Center(r,l),swing?.56:.12);
  center.y=Math.min(center.y,chest.y+.015*H);center.z=Math.max(center.z,chest.z+.145*H);
  const half=.076*H,targets=[center.add(axis.scale(half)),center.subtract(axis.scale(half))],rot=[],deltas=[],elbows=[at(6).clone(),at(12).clone()];
  for(let j=0;j<2;j++){
   const y=j?13:7,sign=j?1:-1,fore=at(y).subtract(at(y-1)).normalize(),across=V.Cross(axis,fore);
   if(across.lengthSquared()<.001)across.copyFrom(V.Cross(axis,front));across.normalize();
   const normal=V.Cross(across,axis).normalize(),grip=Q.RotationQuaternionFromAxis(axis.scale(sign),normal.scale(-1),across.scale(sign));
   rot[j]=Q.Slerp(bones[y].getRotationQuaternion(B.Space.WORLD),grip,.82);deltas[j]=V.Zero();
   rig.palmOffsets[j].rotateByQuaternionToRef(rot[j],deltas[j]);
  }
  // Solve reachable wrist positions for palm targets; retain the authored elbow pole.
  for(let step=0;step<6;step++)for(let j=0;j<2;j++){
   const y=j?11:5,start=at(y),v=targets[j].subtract(deltas[j]).subtract(start),d=v.length(),reach=(bones[y+1].position.length()+bones[y+2].position.length())*.985;
   if(guarded){const wrist=targets[j].subtract(deltas[j]),q=projectMaykWrist(B,start,wrist,bones[y+1].position.length(),bones[y+2].position.length(),at(y+2).subtract(start),.985);if(q&&q.residual>1e-8){const shift=q.end.subtract(wrist);targets[0].addInPlace(shift);targets[1].addInPlace(shift);}}
   else if(d>reach){const shift=v.scale((reach-d)/d);targets[0].addInPlace(shift);targets[1].addInPlace(shift)}
  }
  for(let j=0;j<2;j++){
   const y=j?11:5,start=at(y),requested=targets[j].subtract(deltas[j]),upper=bones[y+1].position.length(),lower=bones[y+2].position.length(),pole=elbows[j].subtract(start);let end=requested,elbow;
   if(guarded){const q=solveMaykArmReach(B,start,requested,upper,lower,at(y+2).subtract(start),pole,.985);if(!q)continue;end=q.end;elbow=q.elbow;reachResidual=Math.max(reachResidual,q.residual);}
   else{const v=end.subtract(start),d=Math.max(1e-6,v.length()),dir=v.scale(1/d),along=(upper*upper-lower*lower+d*d)/(2*d),fallback=new V(j?1:-1,-1,-.45),bend=pole.subtract(dir.scale(V.Dot(pole,dir)));
    if(bend.lengthSquared()<.00001)bend.copyFrom(fallback.subtract(dir.scale(V.Dot(fallback,dir))));bend.normalize();elbow=start.add(dir.scale(along)).add(bend.scale(Math.sqrt(Math.max(0,upper*upper-along*along))));}
   for(const [n,goal] of [[y,elbow],[y+1,end]]){
    const origin=at(n),before=at(n+1).subtract(origin).normalize(),after=goal.subtract(origin).normalize(),q=Q.Identity();
    Q.FromUnitVectorsToRef(before,after,q);bones[n].setRotationQuaternion(q.multiply(bones[n].getRotationQuaternion(B.Space.WORLD)),B.Space.WORLD);sk.computeAbsoluteMatrices(true);
   }
   bones[y+2].setRotationQuaternion(rot[j],B.Space.WORLD);sk.computeAbsoluteMatrices(true);if(guarded)segmentError=Math.max(segmentError,Math.abs(V.Distance(at(y),at(y+1))-upper),Math.abs(V.Distance(at(y+1),at(y+2))-lower));
  }
  const palms=rig.palmMoments.map(ms=>{const v=V.Zero();for(const m of ms){const mx=bones[m.bone].getAbsoluteTransform();v.addInPlace(V.TransformNormal(m.vec,mx)).addInPlace(mx.getTranslation().scale(m.weight))}return v});
  const pd=palms[0].subtract(palms[1]),distance=pd.length(),actualAxis=distance>.09*H&&distance<.23*H?pd.scale(1/distance):axis;
  prop.position.copyFrom(V.Center(palms[0],palms[1]));
  const right=V.Cross(actualAxis,Math.abs(actualAxis.z)>.985?V.Right():front).normalize();
  prop.rotationQuaternion.copyFrom(Q.RotationQuaternionFromAxis(right,actualAxis,V.Cross(right,actualAxis)));
  prop.metadata={gap:Math.abs(distance-2*half)/(2*H),palmGrip:true,...(guarded?{reachGuard:true,reachResidual:reachResidual/H,segmentError:segmentError/H}:{})};
  if(rig.slashing)sk.prepare(true);
  sampleEdge();
 }
 const obs=scene.onBeforeRenderObservable.add(()=>{
  if(!m.isEnabled()){sampleEdge();return;}
  sk.computeAbsoluteMatrices(true);
  const r=at(7),l=at(13),shoulder=at(5),other=at(11);
  if(scene.metadata?.classicLobbyDance){
   const back=at(2);prop.position.set(back.x,back.y-.14*H,back.z-.19*H);
   prop.rotationQuaternion.copyFrom(Q.FromEulerAngles(0,0,-.39));sampleEdge();return;
  }
  if(rig.palmOffsets){palmGrip();return;}
  const showcase=scene.metadata?.classicNinjaShowcase===true,guarded=useReach();let reachResidual=0,segmentError=0;
  const center=V.Lerp(r,l,.32);
  if(showcase){
   center.y-=.157*H;
   if(scene.activeCamera){
    const screenRight=V.TransformNormal(scene.activeCamera.getDirection(V.Right()),m.computeWorldMatrix(true).clone().invert()).normalize();
    center.addInPlace(screenRight.scale(.081*H));
   }
  }
  center.z=Math.max(center.z,(shoulder.z+other.z)*.5+.13*H);
  const axis=r.subtract(l).scale(.5).add((showcase?new V(-.22,.113,.092):new V(-.05,.21,.09)).scale(H)).normalize();
  // Leave room between the head of the axe and the face during a close guard.
  const head=at(4);
  if(Math.abs(center.x-head.x)<.18*H&&center.y>head.y-.36*H)
   center.z=Math.max(center.z,head.z+.19*H);
  const a=center.add(axis.scale(.076*H)),b=center.subtract(axis.scale(.076*H));
  // Keep both grip points inside the two arm reach spheres.
  for(let k=0;k<4;k++)for(const [base,goal] of [[5,a],[11,b]]){
   const origin=at(base),diff=goal.subtract(origin),len=diff.length();
   const reach=(bones[base+1].position.length()+bones[base+2].position.length())*.995;
   if(guarded){const q=projectMaykWrist(B,origin,goal,bones[base+1].position.length(),bones[base+2].position.length(),at(base+2).subtract(origin),.995);if(q&&q.residual>1e-8){const shift=q.end.subtract(goal);a.addInPlace(shift);b.addInPlace(shift);}}
   else if(len>reach){const shift=diff.scale((reach-len)/len);a.addInPlace(shift);b.addInPlace(shift)}
  }
  for(const [i,requested,side] of [[5,a,-1],[11,b,1]]){
   const start=at(i),upper=bones[i+1].position.length(),lower=bones[i+2].position.length(),pole=new V(side,-1,-.45);let end=requested,elbow;
   if(guarded){const q=solveMaykArmReach(B,start,requested,upper,lower,at(i+2).subtract(start),pole,.995);if(!q)continue;end=q.end;elbow=q.elbow;reachResidual=Math.max(reachResidual,q.residual);}
   else{const v=end.subtract(start),d=Math.max(1e-6,v.length()),dir=v.scale(1/d),along=(upper*upper-lower*lower+d*d)/(2*d),bend=pole.subtract(dir.scale(V.Dot(dir,pole))).normalize();elbow=start.add(dir.scale(along)).add(bend.scale(Math.sqrt(Math.max(0,upper*upper-along*along))));}
   for(const [j,goal] of [[i,elbow],[i+1,end]]){
    const origin=at(j),before=at(j+1).subtract(origin).normalize(),after=goal.subtract(origin).normalize();
    const q=Q.Identity();Q.FromUnitVectorsToRef(before,after,q);
    bones[j].setRotationQuaternion(q.multiply(bones[j].getRotationQuaternion(B.Space.WORLD)),B.Space.WORLD);
    sk.computeAbsoluteMatrices(true);
   }
   if(guarded)segmentError=Math.max(segmentError,Math.abs(V.Distance(at(i),at(i+1))-upper),Math.abs(V.Distance(at(i+1),at(i+2))-lower));
  }
  prop.position.copyFrom(guarded?V.Center(at(7),at(13)):V.Center(a,b));
  const right=V.Cross(axis,Math.abs(axis.z)>.985?V.Right():V.Forward()).normalize();
  // Align each mitten to the shaft without inheriting the source sword wrist twist.
  for(const i of [7,13]){
   const side=i===7?-1:1;
   const palm=at(i).subtract(at(i-1)).normalize();
   const across=V.Cross(axis,palm);
   if(across.lengthSquared()<.001)continue;
   across.normalize();
   const normal=V.Cross(across,axis).normalize();
   const grip=Q.RotationQuaternionFromAxis(axis.scale(side),normal.scale(-1),across.scale(side));
   const old=bones[i].getRotationQuaternion(B.Space.WORLD);
   bones[i].setRotationQuaternion(Q.Slerp(old,grip,.52),B.Space.WORLD);
  }
  let displayRight=right;
  if(showcase&&scene.activeCamera){
   const cameraHere=V.TransformCoordinates(scene.activeCamera.globalPosition,m.computeWorldMatrix(true).clone().invert());
   const toward=cameraHere.subtract(prop.position);
   const normal=toward.subtract(axis.scale(V.Dot(toward,axis)));
   if(normal.lengthSquared()>.000001)displayRight=normal.normalize();
  }
  const baseRoll=Q.RotationQuaternionFromAxis(displayRight,axis,V.Cross(displayRight,axis));
  // In a sprint the retarget's low grip can turn the crescent nearly flat.
  // Roll only around the round shaft: grip spacing and authored motion stay intact.
  const carry=rig.slashing?0:(rig.gait?.mix??0)*clamp01((.98-Math.abs(axis.y))/.26);
  if(carry){
   const standingRight=V.Cross(axis,V.Up()).normalize();
   const upright=Q.RotationQuaternionFromAxis(standingRight,axis,V.Cross(standingRight,axis));
   Q.SlerpToRef(baseRoll,upright,carry,prop.rotationQuaternion);
  }else prop.rotationQuaternion.copyFrom(baseRoll);
  if(rig.slashing)sk.prepare(true);
  sampleEdge();
  prop.metadata={gap:Math.max(V.Distance(at(7),a),V.Distance(at(13),b))/H,...(guarded?{reachGuard:true,reachResidual:reachResidual/H,segmentError:segmentError/H}:{})};
 });
 m.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
}

