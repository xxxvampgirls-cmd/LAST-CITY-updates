const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),lib=require('./animation-library.js');
const p=process.env.LC_TEST_GLB||'../volchok-fix/Volchok-Anatomy-v4-Review.glb';
const bytes=fs.readFileSync(p),info=lib.list(bytes);
test('actual 35 clip and 38 joint inventory',()=>{assert.equal(info.clips.length,35);assert.equal(info.joints.length,38);const one=lib.exportClip(bytes,2);assert.equal(lib.list(one).clips.length,1);assert.ok(one.length<bytes.length);assert.equal(lib.read(one).j.meshes.length,lib.read(bytes).j.meshes.length)});
test('local rotation correction keeps mesh and all other channels',()=>{const model=lib.read(bytes),clip=info.clips.find(x=>x.name==='walk'),bone=info.joints.find(x=>x.name==='Forearm.L');const q=lib.read(lib.editRotation(bytes,clip.i,bone.i,.3,[4,0,0]));assert.deepEqual(q.j.meshes,model.j.meshes);assert.deepEqual(q.j.nodes,model.j.nodes);assert.deepEqual(q.j.animations.filter((_,i)=>i!==clip.i),model.j.animations.filter((_,i)=>i!==clip.i));assert.equal(q.j.animations[clip.i].samplers.length,model.j.animations[clip.i].samplers.length+1);assert.equal(Buffer.compare(Buffer.from(q.b.slice(0,model.b.length)),Buffer.from(model.b)),0);assert.throws(()=>lib.editRotation(bytes,clip.i,bone.i,100,[1,0,0]))});
test('phase chart diagonal trot and independent walk contacts',()=>{const t=lib.phaseGrid('trot');assert.deepEqual(t[0],t[3]);assert.deepEqual(t[1],t[2]);assert.notDeepEqual(lib.phaseGrid('walk')[0],lib.phaseGrid('walk')[2])});
test('retiming creates a new clip without modifying original poses or geometry',()=>{
 const c=info.clips.find(x=>x.name==='walk'),g=lib.read(bytes),o=lib.read(lib.retimeClip(bytes,c.i,.8,'walk_slow_test'));
 assert.equal(o.j.animations.length,36);assert.deepEqual(o.j.animations.slice(0,35),g.j.animations);assert.deepEqual(o.j.meshes,g.j.meshes);
 const a=o.j.animations.at(-1),orig=g.j.animations[c.i];assert.deepEqual(a.channels,orig.channels);
 for(let i=0;i<a.samplers.length;i++){assert.equal(a.samplers[i].output,orig.samplers[i].output);assert.notEqual(a.samplers[i].input,orig.samplers[i].input)}
 const n=lib.list(lib.write(o)).clips.at(-1);assert.ok(Math.abs(n.duration-c.duration/.8)<1e-6);assert.throws(()=>lib.retimeClip(bytes,c.i,0,'bad'));assert.throws(()=>lib.retimeClip(bytes,c.i,1,'walk'));
});
