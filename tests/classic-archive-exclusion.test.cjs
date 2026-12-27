const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const arena=process.env.ARCHIVE_TEST_ARENA||path.join(__dirname,'../arena');
const names=['LowPolySamuraiTrialPack_v1.1.1.zip','LowPoly_Tower_Defense_Pack_v1.1.zip'];
test('restricted standalone source archives are absent from the public asset root',()=>{
 for(const name of names)assert.equal(fs.existsSync(path.join(arena,name)),false,name);
});
test('legacy Ronin fallback uses the existing in-game GLB instead of the source archive',()=>{
 const engine=fs.readFileSync(path.join(arena,'babylon-engine.mjs'),'utf8'),compat=fs.readFileSync(path.join(arena,'samurai-pack.mjs'),'utf8');
 for(const name of names){assert.ok(!engine.includes(name));assert.ok(!compat.includes(name));}
 assert.ok(!engine.includes("from './samurai-pack.mjs"));
 assert.match(engine,/async function loadRoninGLB[\s\S]{0,400}LoadAssetContainerAsync\('\.\/','Ronin_v105_Game\.glb',scene\)/);
 assert.match(compat,/LoadAssetContainerAsync\('\.\/','Ronin_v105_Game\.glb',scene\)/);
 const f=fs.openSync(path.join(arena,'Ronin_v105_Game.glb'),'r');try{const h=Buffer.alloc(12);assert.equal(fs.readSync(f,h,0,12,0),12);assert.equal(h.subarray(0,4).toString(),'glTF');assert.equal(h.readUInt32LE(4),2);assert.equal(h.readUInt32LE(8),fs.fstatSync(f).size)}finally{fs.closeSync(f);}
});
