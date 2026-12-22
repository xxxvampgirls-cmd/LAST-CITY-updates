const test=require('node:test'),assert=require('node:assert/strict'),M=require('../arena/classic-mastery.js');
const day='2026-12-22',nxt='2026-12-23';const finish=(id,hero,win,more={})=>({id,hero,win,mode:'classic',map:0,seconds:540,baseDestroyed:true,contributed:true,eligible:true,day,...more});
test('old profile, safe normalization, ten ranks and independent heroes',()=>{
 const s=M.normalize(undefined,day);assert.equal(M.hero(s,1).level,1);assert.equal(s.matches,0);assert.equal(M.hero(s,1).next,100);
 let q=M.award(s,finish('first',1,true));assert.equal(q.gain,100);assert.equal(M.hero(q.state,1).level,2);assert.equal(M.hero(q.state,0).xp,0);assert.equal(q.state.medals,2);
 q=M.award(q.state,finish('second',1,false));assert.equal(q.gain,70);assert.equal(q.state.medals,3);assert.equal(q.state.matches,2);assert.equal(q.state.wins,1);
 const bad=M.normalize({heroes:{'9':{xp:999999,matches:-3,wins:99,title:'<script>'},'99':{xp:999}},medals:-1,daily:{day:'invalid'}},day);
 assert.equal(M.hero(bad,9).level,10);assert.equal(M.hero(bad,9).title,'');assert.equal(M.hero(bad,9).wins,0);assert.equal(Object.keys(bad.heroes).length,1);
});
test('idempotence, no rewards on premature exit, training, non-Sakura or debug',()=>{
 const first=M.award(undefined,finish('id',0,true));assert.equal(M.award(first.state,finish('id',0,true)).gain,0);
 for(const e of [{eligible:false},{mode:'challenge'},{map:1},{seconds:179},{baseDestroyed:false},{contributed:false},{hero:12}]){
  const q=M.award(first.state,finish('bad-'+JSON.stringify(e),0,true,e));assert.equal(q.gain,0);assert.equal(q.state.matches,1);assert.equal(q.state.medals,2);
 }
});
test('daily medals are earned once per objective per UTC day, no reset from clock rollback',()=>{
 let p=M.award(undefined,finish('1',0,true)).state;p=M.award(p,finish('2',0,true)).state;p=M.award(p,finish('3',0,true)).state;
 assert.equal(p.medals,3);assert.equal(M.dailyStatus(p,day).filter(x=>x.done).length,3);
 p=M.award(p,finish('4',1,false,{day:nxt})).state;assert.equal(p.daily.matches,1);assert.equal(p.medals,4);
 p=M.award(p,finish('5',1,true,{day})).state;assert.equal(p.daily.day,nxt);assert.equal(p.daily.matches,2);assert.equal(p.medals,6);
});
test('cosmetic title eligibility, per hero selection, no combat/economy fields',()=>{
 let s;for(let i=0;i<3;i++)s=M.award(s,finish('m'+i,1,true)).state;
 assert.equal(M.hero(s,1).level,3);assert.ok(M.titles(s,1).some(x=>x.id==='hero3'&&x.unlocked));assert.equal(M.equip(s,0,'hero3',day).ok,false);
 const equipped=M.equip(s,1,'hero3',day);assert.equal(equipped.ok,true);assert.equal(M.hero(equipped.state,1).title,'hero3');assert.equal(M.hero(equipped.state,0).title,'');
 const reloaded=M.normalize(JSON.parse(JSON.stringify(equipped.state)),day);assert.equal(M.hero(reloaded,1).title,'hero3');assert.equal(M.equip(reloaded,1,'<svg>',day).ok,false);
 assert.ok(!('atk'in reloaded)&&!('coins'in reloaded)&&!('hp'in reloaded));
});
