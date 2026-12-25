const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../arena/index.html'),'utf8');
const start=html.indexOf('function heroRespawnDelay('),end=html.indexOf('function siegeLordPose',start);assert.ok(start>=0&&end>start);
const hit=html.slice(start,end),up=html.split('\n').find(l=>l.startsWith('for(let h of heroes){if(battlefieldCampEnabled()&&alive(h))'));assert.ok(up);
test('actual Classic death and revival deadlines, team symmetry, respawn isolation',()=>{
const fixture=`
let time=0,fx=[],score=[0,0],deaths=0,devGod=false,over=false,river=null,paths=[],towers=[],pendingHits=[],combatIndex=null,lordSiege=null,bosses=[],route=[],target=null,pet={state:'x'},devBots=true,heroes=[],player=null,bases=[{x:0,y:0},{x:100,y:100}],motionLog=[],cancelled=[],spawnReady=true,recallHit=[],armLog=[],quietAudio=null,neutralFoley=null,frontlineAudio=null,foxAudio=null,economyAudio=null;
let kickoff=false; const alive=z=>z?.hp>0, clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),duelSameSpace=()=>true,nightCanContact=()=>true,kickoffActive=()=>kickoff,comboContact=()=>null,tacticsEnabled=()=>false,battlefieldCampEnabled=()=>false,contactCue=()=>{},D=()=>100,playTone=()=>{},nightWolf=()=>false,motion=(b,n,d)=>motionLog.push([b.kind,n,d]),smartReplayEvent=()=>{},dropLoot=()=>{},ClassicTeamCombo={clear:()=>{}},ClassicPetBattleProgress={damageScale:()=>1},ClassicLivingRespawn={arm:(z,t,v)=>{z.resp=v;armLog.push([z.kind,t,v])}},cancelRecall=b=>cancelled.push(b),spawnPoint=h=>spawnReady?{x:10,y:10}:null,burstAt=()=>{},heroStyle=()=>0,clearAttack=()=>{},returnCamera=()=>{},nearestFree=p=>p,recallEnabled=()=>false;
${hit}
function heroUpdate(dt=.05){${up}}
function check(cond,msg){if(!cond)throw Error(msg)}
const h0={kind:'hero',team:0,hp:100,max:100,shield:0};
const schedule=[[0,5],[179.99,5],[180,5],[181,5+10/720],[240,5+600/720],[360,7.5],[540,10],[720,12.5],[899.999,5+10*719.999/720],[900,15],[1800,15]];
for(const [t,expected] of schedule){
  check(Math.abs(heroRespawnDelay(t)-expected)<1e-9,'expected schedule '+t);
  time=t;for(const team of [0,1]){
    const a={kind:'minion',team:1-team,hp:100,max:100}, b={kind:'hero',team,hp:50,max:50,shield:0};
    player=team===0?b:h0;heroes=[b];fx=[];motionLog=[];const prior=deaths;
    hit(a,b,100);const wait=heroRespawnDelay(t);check(b.hp===0,'hero hp');check(b.resp===t+wait,'actual death timer');check(b.fallEnd===t+1.5&&motionLog[0][1]==='Death'&&motionLog[0][2]===1.35,'presentation');
    check(deaths-prior===(team===0?1:0),'player death accounting');check(cancelled.includes(b),'recall cancellation');hit(a,b,100);check(b.resp===t+wait,'no duplicate death');
    time=b.resp-.001;heroUpdate();check(b.hp===0,'not early');time=b.resp;heroUpdate();check(b.hp===50&&b.spawnEnd===time+1,'spawn/protection');check(motionLog[1][1]==='Respawn'&&motionLog[1][2]===1,'respawn motion');time=t;
  }
}
for(let kind of ['camp','lord','guardian','minion']){time=540;const b={kind,team:kind==='minion'?1:2,hp:20,max:20,shield:0,resp:44};player=h0;hit({kind:'minion',team:2,hp:100},b,100);check(b.resp===(kind==='minion'?44:540+(kind==='camp'?24:75)),'neutral/minion timer unchanged '+kind);}
time=900;const b={kind:'hero',team:0,hp:10,max:10,shield:0};player=b;heroes=[b];hit({kind:'minion',team:1,hp:50},b,20);time=b.resp;spawnReady=false;heroUpdate();check(b.hp===0&&b.resp===time+.25,'blocked-spawn retry');spawnReady=true;time=b.resp;heroUpdate();check(b.hp===b.max,'spawn retries');
time=0;kickoff=true;const k={kind:'hero',team:0,hp:12,max:12,resp:0};player=k;hit({kind:'minion',team:1,hp:50},k,50);check(k.hp===12&&k.resp===0,'kickoff blocks death');kickoff=false;
for(let t=1;t<1600;t++)check(heroRespawnDelay(t)>=heroRespawnDelay(t-1)&&heroRespawnDelay(t)<=15,'monotonic and capped');return armLog;`;
assert.deepEqual(new Function(fixture)(),[['camp',540,564],['lord',540,615],['guardian',540,615]]);
});
