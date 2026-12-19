const {test}=require('node:test'),a=require('node:assert/strict');
const api=require('../arena/classic-companion-species.js');
const {create}=require('../arena/classic-fox-party.js');
test('Улыбашка matches the reference label, keeps separate owner choice and has flower greeting',()=>{
 let p=api.equip(null,0,'panda');p=api.equip(p,1,'polar');p=api.equip(p,2,'smile');
 a.equal(api.selected(p,0).name,'Пончик');a.equal(api.selected(p,1).name,'Умка');a.equal(api.selected(p,2).name,'Улыбашка');
 a.equal(api.clip('smile',{state:'blossom'}),'blossom');
 a.equal(api.clip('smile',{state:'greet'}),'offer');
 a.equal(api.clip('smile',{attack:true,state:'greet'}),'attack');
 a.equal(api.clip('smile',{speed:40,state:'blossom'}),'walk');
 const party=create(),h={id:2,x:400,y:400,angle:0,team:0,role:'Боец',species:'smile'},poses=new Set();
 for(let i=0;i<2400;i++)poses.add(party.update(1/30,[h])[0].pose);
 a.ok(poses.has('groom')&&poses.has('play-bow'),[...poses].join(','));
});
test('sakura greeting foley is quiet, distinct and local-only',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../arena/classic-fox-audio.js'),'utf8'),ctx);
 const voice=ctx.window.ClassicFoxAudio,audio=voice.render('greet',0,'smile');
 a.ok(audio.length>0&&audio.every(x=>Number.isFinite(x)&&Math.abs(x)<.60));
 a.notDeepEqual(Array.from(audio),Array.from(voice.render('greet',0,'panda')));
 const watch=voice.watch(),pet={visible:true,species:'smile',state:'follow',pose:'idle'};
 a.equal(watch(pet,{local:true}),null);
 pet.social={pose:'greet'};a.equal(watch(pet,{local:true}),'greet');
 a.equal(watch(pet,{local:true}),null);
});
