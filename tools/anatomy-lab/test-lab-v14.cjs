const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),lib=require('./animation-library.js');
test('multi-morph hyena clip export preserves target collection and exact clip duration',()=>{
 const bytes=fs.readFileSync(path.join(__dirname,'actual-pet-studies/Hohotala-Reduced-half-Lab.glb')),i=lib.list(bytes),clip=i.clips.find(x=>x.name==='run_lab_volume');
 const a=lib.read(bytes),out=lib.exportClip(bytes,clip.i),b=lib.read(out);
 assert.equal(b.j.animations.length,1);assert.equal(b.j.meshes[0].weights.length,22);assert.deepEqual(b.j.meshes[0].extras.targetNames,a.j.meshes[0].extras.targetNames);
 assert.ok(Math.abs(lib.list(out).clips[0].duration-clip.duration)<1e-6);assert.equal(b.j.animations[0].channels.filter(c=>c.target.path==='weights').length,2);
});
