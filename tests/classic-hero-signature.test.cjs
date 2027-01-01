const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require('node:path').resolve(__dirname,'../arena/index.html'),'utf8');
function setup(){
 const c=vm.createContext({URLSearchParams,location:{search:''},window:{axeNinja:true,classicLead:'Ниндзя'},mode:'classic',idx:0,inMatch:true,over:false,time:10,alive:h=>h.hp>0,campCooldown:(h,s)=>s*(h.boon||1),duelSameSpace:()=>true,D:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lineClear:()=>true,towerProtected:()=>false,sakuraReadability:()=>true,duelIn:()=>false,fx:[],pendingHits:[],motion:()=>{},heroStyle:h=>h.team*5+h.i,ultimateAudio:null,quietAudio:null,playTone:()=>{},heroes:[]});
 vm.runInContext(html.match(/const tacticsEnabled=.*?;/)?.[0],c);
 // Evaluate the actual arena opt-in declarations copied by heroUltimate.
 for(const flag of ['nextControls','castDurations','smartCombatUI','smartCombatAim']){
  const declaration=html.match(new RegExp('^const '+flag+'=.*?;','m'))?.[0];
  a.ok(declaration,'missing arena declaration '+flag);
  vm.runInContext(declaration,c);
 }
 vm.runInContext(html.slice(html.indexOf('const ULTIMATES=['),html.indexOf('const waveCells=')),c);return c
}
const hero=(id=0,x=0)=>({team:Math.floor(id/5),i:id%5,lv:8,hp:100,max:100,ult:0,cd:0,spec:{name:'test',color:'#fff'},angle:0,x,y:0,shield:0});
const close=(x,y)=>a.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('All ten signature branches have bounded explicit tradeoffs, no free overall power',()=>{
 const c=setup(),names=new Set();
 for(let id=0;id<10;id++){
  const h=hero(id);c.player=h;
  const normal=c.heroEvolutionPreview(h,'normal'),p=c.heroEvolutionPreview(h,'signature');
  names.add(c.heroSignatureName(h));
  a.ok(p.reach>0&&p.reach!==undefined);a.ok(p.damage!==normal.damage);
  const dps=(p.damage/p.cooldown)/(normal.damage/normal.cooldown),area=(p.reach/normal.reach)**2;
  a.ok(dps<=1.12&&dps*area<=1.09);
  if(normal.shield)a.ok((p.shield/p.cooldown)/(normal.shield/normal.cooldown)<=1.24);
  if(normal.teamShield)a.ok((p.teamShield/p.cooldown)/(normal.teamShield/normal.cooldown)<=1.24);
  a.equal(c.chooseHeroEvolution(h,'signature'),true);a.equal(c.chooseHeroEvolution(h,'normal'),false);
  const ally=hero(id,20),inside=hero((id+5)%10,p.reach-1),outside=hero((id+5)%10,p.reach+1);c.heroes=[h,ally,inside,outside];c.pendingHits.length=0;c.fx.length=0;
  a.equal(c.heroUltimate(h,[inside,outside]),true);a.equal(c.pendingHits.length,1);a.equal(c.pendingHits[0].b,inside);close(c.pendingHits[0].amount,p.damage);close(c.pendingHits[0].range,p.reach);close(h.ult-c.time,p.cooldown);close(c.fx.find(f=>f.mode==='ultimate').reach,p.reach);close(c.fx.find(f=>f.readability).readability.reach,p.reach);
  if(p.shield)close(h.shield-c.time,p.shield);if(p.teamShield)close(ally.shield-c.time,p.teamShield);
 }
 a.equal(names.size,10);
});
test('Bots remain at original reach, damage and cooldown if given a stale choice',()=>{
 const c=setup(),h=hero(0),bot=hero(2),enemy=hero(6,100);c.player=h;bot.heroEvolution='signature';const p=c.heroEvolutionPreview(bot,'normal');c.heroes=[h,bot,enemy];a.ok(c.heroUltimate(bot,[enemy]));close(c.pendingHits[0].amount,p.damage);close(c.pendingHits[0].range,p.reach);close(bot.ult-c.time,p.cooldown);
});

