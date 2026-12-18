import assert from 'node:assert/strict';
import {createCyberwolfAudio} from '../arena/classic-cyberwolf-audio.mjs';
let nodes=0,stopped=0,closed=0;
class Param { value=0; setValueAtTime(){} linearRampToValueAtTime(){} exponentialRampToValueAtTime(){} }
class Node {gain=new Param(); frequency=new Param(); Q=new Param();pan=new Param();connect(){}disconnect(){}start(){nodes++;}stop(){stopped++;}}
const ctx={state:'suspended',currentTime:0,sampleRate:1000,destination:{},
 async resume(){this.state='running';},async close(){closed++;},
 createBuffer(){return {getChannelData:()=>new Float32Array(480)};},
 createGain:()=>new Node(),createStereoPanner:()=>new Node(),createOscillator:()=>new Node(),
 createBufferSource:()=>new Node(),createBiquadFilter:()=>new Node(),
};
let volume=1;
const sound=createCyberwolfAudio({context:()=>ctx,volume:()=>volume});
assert.equal(sound.play('step'),false);
assert.equal(await sound.unlock(),true);
assert.equal(sound.play('step',{x:500,y:1},{x:0,y:0}),false);
assert.equal(sound.play('step',{x:12,y:1},{x:0,y:0}),true);
assert.equal(sound.play('step'),false);
assert.equal(sound.play('warning'),true);
assert.equal(sound.play('respawn'),true);
assert.equal(sound.play('attack'),true);
ctx.currentTime=.3;
assert.equal(sound.play('step'),true);
assert.equal(sound.play('death'),true);
assert.equal(nodes,16);
assert(stopped>nodes);
volume=0;ctx.currentTime=9;
assert.equal(sound.play('attack'),false);
sound.dispose();
assert.equal(closed,0);
assert.equal(sound.play('warning'),false);
console.log('PASS: gesture, Classic coordinates, distance, cooldown, eviction, mute, shared context');
