const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const api=require('../arena/classic-companion-species.js');
test('Polosatik equips per hero and washes paws or bows only when free',()=>{
 const v=api.equip(null,3,'polosatik');
 a.equal(api.selected(JSON.parse(JSON.stringify(v)),3).name,'Полосатик');
 a.equal(api.selected(v,5).id,'fox');
 const clip=p=>api.clip('polosatik',p);
 a.equal(clip({state:'wash'}),'wash');
 a.equal(clip({state:'greet'}),'greet');
 a.equal(clip({state:'nosy'}),'sniff');
 a.equal(clip({state:'greet',speed:85}),'run');
 a.equal(clip({state:'wash',attack:true}),'attack');
 a.equal(clip({state:'greet',summon:true}),'jump');
});
test('Polosatik has a native 24-bone quadruped skin, tail and both independent LODs',()=>{
 const b=fs.readFileSync(require.resolve('../arena/classic/companions/polosatik.glb'));
 a.equal(b.toString('ascii',0,4),'glTF');a.equal(b.readUInt32LE(4),2);
 const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 a.equal(j.skins.length,1);a.equal(j.skins[0].joints.length,24);
 const joints=new Set(j.skins[0].joints.map(i=>j.nodes[i].name));
 for(const k of ['FLPaw','FRPaw','HLLower','HRPaw','tailA','tailB','tailC','collar'])a.ok(joints.has(k));
 const sizes=j.meshes.map(x=>x.primitives.reduce((v,p)=>v+j.accessors[p.indices].count/3,0));
 a.ok(sizes[0]<18000&&sizes[1]<6500&&sizes[1]<sizes[0]/2);
 for(const c of ['idle','idle_alt','walk','run','jump','attack','assist','greet','wash','sit','sleep','sniff'])a.ok(j.animations.some(x=>x.name===c&&x.channels.length>=20),c);
 a.ok(b.length<1600000);
});
