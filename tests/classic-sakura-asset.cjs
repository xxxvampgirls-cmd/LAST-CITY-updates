const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const file=path.join(__dirname,'../arena/classic-heroes/sakura.glb.gz');
test('Sakura is a compressed native skin with separate polearm and 22 native groups',()=>{
 const raw=zlib.gunzipSync(fs.readFileSync(file));
 assert.equal(raw.toString('ascii',0,4),'glTF');
 const data=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
 assert.equal(data.skins[0].joints.length,32);
 assert.equal(data.animations.length,22);
 assert.equal(new Set(data.animations.map(a=>a.name)).size,22);
 for(const name of ['Idle_Loop','Walk_Fwd_Loop','Jog_Fwd_Loop','Sprint_Loop','Attack01','Attack02','Attack03','PetalSweep','PetalWard','Hit_Chest','Death01','Crouch_Exit','Victory'])
  assert.ok(data.animations.some(a=>a.name===name),name);
 for(const name of ['GlaiveHeel','GlaiveTip','Foot.L','Foot.R'])
  assert.ok(data.nodes.some(a=>a.name===name),name);
 assert.equal(data.meshes.length,2);
 for(const family of ['Silk and skin','Hammered steel','Lacquer and enamel'])
  assert.ok(data.materials.some(m=>m.name.includes(family)),family);
 const tris=data.meshes.flatMap(m=>m.primitives).reduce((t,p)=>t+data.accessors[p.indices].count/3,0);
 assert.ok(tris<=19000,'mobile triangle ceiling');
 assert.equal(data.meshes.flatMap(m=>m.primitives).length,6);
 assert.ok(data.meshes.flatMap(m=>m.primitives).every(p=>p.attributes.JOINTS_0>=0&&p.attributes.WEIGHTS_0>=0));
 assert.ok(fs.statSync(file).size<=595000);
});
