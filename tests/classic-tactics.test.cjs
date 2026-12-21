const {test}=require('node:test'),a=require('node:assert/strict');
const api=require('../arena/classic-bot-siege-defense.js');
const hero=(i,x,team=0)=>({kind:'hero',i,team,x,y:0,hp:100,max:100,spec:{range:130}});
const you=hero(0,10),h1=hero(1,230),h2=hero(2,250),h3=hero(3,280),h4=hero(4,320),enemy=hero(0,375,1);
const base={x:0,y:0,hp:1000,max:1000,kind:'base',team:0};
const tower={x:300,y:0,hp:100,kind:'tower',team:0};
const lord={x:330,y:0,hp:800,kind:'lord',team:2};
const ctx=(extra={})=>({now:50,team:0,heroes:[you,h1,h2,h3,h4,enemy],player:you,base,towers:[tower],lord,focus:enemy,visible:()=>true,protected:()=>false,busy:()=>false,...extra});
const tactics=()=>api.createOrders();
test('five levels change only reaction and team participation',()=>{
 const profiles=api.DIFFICULTIES;a.equal(profiles.length,5);
 a.ok(profiles.every((p,i)=>Object.keys(p).sort().join(',')==='lag,maxBots'&&(!i||(p.lag<profiles[i-1].lag&&p.maxBots>=profiles[i-1].maxBots))));
});
test('rally chooses bounded allied squad after profile reaction, no enemy or player',()=>{
 const c=tactics();a.equal(c.issue('rally',50,0,2),true);
 a.equal(c.read(ctx()),null);
 const o=c.read(ctx({now:52}));a.equal(o.type,'rally');a.deepEqual(o.heroes.map(x=>x.i),[1,2,3]);a.equal(o.target,you);
 a.equal(c.read(ctx({now:70})),null);
});
test('fall back can choose injured bots but not those already healing or busy',()=>{
 const c=tactics();const weak={...h1,hp:20};a.equal(c.issue('retreat',50,0,4),true);
 const o=c.read(ctx({now:51,heroes:[you,weak,{...h2,aiHeal:true},h3,h4,enemy],busy:h=>h===h4}));
 a.equal(o.target,base);a.ok(o.heroes.includes(weak));a.ok(!o.heroes.includes(h4));a.equal(o.heroes.length,2);
});
test('attack never accepts a hidden, protected or allied target',()=>{
 const c=tactics();c.issue('attack',50,0,2);
 for(const bad of [{visible:()=>false},{protected:()=>true},{focus:h1},{focus:{...enemy,hp:0}}]){
  a.equal(c.read(ctx({now:52,...bad})),null);
 }
 a.equal(c.read(ctx({now:52})).target,enemy);
});
test('Lord requires two participants and yields to visible danger at home',()=>{
 const c=tactics();c.issue('lord',50,0,3);
 a.equal(c.read(ctx({now:52,heroes:[you,h1,enemy]})),null);
 a.equal(c.read(ctx({now:52,heroes:[you,h1,h2,{...enemy,x:72}]})),null);
 a.equal(c.read(ctx({now:52})).target,lord);
});
test('defend chooses a threatened friendly tower, rejects a fallen one',()=>{
 const c=tactics();c.issue('defend',50,0,3);
 a.equal(c.read(ctx({now:52})).target,tower);
 a.equal(c.read(ctx({now:52,towers:[{...tower,hp:0}]})),null);
});
test('invalid orders do not replace a recent valid order; reset clears it',()=>{
 const c=tactics();a.equal(c.issue('rally',50,0,2),true);
 a.equal(c.issue('attack',50.1,0,2),false);a.equal(c.issue('bogus',55,0,2),false);
 a.equal(c.read(ctx({now:52})).type,'rally');c.reset();a.equal(c.read(ctx({now:52})),null);
});

test('reaction defends a threatened structure only against a visible group',()=>{
 const a1=hero(0,325,1),a2=hero(1,370,1);
 const c=ctx({heroes:[you,h1,h2,h3,h4,a1,a2],visible:z=>z!==a2});
 a.equal(api.pressureResponse(c,2),null);
 const r=api.pressureResponse({...c,visible:()=>true},2);
 a.equal(r.target,tower);a.equal(r.heroes.length,1);a.ok(r.heroes.every(h=>h.team===0&&h!==you));
 a.equal(api.pressureResponse({...c,visible:()=>true,towers:[{...tower,hp:0}]},2),null);
});
test('an open base under visible pressure has priority over a tower',()=>{
 const a1=hero(0,130,1),a2=hero(1,190,1),a3=hero(2,330,1),a4=hero(3,430,1);
 const c=ctx({heroes:[you,h1,h2,h3,h4,a1,a2,a3,a4],protected:z=>z===base});
 a.equal(api.pressureResponse(c,4).target,tower);
 const r=api.pressureResponse({...c,protected:()=>false},4);
 a.equal(r.target,base);a.equal(r.heroes.length,2);
 a.equal(api.pressureResponse({...c,protected:()=>false,busy:()=>true},4),null);
});

test('training can execute a Lord call as a safe pair, never send a single bot',()=>{
 const c=tactics();a.ok(c.issue('lord',50,0,0));
 a.equal(c.read(ctx({now:51})),null);
 a.equal(c.read(ctx({now:52,heroes:[you,h1,enemy]})),null);
 a.deepEqual(c.read(ctx({now:52})).heroes.map(h=>h.i),[4,3]);
});

test('bot pet damage waits for contact and cancels when the target leaves',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../arena/index.html'),'utf8');
 const start=html.indexOf('function stepBotPet('),end=html.indexOf('function stepPartyFox(',start);
 a.ok(start>=0&&end>start);
 for(const team of [0,1]) {
  const q={kind:'minion',hp:72,team:1-team,x:32,y:0};
  const owner={team,hp:100,max:100,lv:1,x:0,y:0,aiPlan:{type:'fight',target:q}};
  const pet={visible:true,x:0,y:0};
  const context=vm.createContext({time:0,ClassicPetBattleProgress:{level:()=>2},D:(x,y)=>Math.hypot(x.x-y.x,x.y-y.y),
   alive:o=>o?.hp>0,recallEngine:{progress:()=>null},lineClear:()=>true,hit:(h,z,n)=>{z.hp-=n},ray:()=>{}});
  const step=vm.runInContext('('+html.slice(start,end).trim()+')',context);
  step(owner,pet);a.equal(q.hp,72);
  context.time=.2;step(owner,pet);a.equal(q.hp,72);
  context.time=.35;step(owner,pet);a.equal(q.hp,47);
  context.time=2;step(owner,pet);q.x=110;
  context.time=2.35;step(owner,pet);a.equal(q.hp,47);
 }
});
