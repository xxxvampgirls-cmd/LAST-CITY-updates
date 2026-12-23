const {test}=require('node:test'),a=require('node:assert/strict');
const api=require('../arena/classic-bush-life.js');
const owner={id:1,x:100,y:100},pet={id:'fox-1',x:128,y:100,speed:0};
const variants={fox:['idle_alt','sit'],cat:['eat','sit'],panda:['eat','wave'],polar:['sniff','shy'],smile:['blossom','offer'],shustrik:['lookout','greet'],tigritsa:['stretch','greet'],polosatik:['wash','greet']};
const step=(s,time,species,active=true,extra={})=>api.ownerStep(s,{time,active,owner,pet:{...pet,species},...extra});
test('Eight different pet personalities coordinate two actual clip names with a delayed owner reply',()=>{
 for(const [species,clips] of Object.entries(variants)){
  const s=api.createOwnerMoment();a.equal(step(s,0,species),null);
  const first=step(s,9,species);a.equal(first.pet.testClip,clips[0]);a.equal(first.owner,null);
  const reply=step(s,10.5,species);a.equal(reply.pet.testClip,clips[1]);a.ok(reply.owner.phase>0&&reply.owner.phase<1);
  const done=step(s,12.5,species);a.equal(done,null);a.equal(step(s,13,species),null);
  a.deepEqual(owner,{id:1,x:100,y:100});a.deepEqual(pet,{id:'fox-1',x:128,y:100,speed:0});
 }
});
test('No interaction when moving, summoned pet changes, too distant, unsafe or hidden',()=>{
 const s=api.createOwnerMoment();step(s,1,'fox');a.ok(step(s,10,'fox'));a.equal(step(s,10.2,'fox',false),null);
 for(const p of [{...pet,x:170},{...pet,speed:12},{...pet,attack:true},{...pet,social:{partner:2}},{...pet,moving:true}]){
  const t=api.createOwnerMoment();step(t,1,'fox',true,{pet:{...p,species:'fox'}});a.equal(step(t,10,'fox',true,{pet:{...p,species:'fox'}}),null)
 }
 const t=api.createOwnerMoment();step(t,1,'fox');a.ok(step(t,10,'fox'));a.equal(step(t,10.2,'cat'),null);
});
