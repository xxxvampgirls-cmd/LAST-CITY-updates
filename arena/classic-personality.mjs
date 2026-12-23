// Original keyed additive motion for the Classic cast, in radians.
// Channels: pelvis roll, chest pitch/yaw, neck yaw/roll, opposed upper-arm
// swing (left/right), elbow curl (left/right); constrained for auto-skinned rigs.
const IDLE=[0,.22,.51,.77,1],WALK=[0,.25,.5,.75,1],COMBAT=[0,.20,.45,.66,.84,1];
const neutral=()=>[0,0,0,0,0,0,0,0,0];
function mirror(v){const [a,b,c,d,e,f,g,h,i]=v;return [-a,b,-c,-d,-e,g,f,i,h]}
function profile(name,idle,left,right,walk,signature,anticipation,contact,follow){
 return {name,idle:[neutral(),left,idle,right,neutral()],
  walk:[neutral(),walk,neutral(),mirror(walk),neutral()],
  attack:[neutral(),anticipation,signature,contact,follow,neutral()]};
}
export const castPersonality=Object.freeze([
 profile('Sakura · measured guard',
  [-.06,-.03,.09,-.14,.04,-.09,.08,.13,.15],[-.04,.03,-.05,.1,.04,-.14,.03,.07,.02],[.02,-.02,.08,-.02,-.06,.03,.07,.13,0],
  [.08,.05,.07,-.06,.025,-.13,.08,.05,-.02],
  [-.07,-.11,-.18,.06,.05,-.24,.14,.22,.05],[.06,-.03,.17,-.07,-.02,.16,-.16,.05,.23],
  [.07,.02,-.12,.07,-.04,-.15,.13,.16,.18],[.03,.04,-.04,.03,0,-.06,.07,.08,.06]),
 profile('Ninja · low crescent cut',
  [-.1,.10,.02,-.25,.07,-.10,.13,.22,.10],[.02,.04,-.12,.18,-.04,.11,-.09,.07,.19],[.05,.03,.09,.15,.04,.07,.02,.04,.14],
  [.045,.12,.10,-.08,.06,-.15,.05,.12,.07],
  [-.08,.18,-.18,.12,.02,-.14,.23,.18,.18],[.065,.05,.22,-.08,-.04,-.20,-.12,.05,.19],
  [.07,-.05,-.16,.16,-.07,.18,-.15,.12,.24],[.03,.06,.07,-.05,.05,.09,-.06,.04,.07]),
 profile('Golem · planted hammer',
  [.03,-.02,.08,.12,-.06,.05,.09,.16,.20],[.08,.04,.09,-.12,.09,-.04,.04,.10,.08],[-.05,.05,-.04,.08,-.05,.05,-.06,.12,.08],
  [.13,.12,.05,-.02,.06,-.045,.06,.05,.04],
  [.15,-.13,.04,.02,-.075,-.20,-.18,.20,.23],[-.07,-.1,-.10,.09,.04,.12,.14,.16,.13],
  [-.14,.17,.10,-.10,.05,.21,.18,-.02,.01],[-.065,.08,-.06,.07,-.03,.09,.11,.08,.03]),
 profile('Oni · fixed aim and recoil',
  [.04,-.05,-.10,.17,.04,.08,-.10,.06,.19],[.09,-.03,-.04,-.09,-.045,.06,-.06,.12,.14],[-.04,.025,.10,-.14,.0,-.05,.05,.02,.12],
  [.03,.02,.09,.045,-.03,.02,.04,.17,.09],
  [-.035,-.025,.13,-.05,.015,.17,-.21,.12,.15],[.04,.025,-.05,.08,-.02,-.10,.08,.08,.11],
  [.02,-.075,.055,-.06,.015,-.055,.12,.11,.16],[-.03,.02,.04,-.09,.01,-.055,.04,.06,.05]),
 profile('Tanuki · oblique spell',
  [.08,-.025,.14,-.20,-.05,.12,.01,.18,.08],[-.1,-.015,-.1,.16,.09,-.085,.14,.08,.15],[.03,-.015,.06,.17,.06,.08,-.1,.12,.14],
  [.10,-.045,.075,-.06,.09,-.11,.13,.15,.11],
  [.085,-.07,.19,-.15,.05,-.095,-.24,.04,.15],[-.09,.04,-.15,.08,-.085,.13,.19,.15,.04],
  [-.1,.10,.19,-.08,.10,.19,-.07,.11,.065],[-.02,.055,.10,.04,-.02,.05,-.055,.07,.095]),
 profile('Silver Ninja · crosscut',
  [-.035,.065,.04,.21,-.07,-.055,.14,.12,.18],[.01,.045,.12,-.075,.08,.09,.02,.14,.07],[-.045,.07,-.065,-.14,-.055,.035,.125,.1,.06],
  [.06,.09,.085,-.025,.03,-.13,.05,.045,.095],
  [-.14,.12,.19,-.07,.035,.125,-.20,.16,.13],[.07,.04,-.2,.10,-.065,-.15,.10,.16,.22],
  [.08,-.005,.08,-.12,.04,.10,.19,.06,.20],[.035,.04,.09,.08,.07,.075,.055,.04,.12]),
 profile('Guardian · shield shoulder',
  [.1,.06,-.12,.13,-.06,-.125,.02,.18,.07],[.06,.13,-.055,-.07,.05,.04,.055,.08,.14],[-.07,.05,.09,.15,.08,.025,-.08,.11,.13],
  [.1,.14,.035,.04,-.04,-.02,.10,.17,.09],
  [.16,.11,-.055,.03,.08,-.18,.17,.24,.17],[-.08,.02,.14,-.045,-.05,.16,-.11,.08,.18],
  [-.115,.18,-.135,.08,.045,.15,.08,.16,.11],[-.025,.09,-.04,.08,.05,-.025,.085,.07,.095]),
 profile('Kitsune · feint and counter',
  [-.115,.035,.15,-.16,.12,.12,-.095,.125,.25],[.08,-.02,-.06,.2,-.04,.07,.1,.14,.095],[-.03,.035,.12,.08,.09,-.14,.085,.09,.14],
  [.095,.035,.145,-.05,-.055,-.115,.07,.16,.085],
  [-.17,-.11,-.18,.13,.07,-.10,.22,.23,.08],[.075,.05,.15,.08,-.04,.18,-.15,.03,.29],
  [.075,.14,-.11,.14,.12,-.075,-.11,.15,.25],[.07,-.075,.055,.055,-.01,.065,.145,.06,.14]),
 profile('Lava Golem · damper recoil',
  [.06,.07,-.06,.14,.07,.12,-.075,.16,.12],[-.065,.05,.1,-.19,-.05,-.08,.03,.12,.18],[.07,.1,.02,.08,.12,.08,.03,.08,.09],
  [.115,.095,.08,.045,.08,-.05,.09,.09,.16],
  [.055,.15,-.16,.06,-.055,.09,-.235,.08,.18],[-.12,-.1,.13,-.08,.055,-.135,.1,.145,.14],
  [-.07,-.12,.075,-.04,-.03,.07,.16,.14,.17],[.05,.07,.08,.05,.04,-.07,.085,.055,.13]),
 profile('Energy Golem · surge and release',
  [.03,-.10,.19,-.14,.05,-.09,-.075,.23,.18],[.04,-.025,-.08,.19,.03,.09,-.05,.125,.1],[-.105,.07,.1,-.045,-.075,.07,.095,.14,.095],
  [.085,.07,.10,-.05,-.02,-.15,.10,.075,.145],
  [.055,-.17,-.13,.08,.05,-.175,-.21,.155,.205],[-.075,-.06,.155,-.08,-.04,.10,.08,.215,.205],
  [.10,.19,.07,.095,-.03,.195,.18,.09,.06],[.06,.12,-.06,-.06,.03,.07,.085,.11,.07])
]);
// Distinct swing lift and opposite-foot timing. Ground contact and travel speed
// remain solved by the existing IK; this changes silhouettes, not collision.
export const soleStyle=Object.freeze([
 [1.11,.012],[.79,-.019],[.68,.031],[.95,-.009],[1.24,.038],
 [1.02,-.036],[.76,.023],[1.32,-.045],[.85,.004],[1.17,.026]
].map(Object.freeze));
function curve(frames,axis,t,out,gain){
 t=Math.max(0,Math.min(1,t));
 let i=1;while(i<axis.length-1&&t>axis[i])i++;
 let u=(t-axis[i-1])/(axis[i]-axis[i-1]);u=u*u*(3-2*u);
 const a=frames[i-1],b=frames[i];
 for(let j=0;j<out.length;j++)out[j]=(a[j]+(b[j]-a[j])*u)*gain;
 return out;
}
// A short deliberate signature, not constant random fidgeting. Each sequence
// returns to its authored idle and is only permitted during an uneventful pause.
const habitKeys=[0,.24,.52,.79,1];
const habits=Object.freeze([
 {name:'petal-observer',duration:2.8,a:[-.04,.11,.02,.12,.13,-.06,.02,.1,.06],b:[-.05,.19,.03,.09,.17,-.08,.02,.13,.09],c:[.02,.06,-.02,-.09,-.03,-.02,.05,.04,.04]},
 {name:'scarf-check',duration:2.0,a:[.035,.05,.18,-.24,.09,-.12,.06,.14,.04],b:[-.035,.085,-.08,.26,-.09,.06,-.11,.10,.14],c:[0,.025,.045,.08,.03,-.04,.05,.07,.04]},
 {name:'gentle-giant',duration:2.7,a:[.055,.18,.09,.10,.19,-.09,.04,.11,.08],b:[-.055,.25,-.05,-.15,.19,-.12,-.03,.14,.09],c:[.035,.13,.04,.04,.05,-.03,.03,.05,.07]},
 {name:'watchful-sentry',duration:2.1,a:[0,.025,.13,-.28,-.03,.03,-.05,.04,.04],b:[0,.035,-.18,.30,.035,-.04,.05,.06,.03],c:[0,.01,.025,.04,-.025,.02,0,.03,.03]},
 {name:'tanuki-curiosity',duration:2.35,a:[.08,.085,-.1,.17,-.23,-.08,.10,.13,.12],b:[-.12,.15,.13,-.12,.24,.10,-.12,.12,.13],c:[.04,.025,-.05,.09,-.06,-.02,.03,.07,.03]},
 {name:'swordsman-salute',duration:1.9,a:[-.02,.08,-.06,.04,.02,-.08,.06,.10,.08],b:[0,.24,.025,0,-.02,-.12,.06,.18,.10],c:[.02,.08,.02,0,.02,-.03,.02,.07,.03]},
 {name:'guardian-listens',duration:2.45,a:[.035,.03,.14,-.18,.08,.07,-.10,.07,.13],b:[-.02,.07,-.15,.22,-.09,-.09,.10,.12,.08],c:[0,.06,0,.03,.02,0,-.02,.03,.03]},
 {name:'kitsune-playful',duration:2.15,a:[-.095,.05,.09,-.16,.26,-.06,.10,.09,.15],b:[.13,.12,-.14,.22,-.21,.13,-.12,.14,.16],c:[-.025,.045,.04,-.08,.055,-.03,.035,.05,.05]},
 {name:'lava-shoulder-release',duration:2.55,a:[.075,.03,.12,.08,-.08,.16,-.05,.18,.08],b:[-.075,-.085,-.13,-.09,.12,-.04,.19,.09,.20],c:[.02,.085,.01,.04,.025,.08,.04,.07,.09]},
 {name:'energy-focus',duration:2.6,a:[-.035,.11,-.09,-.15,.13,-.11,-.10,.12,.18],b:[.045,.17,.08,.14,-.05,-.17,-.12,.20,.22],c:[0,.025,.025,-.04,.05,-.02,-.04,.07,.08]}
]);
export function heroHabit(id,context){
 const p=habits[id],rest=context?.rest,threat=context?.threat;
 if(!p||!Number.isFinite(rest)||rest<4.5||!['idle','pet'].includes(context?.intent)||!(threat>=210))return null;
 const first=4.5+id*.36,period=16+id*.73,clock=(rest-first)%period;
 if(clock<0||clock>=p.duration)return null;
 return {name:p.name,phase:clock/p.duration,clip:p.clip||null};
}
export function samplePersonality(id,state,out=new Float32Array(9)){
 const p=castPersonality[id];
 if(!p||!state||state.mode==='off'){out.fill(0);return out}
 const gain=state.weight??1,phase=state.phase||0;
 if(state.mode==='idle'){
  // Eight-to-eleven-second patrol checks keep the idle beat infrequent.
  const period=8+id*.31,elapsed=Math.max(0,phase),clock=(elapsed+id*.29)%period;
  curve(p.idle,IDLE,Math.max(0,clock-1.2)/2.7,out,gain);
  const breath=Math.sin(elapsed*(1.8+id*.067));
  if(state.intent==='guard'||state.intent==='alert'){
   out[1]+=.04+id*.002;out[3]+=Math.sin(elapsed*(1.2+id*.1))*.035;
   out[7]+=.055;out[8]+=.042;
  }else if(state.intent==='recover'){
   out[1]+=.06+breath*.016;out[4]+=breath*.028;out[5]-=.04;
  }else if(state.intent==='pet'){
   out[1]+=.035;out[3]+=Math.sin(elapsed*1.6)*.05;out[4]+=.028;
  }
  return out;
 }
 if(state.mode==='habit'){const h=habits[id];return curve([neutral(),h.a,h.b,h.c,neutral()],habitKeys,phase,out,gain)}
 if(state.mode==='walk')return curve(p.walk,WALK,phase-Math.floor(phase),out,gain);
 const variant=((Math.floor(state.variant||0)%5)+5)%5;
 curve(p.attack,COMBAT,phase,out,gain);
 if(variant===1){
  for(const j of [0,2,3,4])out[j]*=-.8;
  const l=out[5],e=out[7];out[5]=.82*out[6];out[6]=.82*l;out[7]=.82*out[8];out[8]=.82*e;
 }else if(variant===2){
  out[1]*=1.22;out[2]*=.55;out[5]*=1.18;out[6]*=1.18;
 }else if(variant===3){
  const sweep=Math.sin(Math.PI*phase)*gain;
  out[0]+=.07*sweep;out[1]-=.08*sweep;out[2]+=.17*sweep;out[5]-=.09*sweep;out[8]+=.17*sweep;
 }else if(variant===4){
  const thrust=Math.sin(Math.PI*phase)*gain;
  out[0]-=.08*thrust;out[1]+=.13*thrust;out[2]-=.11*thrust;out[6]+=.11*thrust;out[7]+=.13*thrust;
 }
 return out;
}
// Evaluate the additive pose after the authored clips but before contact and sockets.
// The caller restores the base pose after drawing, so additive layers cannot accumulate.
export function bindPersonality(B,bones){
 const ids=[0,2,4,5,6,11,12],delta=new B.Quaternion(),out=new Float32Array(9);
 const original=ids.map(()=>new B.Quaternion()),combined=ids.map(()=>new B.Quaternion());
 let active=false;
 return {
  apply(id,state){
   if(active||!state||state.mode==='off')return;
   samplePersonality(id,state,out);
   if(out.every(x=>Math.abs(x)<1e-5))return;
   const [pelvis,pitch,yaw,look,tilt,L,R,l,r]=out;
   const pose=[[0,0,pelvis],[pitch,yaw,-pelvis*.45],[0,look,tilt],
    [L,.3*L,-.3*L],[l,0,.12*l],[R,.3*R,.3*R],[r,0,-.12*r]];
   for(let i=0;i<ids.length;i++){
    const b=bones[ids[i]],base=b.rotationQuaternion;
    original[i].copyFrom(base);
    B.Quaternion.RotationYawPitchRollToRef(pose[i][1],pose[i][0],pose[i][2],delta);
    base.multiplyToRef(delta,combined[i]);b.rotationQuaternion=combined[i];
   }
   active=true;
  },
  restore(){
   if(!active)return;
   for(let i=0;i<ids.length;i++)bones[ids[i]].rotationQuaternion=original[i];
   active=false;
  }
 };
}
