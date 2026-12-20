const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const api=require('../arena/classic-companion-species.js');
test('Tigritsa equips per hero, uses distinct actions, and obeys immediate gameplay interruption',()=>{
 const pick=api.equip(null,3,'tigritsa');
 a.equal(api.selected(JSON.parse(JSON.stringify(pick)),3).name,'Тигрица');
 a.equal(api.selected(pick,0).id,'fox');
 const clip=p=>api.clip('tigritsa',p);
 a.equal(clip({state:'stretch'}),'stretch');
 a.equal(clip({state:'greet'}),'greet');
 a.equal(clip({state:'curious'}),'sniff');
 a.equal(clip({state:'greet',speed:83}),'run');
 a.equal(clip({state:'greet',speed:83,attack:true}),'attack');
 a.equal(clip({state:'greet',speed:83,summon:true}),'jump');
});
test('original quadruped GLB provides real continuous skin, locomotion, and separate LODs',()=>{
 const b=fs.readFileSync(require.resolve('../arena/classic/companions/tigritsa.glb'));
 a.equal(b.toString('ascii',0,4),'glTF');a.equal(b.readUInt32LE(4),2);
 const m=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 a.equal(m.skins.length,1);a.equal(m.skins[0].joints.length,24);
 const names=new Set(m.skins[0].joints.map(i=>m.nodes[i].name));
 for(const joint of ['FLUpper','FRPaw','HLLower','HRPaw','tailC','jaw','bell'])a.ok(names.has(joint),joint);
 const triangles=m.meshes.map(x=>x.primitives.reduce((v,p)=>v+m.accessors[p.indices].count/3,0));
 a.equal(triangles.length,2);a.ok(triangles[0]<18000&&triangles[1]<7000&&triangles[1]<triangles[0]/2);
 for(const c of ['idle','idle_alt','walk','run','jump','attack','assist','greet','stretch','sit','sleep','sniff'])a.ok(m.animations.some(x=>x.name===c&&x.channels.length>=10),c);
 a.ok(b.length<1500000);
});
