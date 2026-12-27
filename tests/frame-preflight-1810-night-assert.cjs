const assert=require('node:assert/strict'),fs=require('node:fs');
const j=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const programs=j.programs||j.trace.programs.map(e=>({phase:e.phase,t:e.t,hashes:e.src?.map(s=>s?.hash)}));
const expected=[['46b7ee11','3daef462'],['2fbee0f8','bb62177c']];
for(const pair of expected){const hits=programs.filter(e=>JSON.stringify(e.hashes)===JSON.stringify(pair));assert.ok(hits.some(e=>e.phase==='loading'),'Night shader not precompiled: '+pair.join('/'));assert.ok(!hits.some(e=>e.phase==='match'),'Night shader compiled during match: '+pair.join('/'))}
assert.equal(j.stats.nightHunt.loaded,true);assert.equal(j.stats.nightHunt.fallback,false);assert.ok(j.stats.nightHunt.pool>0);assert.ok(j.stats.nightHunt.sourceBones>0);console.log('PASS exact night shader variants linked before match; real wolves loaded');
