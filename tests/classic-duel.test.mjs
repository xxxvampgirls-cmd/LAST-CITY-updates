import test from 'node:test';
import assert from 'node:assert/strict';
import {createDuelPolicy, botDuelAccept, DUEL_RULES} from '../arena/classic-duel-policy.mjs';
const h=(id,team,health=1)=>({id,team,alive:true,hp:health*100,max:100});
const a=h('a',0),b=h('b',1),c=h('c',0);
const ready={visible:true,distance:120,strategic:false};
test('request expiry, explicit acceptance and one active duel',()=>{
 const q=createDuelPolicy();assert.equal(q.request(a,c,181,ready),false);
 assert.equal(q.request(a,b,181,{...ready,visible:false}),false);
 assert.equal(q.request(a,b,181,ready),true);
 assert.equal(q.active(),null);assert.equal(q.accept(c,182),null);
 assert.equal(q.expire(189),true);assert.equal(q.accept(b,189),null);
 assert.equal(q.request(a,b,191,ready),false);
 const fresh=181+DUEL_RULES.requestCooldown+1;
 assert.equal(q.request(a,b,fresh,ready),true);
 const duel=q.accept(b,fresh+1);assert.deepEqual(duel.players,['a','b']);
 assert.equal(q.sameSpace(a,b),true);assert.equal(q.sameSpace(a,c),false);assert.equal(q.sameSpace(c,b),false);
 assert.equal(q.request(c,b,fresh+2,ready),false);
 assert.equal(q.finish('a',fresh+3,'ko').winner,'a');assert.equal(q.finish('a',fresh+4,'ko'),null);
 assert.equal(q.sameSpace(a,c),true);assert.equal(q.request(a,b,fresh+5,ready),false);
});
test('match clock, timeout and strategic prevention without forced ending',()=>{
 const q=createDuelPolicy();assert.equal(q.request(a,b,179,ready),false);
 assert.equal(q.request(a,b,190,{...ready,strategic:true}),false);
 assert.equal(q.request(a,b,190,{...ready,distance:500}),false);
 assert.equal(q.request(a,b,190,ready),true);q.accept(b,191);
 assert.equal(q.tick(191+DUEL_RULES.duration-0.01),null);
 const result=q.tick(191+DUEL_RULES.duration);assert.equal(result.reason,'timeout');assert.equal(result.winner,null);
 assert.equal(q.tick(300),null);q.reset();assert.ok(q.request(a,b,191,ready));q.accept(b,192);assert.equal(q.abort(193).reason,'match-end');
 assert.equal(q.active(),null);assert.ok(q.sameSpace(a,b));
});
test('bots evaluate health, visible opponent and team objectives rather than cheating',()=>{
 const x={ownHP:.78,opponentHP:.70,ownPower:1.08,opponentPower:1,visible:true,strategic:false,nearbyAllies:2,nearbyEnemies:1};
 assert.equal(botDuelAccept(x),true);assert.equal(botDuelAccept({...x,ownHP:.30}),false);
 assert.equal(botDuelAccept({...x,strategic:true}),false);assert.equal(botDuelAccept({...x,visible:false}),false);
 assert.equal(botDuelAccept({...x,opponentPower:1.8}),false);assert.equal(botDuelAccept({...x,nearbyAllies:0,nearbyEnemies:3}),false);
});
test('decline, stale acceptance and companion canonical owner cannot cross dimensions',()=>{
 const q=createDuelPolicy();
 assert.equal(q.request(a,b,200,ready),true);
 assert.equal(q.accept({...b,hp:0},201),null);
 assert.equal(q.accept(b,201,{strategic:true}),null);
 assert.equal(q.decline(b,201),true);
 assert.equal(q.accept(b,202),null);
 assert.equal(q.request(a,b,202,ready),false);
 assert.equal(q.request(a,b,223,ready),true);
 assert.ok(q.accept(b,224));
 const foxA={ownerId:'a'},foxC={ownerId:'c'},camp={kind:'camp',team:2};
 assert.equal(q.sameSpace(foxA,b),true);
 assert.equal(q.sameSpace(foxA,camp),false);
 assert.equal(q.sameSpace(foxC,b),false);
 assert.equal(q.sameSpace(foxC,camp),true);
 assert.equal(q.finish('c',225,'ko'),null);
 assert.ok(q.active());
 assert.equal(q.abort(226).winner,null);
});
test('missing local tactical information never creates an accepted challenge',()=>{
 assert.equal(botDuelAccept({ownHP:.8,opponentHP:.8,ownPower:1,opponentPower:1,visible:true}),false);
});
