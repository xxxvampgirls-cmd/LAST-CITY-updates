import assert from 'node:assert/strict';
import fs from 'node:fs';
import {playCast,impactDelay,motionProfile,presentationClip} from '../arena/classic-motion.mjs';
import {strideMotion} from '../arena/classic-feet.mjs';
const raw=fs.readFileSync(new URL('../arena/classic-ual.bin',import.meta.url));
const clips=JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)));
clips.Oni_Resonator_Shot=clips.Spell_Simple_Shoot;
clips.Oni_Resonator_Burst=clips.Spell_Double_Shoot_Loop;
const state=()=>({root:{rotation:{y:Math.PI/2}},rigs:[{unit:1,bones:Array.from({length:17},()=>({position:{length:()=>12}}))}],a:{animationGroups:Object.keys(clips).map(name=>({
 name,from:0,to:clips[name][2],started:0,stopped:0,weight:0,start(){this.started++},stop(){this.stopped++},pause(){},goToFrame(frame){this.frame=frame},setWeightForAllAnimatables(w){this.weight=w}
}))}});
const heights=()=>0, base=id=>({id,x:0,y:0,angle:0,sequence:1,period:.4});
let strands=new Set();
for(let id=1;id<10;id++){
 const p=motionProfile(id);strands.add(p.strideWalk);
 for(const name of [...p.strikes,p.cast,p.idle,p.hit,p.death,p.dash])assert(name in clips,`${id} ${name}`);
 const u=state(),h=base(id);
 playCast(u,h,0,heights);assert.equal(u.active.name,p.idle);
 playCast(u,{...h,x:1.6,walk:true,speed:96,speedX:96,speedY:0},1/60,heights);
 assert.equal(u.active.name,'Jog_Fwd_Loop');const gait=u.rigs[0].gait;
 assert(gait.phase>0&&gait.travel&&gait.run>0);
 playCast(u,{...h,x:2,strike:.3},2/60,heights);
 assert.equal(u.active.name,presentationClip(id,p.strikes[0]));assert(Math.abs(u.active.frame-u.active.to*.25)<1e-7);
 for(let j=0;j<12;j++)playCast(u,{...h,dead:true,deathAge:.8+j/60},(3+j)/60,heights);
 assert.equal(u.active.name,p.death);assert(u.active.frame>u.active.to*.5&&u.active.frame<=u.active.to);
 playCast(u,{...h,spawn:true,spawnAge:.4},.3,heights);
 assert.equal(u.active.name,'Crouch_Exit');assert(Math.abs(u.active.frame-u.active.to*.4)<1e-7);
 playCast(u,{...h,devClip:'turnLeft',devClipSerial:7,devClipPhase:.55},.4,heights);
 assert.equal(u.active.name,'Turn90_L');assert(Math.abs(u.active.frame-u.active.to*.55)<1e-7);
 const starts=u.active.started;
 playCast(u,{...h,devClip:'turnLeft',devClipSerial:8,devClipPhase:.15},.5,heights);
 assert.equal(u.active.started,starts+1);assert(Math.abs(u.active.frame-u.active.to*.15)<1e-7);
}
const air=state(),silver=base(5);
playCast(air,silver,0,heights);
playCast(air,{...silver,attack:.6},.1,heights);
assert.equal(air.active.name,'Sword_Regular_A','empty-space tap still moves Silver Ninja’s arm');
assert.equal(air.loop,false);
playCast(air,silver,.5,heights);
assert.equal(air.active.name,motionProfile(5).idle);
assert.equal(strands.size,9);
const forward=strideMotion({dx:1,dz:0,angle:0});
assert.equal(forward.fore,1);assert.equal(forward.side,0);
const back=strideMotion({dx:-1,dz:0,angle:0});assert.equal(back.fore,-1);
const lateral=strideMotion({dx:0,dz:1,angle:0});
assert.equal(lateral.fore,0);assert.equal(lateral.side,-1);
assert.equal(impactDelay({team:0,i:3,sequence:1,period:.4}),null);
console.log('Passed cast profiles, selected clips, source timing, seek/restart, death/respawn and directional stride');
