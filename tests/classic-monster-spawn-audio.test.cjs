require('../arena/classic-monster-spawn-audio.js');
const assert=require('node:assert/strict');
let pitches=[];
class Param {value=0;setValueAtTime(v){pitches.push(v);} linearRampToValueAtTime(){} exponentialRampToValueAtTime(){}}
const n=()=>({gain:new Param(),frequency:new Param(),pan:new Param(),start(){},stop(){},connect(){},disconnect(){}});
const ctx={state:'running',destination:{},currentTime:0,createGain:n,createStereoPanner:n,createOscillator:n};
let volume=1;
const from={x:8,y:10}, at={x:0,y:0};
const ids=['cyberwolf','scarab','plasmabeast','Энергоголем','Дрон-охотник','Рудный жук','lord','Хранитель'];
const signatures=new Set();
for(const kind of ['warning','respawn']){
 for(const id of ids){
   const audio=createClassicMonsterSpawnAudio({context:()=>ctx,volume:()=>volume});
   pitches=[];assert(audio.play({name:id},kind,from,at),id+': '+kind);
   signatures.add(pitches.join(','));
   assert.equal(audio.play(id,kind,from,at),false,'simultaneous cues are capped');
   audio.dispose();
 }
}
assert.equal(signatures.size,16);
const audio=createClassicMonsterSpawnAudio({context:()=>ctx,volume:()=>volume});
assert(!audio.play('lord','warning',{x:2000,y:0},at));
volume=0;assert(!audio.play('lord','respawn',from,at));volume=1;
ctx.state='suspended';assert(!audio.play('lord','respawn',from,at));
ctx.state='running';
for(let i=0;i<3;i++){ctx.currentTime+=1;assert(audio.play(ids[i],'respawn',from,at))}
ctx.currentTime+=1;assert(!audio.play('lord','respawn',from,at),'global fight voice budget');
audio.dispose();assert(!audio.play('lord','respawn',from,at));
console.log('PASS: eight roster entries, sixteen signatures, spatial range, mute and budget.');
