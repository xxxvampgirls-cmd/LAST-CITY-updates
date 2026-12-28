const assert=require('node:assert/strict'),fs=require('node:fs');
const j=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const programs=j.programs||j.trace.programs.map(e=>({phase:e.phase,t:e.t,hashes:e.src?.map(s=>s?.hash)}));
for(const pair of [['5a7af730','60824f57'],['7afe290b','21c65fbb'],['cc6b186e','5c9e5100']]){
 const hits=programs.filter(e=>JSON.stringify(e.hashes)===JSON.stringify(pair));
 assert.ok(hits.some(e=>e.phase==='loading'),'Debris shader not precompiled: '+pair.join('/'));
 assert.ok(!hits.some(e=>e.phase==='match'),'Debris shader compiled during match: '+pair.join('/'));
}
console.log('PASS exact destruction shaders linked before match');
