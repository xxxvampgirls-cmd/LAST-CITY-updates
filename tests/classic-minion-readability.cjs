const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const src=name=>fs.readFileSync(path.join(__dirname,'../arena',name),'utf8');
const { appendPose, mark, paint }=require('../arena/classic-minion-readability.js');

test('moves no artwork or animation vertices and consumes no new batch',()=>{
 const d=new Float32Array([.34,.11,.14,1,1,.9,-.30,.11,-.03,.33,.39,.41,.12,-.19,.40,.6,.6,.55]);
 for(const team of [0,1]){
  const out=[];appendPose(out,d,team,true);
  assert.equal(out.length,d.length+mark(team).length);
  for(let n=0;n<d.length;n+=6){
   assert.deepEqual(out.slice(n,n+3),[d[n]*27,d[n+1]*27,(d[n+2]+d[8] * -1)*27]);
  }
 }
 assert.doesNotMatch(src('babylon-engine.mjs'),/new B\.(Mesh|StandardMaterial)\([^\n]{0,40}minion.*(?:mark|badge)/i);
 for(const action of ['idle','walk','run','attack'])assert(src('index.html').includes(action));
});
test('single-diamond and twin-bars are distinct even without color; compact bounded underfoot geometry',()=>{
 const marks=[mark(0),mark(1)];
 assert.notDeepEqual(marks[0].filter((_,i)=>i%6<3),marks[1].filter((_,i)=>i%6<3));
 for(const data of marks){
   assert(Object.isFrozen(data));
   assert(data.length%18===0&&data.length/18<=10);
   for(let n=0;n<data.length;n+=6){
    assert(Math.hypot(data[n],data[n+1])<=29);
    assert(data[n+2]>=.5&&data[n+2]<5);
   }
 }
});
test('neutral armor becomes darker, team-distinct, and retains bright accent variation',()=>{
 const a=paint(1,.96,.93,0),b=paint(1,.96,.93,1);
 const light=([r,g,b])=>.2126*r+.7152*g+.0722*b;
 assert(a[2]-a[0]>.23&&b[0]-b[2]>.23);
 assert(light(a)<.7&&light(b)<.7);
 assert(light(paint(.25,.3,.32,0))<light(a));
 assert(light(paint(.25,.3,.32,1))<light(b));
 const muted=paint(.2,.2,.2,0);
 assert(muted.every(v=>v>=0&&v<=1));
});
