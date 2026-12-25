const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').resolve(__dirname,'../arena/index.html'),'utf8');
function setup(){
 const ctx=vm.createContext({window:{axeNinja:true,classicLead:'Ниндзя'},mode:'classic',idx:0,inMatch:true,over:false,time:10,alive:h=>h.hp>0,campCooldown:(h,s)=>s*(h.boon||1),duelSameSpace:()=>true,D:()=>80,lineClear:()=>true,towerProtected:()=>false,sakuraReadability:()=>true,duelIn:()=>false,fx:[],pendingHits:[],motion:()=>{},heroStyle:()=>0,ultimateAudio:null,quietAudio:null,playTone:()=>{},heroes:[]});
 const start=html.indexOf('const ULTIMATES=['),end=html.indexOf('const waveCells=',start);
 vm.runInContext(html.match(/const tacticsEnabled=.*?;/)?.[0],ctx);
 vm.runInContext(html.slice(start,end),ctx);
 return ctx;
}
const hero=(i=0,lv=5)=>({team:Math.floor(i/5),i:i%5,lv,hp:100,max:100,ult:0,cd:0,spec:{name:'test',color:'#fff'},angle:0,x:0,y:0});
function close(a,b){assert.ok(Math.abs(a-b)<1e-8, a+' != '+b)}
test('choice unlocks at level 5, is player-only, match-local and irreversible',()=>{
 const c=setup(),h=hero(0,4),b=hero(1);c.player=h;
 assert.equal(typeof c.chooseHeroEvolution,'function','missing evolution choice');
 assert.equal(c.chooseHeroEvolution(h,'frequent'),false);
 h.lv=5;assert.equal(c.chooseHeroEvolution(b,'burst'),false);
 assert.equal(c.chooseHeroEvolution(h,'invalid'),false);
 for(c.idx=1;c.idx<5;c.idx++){const mapHero=hero();c.player=mapHero;assert.equal(c.chooseHeroEvolution(mapHero,'burst'),true);assert.equal(c.chooseHeroEvolution(mapHero,'frequent'),false);}c.idx=0;c.player=h;c.mode='challenge';assert.equal(c.chooseHeroEvolution(h,'burst'),false);c.mode='classic';
 c.over=true;assert.equal(c.chooseHeroEvolution(h,'burst'),false);c.over=false;
 h.hp=0;assert.equal(c.chooseHeroEvolution(h,'frequent'),false);h.hp=100;
 h.ult=19;assert.equal(c.chooseHeroEvolution(h,'frequent'),true);assert.equal(h.ult,19);
 assert.equal(c.chooseHeroEvolution(h,'burst'),false);
 h.hp=0;h.hp=100;assert.equal(c.heroEvolutionFactor(h),.9);
 c.player=hero();assert.equal(c.heroEvolutionFactor(c.player),1);
});
test('all ten ultimates preserve throughput and shield duty, actual cast matches preview',()=>{
 for(let id=0;id<10;id++)for(const level of [5,10,15])for(const [choice,factor] of [['normal',1],['frequent',.9],['burst',1.12]]){
  const c=setup(),h=hero(id,level),ally=hero(id),foe=hero((id+5)%10);ally.x=70;foe.x=80;h.boon=.8;c.player=h;c.heroes=[h,ally,foe];assert.equal(c.chooseHeroEvolution(h,choice),true);const p=c.heroEvolutionPreview(h,choice);
  assert.equal(c.heroUltimate(h,[foe]),true);assert.equal(c.pendingHits.length,1);close(c.pendingHits[0].amount,p.damage);close(h.ult-c.time,p.cooldown);
  const baseline=vm.runInContext('ULTIMATES['+id+']',c);close(p.damage,(baseline.damage+(level-1)*3)*factor);close(p.cooldown,16*factor*.8);
  close(p.damage/p.cooldown,(baseline.damage+(level-1)*3)/12.8);
  if(baseline.shield){close(h.shield-c.time,baseline.shield*factor);close(p.shield/p.cooldown,baseline.shield/12.8)}
  if(baseline.team){close(ally.shield-c.time,2.5*factor);close(p.teamShield/p.cooldown,2.5/12.8)}
  assert.equal(c.heroUltimate(h,[foe]),false);assert.equal(c.pendingHits.length,1);
 }
});
test('unselected player and bots have unchanged cooldown, damage and timers',()=>{
 const c=setup(),h=hero(2),b=hero(7),enemy=hero(3);c.player=h;c.heroes=[h,b,enemy];assert.equal(c.heroUltimate(h,[enemy]),true);assert.equal(h.ult,26);assert.equal(c.pendingHits[0].amount,108);assert.equal(h.shield,14);assert.equal(c.heroUltimate(b,[enemy]),true);assert.equal(b.ult,26);assert.equal(c.pendingHits[1].amount,104);
});

