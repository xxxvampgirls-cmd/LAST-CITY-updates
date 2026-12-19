const {test}=require('node:test'),a=require('node:assert/strict');
const api=require('../arena/classic-companion-species.js');
const {create}=require('../arena/classic-fox-party.js');
test('Umka uses a separate saved hero slot and own actions',()=>{
 let p=api.equip(null,1,'panda');p=api.equip(p,3,'polar');
 a.equal(api.selected(p,1).name,'Пончик');a.equal(api.selected(p,3).name,'Умка');
 a.equal(api.clip('polar',{state:'greet'}),'shy');
 a.equal(api.clip('polar',{state:'curious'}),'sniff');
 a.equal(api.clip('polar',{state:'curious',speed:60}),'walk');
 a.equal(api.clip('polar',{state:'curious',attack:true}),'attack');
 let party=create(),h={id:3,x:400,y:400,angle:0,team:0,role:'Боец',species:'polar'},poses=new Set();
 for(let i=0;i<2400;i++)poses.add(party.update(1/30,[h])[0].pose);
 a.ok(poses.has('sniff')&&poses.has('crouch'),[...poses].join(','));
});
