// Original lobby choreography. Unscaled time comes from the original menu media,
// never from scene creation so changing heroes joins the phrase already playing.
export const BEAT=60/109.20, OFFSET=.389;
const LEN=8;
export function phaseAt(seconds){
 if(!Number.isFinite(seconds)||seconds<=OFFSET)return 0;
 const beat=(seconds-OFFSET)/BEAT, phase=beat%LEN;
 return LEN-phase<1e-9?0:phase;
}
// Eight explicit counts per phrase. Pose tuples encode weight, body turn,
// left reach/lift, right reach/lift and lead-foot action, in that order.
const cues={
 bow:[0,0,0,-.07,0,-.07,0], left:[-.65,-.30,.36,.75,-.17,.21,-.45],
 right:[.65,.30,-.17,.21,.36,.75,.45], fan:[0,.23,.29,.87,.25,.68,0],
 fanLow:[-.42,-.23,-.08,.36,.55,.31,-.24], turn:[.25,.58,.30,.33,-.24,.53,.3],
 ward:[-.25,-.58,-.21,.53,.39,.34,-.31], mark:[-.24,.04,.19,.19,-.09,.23,0],
 stampL:[-.85,-.09,.15,.34,-.23,.42,-.93], stampR:[.85,.09,-.23,.42,.15,.34,.93],
 jabL:[-.14,.45,-.69,.24,.3,.54,-.25], jabR:[.14,-.45,.3,.54,-.69,.24,.25],
 low:[.05,.02,.39,.25,.39,.25,0], point:[.34,.31,-.16,.38,-.71,.53,.21],
 high:[0,0,.20,.91,.20,.91,.06], cross:[-.24,.06,-.42,.19,-.45,.24,.16],
 salute:[.26,-.24,.24,.19,-.59,.67,.11], flare:[-.1,.12,.48,.66,.48,.66,0],
 glideL:[-.76,-.34,-.11,.75,.58,.33,-.39],glideR:[.76,.34,.58,.33,-.11,.75,.39],
 snapL:[-.47,.38,-.45,.66,.44,.18,-.41],snapR:[.47,-.38,.44,.18,-.45,.66,.41],
};
const choreography=[
 // Sakura: fan and courtly bow.
 [['bow','fan','glideL','fanLow','turn','glideR','flare','mark'],.88,.78],
 // Kitsune: alternating snaps and low shuffles.
 [['cross','snapL','jabR','low','snapR','jabL','high','right'],.92,1.08],
 // Guardian: heavy planted countersteps.
 [['low','stampL','ward','jabL','stampR','turn','jabR','flare'],.65,1.05],
 // Archer: watchful side steps and a far point.
 [['mark','glideR','point','ward','glideL','salute','right','bow'],.80,.88],
 // Mage: sweep, levelling palms, lift and resolve.
 [['fanLow','flare','glideR','high','fan','glideL','cross','bow'],.99,.71],
 // Oni: two emphatic stamps and a shoulder feint.
 [['stampL','jabR','low','turn','stampR','jabL','high','ward'],.81,1.13],
 // Reaper: slow sweeping cuts around a crossed resting pose.
 [['cross','left','turn','glideR','fanLow','ward','right','bow'],.75,.85],
 // Nexia: boxing footwork, neither direction repeats.
 [['jabL','snapR','stampL','cross','jabR','snapL','stampR','low'],.78,1.06],
 // Shooter: syncopated side point and salute.
 [['salute','point','snapR','left','right','jabR','snapL','mark'],.83,.94],
 // Krayn: rise, shoulder turns, then an expansive finish.
 [['bow','ward','fanLow','glideL','high','turn','flare','glideR'],.84,.69],
];
const profiles=choreography.map(([counts,arms,legs])=>counts.map((key,i)=>{
 const [sway,twist,lreach,llift,rreach,rlift,step]=cues[key], heavy=(i%2===0?.07:.025);
 const out={
  pelvis:[.022+heavy,.095*twist,.12*sway],
  spine:[-.035,.165*twist,-.10*sway],
  chest:[-.027,.32*twist,-.18*sway],
  head:[heavy*1.25,-.28*twist,.095*sway],
 };
 for(const [side,reach,lift] of [[-1,lreach,llift],[1,rreach,rlift]]){
  const travel=Math.max(0,side*step)*legs;
  out['shoulder'+side]=[-.37*reach*arms,.22*reach*side*arms,-side*.70*lift*arms];
  out['elbow'+side]=[-(.12+Math.abs(reach)*.72)*arms,side*.065,-side*.17*lift*arms];
  out['hand'+side]=[-.16*lift,side*.19*reach,side*.14*lift];
  out['hip'+side]=[-.25*travel,.12*twist,side*(.08+.08*Math.abs(sway))-.11*sway];
  out['knee'+side]=[.075+.47*travel,0,0];
  out['foot'+side]=[-.04-.19*travel,.08*twist,0];
 }
 return out;
}));
export const profileFor=id=>profiles[id]||profiles[0];
const native={
 hips:'pelvis',spine:'spine',chest:'chest',head:'head',
 shoulderl:'shoulder-1',shoulderr:'shoulder1',forearml:'elbow-1',forearmr:'elbow1',
 handl:'hand-1',handr:'hand1',hipl:'hip-1',hipr:'hip1',shinl:'knee-1',shinr:'knee1',footl:'foot-1',footr:'foot1',
 // Sakura's native Marrow rig. Upper arms animate, not the clavicle pivots.
 leftupperarm:'shoulder-1',rightupperarm:'shoulder1',leftlowerarm:'elbow-1',rightlowerarm:'elbow1',
 lefthand:'hand-1',righthand:'hand1',leftupperleg:'hip-1',rightupperleg:'hip1',
 leftlowerleg:'knee-1',rightlowerleg:'knee1',leftfoot:'foot-1',rightfoot:'foot1',
};
export function createDance(B,skeletons,id){
 const Q=B.Quaternion,poses=profileFor(id), tracks=[];
 for(const sk of skeletons)for(const bone of sk.bones){
  const key=Object.hasOwn(poses[0],bone.name)?bone.name:native[bone.name.toLowerCase().replace(/[^a-z]/g,'')];
  if(!key)continue;
  const target=bone.getTransformNode?.()||bone;
  const get=()=>target.rotationQuaternion?.clone()??Q.FromEulerAngles(target.rotation?.x||0,target.rotation?.y||0,target.rotation?.z||0);
  tracks.push({target,get,base:get(),keys:poses.map(frame=>Q.FromEulerAngles(...frame[key]))});
 }
 let phase=0,seconds=0;
 return {tracks:tracks.length,get phase(){return phase},get seconds(){return seconds},
 // Read the actual animated Idle pose after stopping its animation group.
 recapture(){for(const tr of tracks)tr.base=tr.get()},
 apply(songTime,weight){
  seconds=songTime;phase=phaseAt(seconds);const frame=Math.floor(phase),next=(frame+1)%LEN;
  const t=phase-frame,s=t*t*(3-2*t);
  for(const tr of tracks){
   const delta=Q.Slerp(tr.keys[frame],tr.keys[next],s);
   tr.target.rotationQuaternion=weight<=0?tr.base.clone():tr.base.multiply(weight<1?Q.Slerp(new Q(),delta,weight):delta);
  }
 }};
}
