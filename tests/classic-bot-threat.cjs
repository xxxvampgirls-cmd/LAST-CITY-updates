const test=require('node:test'),a=require('node:assert/strict'),{willHit,pick,fromActors}=require('../arena/classic-bot-threat');
const actor=(x,y)=>({x,y,hp:100});
test('annular and cone boss shapes do not put safe center or back side in danger',()=>{
 const pulse={x:0,y:0,radius:117,inner:40};
 a.ok(!willHit(pulse,actor(20,0)));a.ok(willHit(pulse,actor(65,0)));a.ok(!willHit(pulse,actor(119,0)));
 const sweep={x:0,y:0,radius:109,arc:.91,angle:0};
 a.ok(willHit(sweep,actor(78,34)));a.ok(!willHit(sweep,actor(-60,0)));a.ok(!willHit(sweep,actor(45,80)));
});
test('aimed attacks warn only their intended target; visible dead or elapsed warnings do not persist',()=>{
 const t=actor(40,0),others=actor(41,0),z={x:0,y:0,hp:130,species:'hunterdrone',attackTelegraph:{x:0,y:0,angle:0,reach:68,halfWidth:12,started:1,until:2, target:t}};
 const [s]=fromActors([z],1.3);
 a.ok(willHit(s,t));a.ok(!willHit(s,others));a.deepEqual(fromActors([z],2),[]);z.hp=0;a.deepEqual(fromActors([z],1.5),[]);
});
test('selects a reachable sidestep, respects reaction windows and rejects both blocked escapes',()=>{
 const h=actor(46,1),s={x:0,y:0,angle:0,reach:82,halfWidth:16,started:1,until:2.1};
 const legal=(_,p)=>p.x>20&&p.x<65&&p.y>0;
 a.equal(pick(h,[s],1.02,legal,.12),null);
 const q=pick(h,[s],1.3,legal,.12);
 a.ok(q&&q.y>16&&!willHit(s,q));a.ok(!pick(h,[s],1.3,()=>false,.12));
});
test('chooses the safe center for a pulse if it is the shortest reachable escape',()=>{
 const h=actor(53,0),s={x:0,y:0,radius:117,inner:40,started:1,until:2.1};
 const q=pick(h,[s],1.3,()=>true,.12);a.ok(q&&Math.hypot(q.x,q.y)<40);
});
test('a threat-specific delay can keep a healthy committed bot from reading the boss instantly',()=>{
 const h=actor(60,0),s={kind:'slam',x:0,y:0,radius:91,started:1,until:2.7};
 a.equal(pick(h,[s],1.56,()=>true,()=>.82),null);
 a.ok(pick(h,[s],1.91,()=>true,()=>.82));
});
