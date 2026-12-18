const assert=require('node:assert/strict');
class Element {
  constructor(tag){Object.assign(this,{tag,children:[],value:'',dataset:{},events:{}});}
  append(...items){for(const item of items){this.children.push(item);item.parent=this;}}
  setAttribute(){}
  replaceChildren(){this.children=[];this.value='';}
  addEventListener(k,f){this.events[k]=f;}
  remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);}
}
global.window=global;
global.document={createElement:t=>new Element(t),body:new Element('body')};
require('../arena/classic-monster-dev.js');
assert.equal(document.body.children.length,0);
let current='Патруль', calls=[];
const panel=ClassicMonsterDev.mount({
  getCreatures:()=>[{id:1,label:'Они'},{id:2,label:'Черепаха'}],
  inspect:id=>({model:id+'.glb',clip:'idle',clips:['idle',{id:'run',label:'Бег'}],behavior:current,threat:0}),
  onSelect:(...args)=>calls.push(['select',...args]),
  onPose:(...args)=>calls.push(['pose',...args]),
  onCamera:(...args)=>calls.push(['camera',...args]),
  onSpeed:(...args)=>calls.push(['speed',...args]),
  onCollision:(...args)=>calls.push(['collision',...args])
});
const form=document.body.children[0].children[1];
const [creatures,pose,camera,speed,collision]=form.children.map(x=>x.children[0]);
assert.equal(creatures.children.length,3);
assert.equal(pose.disabled,true);
const change=(sel,value)=>{sel.value=value;sel.onchange();};
change(creatures,'1');
change(pose,'run');
change(camera,'side');
change(speed,'0.5');
collision.checked=true; collision.onchange();
current='Преследует';panel.refresh();
assert.equal(form.children[5].children[5].textContent,'Преследует');
assert.equal(form.children[5].children[7].textContent,'0');
assert.equal(pose.value,'run');
change(creatures,'2');
assert.deepEqual(calls,[['select','1'],['pose','run','1'],['camera','side','1'],['speed',.5],['collision',true,'1'],['pose',null,'1'],['collision',false,'1'],['select','2'],['collision',true,'2']]);
panel.destroy();
assert.equal(document.body.children.length,0);
console.log('PASS Classic monster DEV isolated controls and telemetry');
