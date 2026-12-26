const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(process.env.QA_LOCAL_INDEX||path.join(__dirname,'../arena/index.html'),'utf8');
const start=html.indexOf('function botRetreatDefense('),end=html.indexOf('function bot(h,dt)',start);
assert.ok(start>=0&&end>start);
const source=html.slice(start,end);
function fixture(params={}){
 const h={x:0,y:0,hp:100,spec:{range:125},cd:0,petStunUntil:0},wolf={x:35,y:0,hp:100,kind:'nightWolf'},plan={type:'retreat',target:{x:100,y:0}},attacks=[];
 const ctx={h,wolf,plan,attacks,time:10,player:{},idx:0,tacticsEnabled:()=>true,nightHuntEnabled:()=>true,alive:o=>o.hp>0,nightProtected:()=>false,recallEngine:{progress:()=>null},D:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),nightTargets:()=>[wolf],near:(a,arr,r,f)=>arr.find(o=>ctx.D(a,o)<r&&f(o)),nightWolfThreat:()=>true,nightCanContact:()=>true,basicAttackRange:a=>a.spec.range,lineClear:()=>true,attack:(a,b,n)=>{attacks.push({a,b,n,time:ctx.time});a.cd=ctx.time+.72},botDamage:()=>37,...params};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const dt=1/60;const tick=(n,moving=false)=>{for(let i=0;i<n;i++){let ox=h.x,oy=h.y;if(moving)h.x+=1.5;ctx.time+=dt;ctx.botRetreatDefense(h,dt,plan,ox,oy)}};
 return {h,wolf,plan,ctx,attacks,tick};
}
test('counterattack only after sustained blocked retreat, with ordinary cooldown',()=>{const f=fixture();f.tick(47);assert.equal(f.attacks.length,0);f.tick(2);assert.equal(f.attacks.length,1);assert.equal(f.attacks[0].n,37);f.tick(20);assert.equal(f.attacks.length,1)});
test('any successful escape step resets the blocked timer',()=>{const f=fixture();f.tick(40);f.tick(1,true);f.tick(40);assert.equal(f.attacks.length,0);f.tick(10);assert.equal(f.attacks.length,1)});
test('an already reached destination never triggers counterattack',()=>{const f=fixture();f.plan.target.x=10;f.tick(180);assert.equal(f.attacks.length,0)});
test('player, non-retreat, different map and disabled tactics stay unchanged',()=>{for(const kind of ['player','lane','map','tactics','night']){const f=fixture();if(kind==='player')f.ctx.player=f.h;if(kind==='lane')f.plan.type='lane';if(kind==='map')f.ctx.idx=1;if(kind==='tactics')f.ctx.tacticsEnabled=()=>false;if(kind==='night')f.ctx.nightHuntEnabled=()=>false;f.tick(120);assert.equal(f.attacks.length,0,kind)}});
test('protected, dead, stunned or recalling hero must never counterattack',()=>{for(const kind of ['protected','dead','stun','recall']){const f=fixture();if(kind==='protected')f.ctx.nightProtected=()=>true;if(kind==='dead')f.h.hp=0;if(kind==='stun')f.h.petStunUntil=100;if(kind==='recall')f.ctx.recallEngine.progress=()=>.5;f.tick(120);assert.equal(f.attacks.length,0,kind)}});
test('unseen, nonthreatening, illegal, blocked and out-of-range wolves are excluded',()=>{for(const kind of ['absent','threat','legal','line','range']){const f=fixture();if(kind==='absent')f.ctx.nightTargets=()=>[];if(kind==='threat')f.ctx.nightWolfThreat=()=>false;if(kind==='legal')f.ctx.nightCanContact=()=>false;if(kind==='line')f.ctx.lineClear=()=>false;if(kind==='range')f.wolf.x=150;f.tick(120);assert.equal(f.attacks.length,0,kind)}});
test('stale retreat interrupted by earlier return cannot trigger immediately',()=>{const f=fixture();f.tick(35);f.ctx.time+=2;f.tick(35);assert.equal(f.attacks.length,0);f.tick(15);assert.equal(f.attacks.length,1)});
