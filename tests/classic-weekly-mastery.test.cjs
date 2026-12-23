const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../arena/classic-mastery.js');
const day='2026-12-23',next='2026-12-28';
const match=(id,hero,win,more={})=>({id,hero,win,eligible:true,map:0,mode:'classic',seconds:500,baseDestroyed:true,contributed:true,day,lordCapture:false,...more});
test('Same mastery profile supports one cosmetic weekly award, diverse heroes, team Lord and no changed daily/XP',()=>{
 let s=M.normalize({heroes:{'1':{xp:50,matches:1,wins:0}},medals:8},day);
 a.equal(M.weekKey(day),'2026-12-21');a.equal(s.weekly.matches,0);a.equal(s.medals,8);a.equal(M.hero(s,1).xp,50);
 const events=[match('a',1,true,{lordCapture:true}),match('b',2,false),match('c',3,true,{lordCapture:true}),match('d',1,true),match('e',2,false)];
 for(let i=0;i<events.length;i++){const q=M.award(s,events[i]);s=q.state;a.equal(q.weeklyAward,i===4);a.equal(M.award(s,events[i]).eligible,false);a.equal(q.gain,events[i].win?100:70);}
 a.deepEqual(M.weeklyStatus(s,day).map(q=>q.value),[5,3,3,2]);a.equal(s.weeklyCompleted,1);a.ok(M.titles(s,1).some(t=>t.id==='week1'&&t.unlocked));a.ok(M.equip(s,2,'week1',day).ok);
 a.equal(M.award(s,match('f',4,true,{lordCapture:true})).weeklyAward,false);
 a.equal(s.medals,11);a.ok(!('coins'in s)&&!('hp'in s)&&!('atk'in s));
});
test('UTC Monday rollover and backwards clock never issue duplicate weekly awards; title persists',()=>{
 let s;for(let i=0;i<5;i++)s=M.award(s,match('first'+i,i%3,i<3,{lordCapture:i<2})).state;
 s=M.equip(s,0,'week1',day).state;let n=M.normalize(JSON.parse(JSON.stringify(s)),next);
 a.equal(n.weekly.week,next);a.equal(n.weekly.matches,0);a.equal(n.weeklyCompleted,1);a.equal(M.hero(n,0).title,'week1');
 n=M.award(n,match('next',1,true,{day:next})).state;n=M.award(n,match('clock-back',2,true,{day})).state;
 a.equal(n.weekly.week,next);a.equal(n.weekly.matches,2);a.equal(n.weeklyCompleted,1);a.equal(M.award(n,match('bad',0,true,{eligible:false,day:next})).state.weekly.matches,2);
 a.equal(M.weekKey('2027-01-01'),'2026-12-28');a.equal(M.weekKey('2027-01-04'),'2027-01-04');
});
