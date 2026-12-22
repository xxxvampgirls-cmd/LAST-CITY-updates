const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const b=fs.readFileSync(path.join(__dirname,'../arena/classic-night-wolf.glb')),d=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
test('the exported skeleton root is an ancestor of every weighted joint, including IK branches',()=>{
 const skin=d.skins[0],seen=new Set(),visit=i=>{seen.add(i);for(const j of d.nodes[i].children||[])visit(j)};visit(skin.skeleton);
 a.ok(skin.joints.every(j=>seen.has(j)),'invalid glTF skin skeleton root: external IK joints cause extreme deformation');
 a.equal(skin.joints.length,51);
});
test('compact actual source retains 12 canonical authored clips and four material groups',()=>{
 a.equal(d.animations.length,12);a.ok(['Walk','Gallop','Gallop_Jump','Attack','Death','Idle','Idle_2_HeadLow'].every(name=>d.animations.some(q=>q.name===name)));
 a.equal(d.materials.length,4);a.ok(d.materials.some(m=>m.name==='Eyes_Black'));a.ok(b.length<700000);
});
