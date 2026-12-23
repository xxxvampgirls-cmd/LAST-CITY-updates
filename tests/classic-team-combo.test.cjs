const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../arena/classic-team-combo.js');
const h=(team,id,kind='hero')=>({team,id,kind,hp:400});
const hero=(team,id)=>C.heroSource(h(team,id)),pet=(team,id)=>C.petSource(h(team,id),7);
const ready=()=>h(1,5);
function hit(t,s,time,raw=100,applied=raw){const p=C.plan(t,s,time,raw);C.commit(t,p,time,applied);return p;}
test('different allied ultimate schools trigger exactly one bounded bonus',()=>{
 const t=ready(),a=hero(0,0),b=hero(0,1);
 const first=hit(t,a,10);assert.equal(first.trigger,false);assert.equal(first.bonus,0);assert.equal(t.comboMark.source,a);
 assert.equal(hit(t,b,12,150).bonus,10);assert.equal(t.comboReadyAt,20);
 assert.equal(hit(t,a,12.1).bonus,0);assert.equal(hit(t,b,13).bonus,0);
 assert.equal(hit(t,a,20).trigger,false);assert.equal(hit(t,b,21).bonus,8);
});
test('same attacker or expired mark cannot trigger; exact window boundary expires',()=>{
 const t=ready(),a=hero(0,0),b=hero(0,1);hit(t,a,1);assert.equal(hit(t,a,2).bonus,0);
 assert.equal(hit(t,b,4).bonus,0);assert.equal(hit(t,a,5).bonus,8);
});
test('level-seven pet and hero can combine in either order; lower tiers and two pets cannot',()=>{
 for(const pair of [[hero(0,1),pet(0,1)],[pet(0,1),hero(0,1)]]){
  const t=ready();assert.equal(hit(t,pair[0],1).bonus,0);assert.equal(hit(t,pair[1],2,50).bonus,4)
 }
 const t=ready();assert.equal(C.petSource(h(0,1),6),null);
 hit(t,pet(0,1),1);assert.equal(hit(t,pet(0,2),2).bonus,0);assert.equal(hit(t,hero(0,1),2.5).bonus,8)
});
test('side symmetry and neutral, friendly, invalid or blocked contacts are excluded',()=>{
 for(const team of [0,1]){const t=h(1-team,(1-team)*5);const a=hero(team,team*5),b=hero(team,team*5+2);hit(t,a,1,100,0);assert.equal(t.comboMark,undefined);assert.equal(hit(t,b,2).bonus,0);assert.equal(hit(t,a,3).bonus,8)}
 const t=ready();for(const kind of ['minion','camp','tower','base'])assert.equal(C.plan({...t,kind},hero(0,0),1,100).bonus,0);
 assert.equal(C.plan(t,hero(1,5),1,100).source,null);assert.equal(C.plan(t,null,1,100).source,null);assert.equal(C.plan({...t,hp:0},hero(0,0),1,100).source,null)
});
test('blocked finishing blow does not consume mark, death/arena transition clears and duplicate commit is inert',()=>{
 const t=ready(),a=hero(0,0),b=hero(0,2);hit(t,a,1);const p=C.plan(t,b,2,100);assert.equal(p.bonus,8);
 assert.equal(C.commit(t,p,2,0),false);assert.equal(C.plan(t,b,2.1,100).trigger,true);
 assert.equal(C.commit(t,p,2,50),true);assert.equal(C.commit(t,p,2,50),false);assert.equal(t.comboReadyAt,10);
 C.clear(t);assert.equal(t.comboReadyAt,undefined);assert.equal(t.comboMark,undefined)
});
test('earth + storm trades half bonus for a brief slow on a real living contact, both sides/order',()=>{
 for(const team of [0,1]) for(const rev of [false,true]){
  const t=h(1-team,(1-team)*5),pair=[hero(team,team*5+2),hero(team,team*5+3)];if(rev)pair.reverse();
  hit(t,pair[0],1);const p=C.plan(t,pair[1],2,150);
  assert.equal(p.reaction,'storm-seal');assert.equal(p.bonus,5);assert.equal(p.slow,.45);
  assert.equal(C.commit(t,p,2,0),false);assert.equal(t.petSlowUntil,undefined);
  assert.equal(C.commit(t,p,2,50),true);assert.equal(t.petSlowUntil,2.45);assert.equal(t.comboReadyAt,10);
  assert.equal(C.commit(t,p,2,50),false);
 }
});
test('reaction identities deterministic and bounded, no control on dead targets or stronger existing slow',()=>{
 for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
  const a=hero(0,i),b=hero(0,j),x=ready(),y=ready();hit(x,a,1);hit(y,b,1);
  const px=C.plan(x,b,2,100),py=C.plan(y,a,2,100);assert.equal(px.reaction,py.reaction);assert.ok(typeof px.reaction==='string'&&px.reaction.length>0);assert.ok(px.bonus<=8);assert.ok(px.slow<=.45);
 }
 const t=ready();hit(t,hero(0,2),1);const q=C.plan(t,hero(0,3),2,100);t.hp=0;assert.equal(C.commit(t,q,2,50),true);assert.equal(t.petSlowUntil,undefined);
 const s=ready();s.petSlowUntil=8;hit(s,hero(0,2),1);hit(s,hero(0,3),2);assert.equal(s.petSlowUntil,8);
 const z=ready();hit(z,pet(0,1),1);const p=C.plan(z,hero(0,1),2,100);assert.equal(p.reaction,'companion-link');assert.equal(p.bonus,8);assert.equal(p.slow,0);
});
