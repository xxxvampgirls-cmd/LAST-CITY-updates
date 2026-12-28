const assert=require('node:assert/strict'),fs=require('node:fs');
const j=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),p=j.trace.programs.map(e=>({phase:e.phase,hashes:e.src?.map(s=>s?.hash)}));
const a=p.filter(e=>JSON.stringify(e.hashes)===JSON.stringify(['5fc3f811','8c5ed2b3']));
assert.ok(a.some(e=>e.phase==='loading'),'vertex color alpha variant missing at startup');assert.ok(a.every(e=>e.phase!=='match'),'vertex color alpha linked during match');console.log('PASS exact fourth generic PBR variant precompiled');
