const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../arena/classic-fox.js'),'utf8');
function bite({petX=180,targetX=182,level=3,commandUntil=0,kind='minion',team=1,hp=100,contact=10}={}){
 const h={x:0,y:0,angle:0,team:0,lv:1,hp,max:100,petBattleLevel:level};
 const z={kind,x:targetX,y:0,team,hp:100},p={x:petX,y:0,angle:0,bite:z,state:'bite',contact,commandUntil,stuck:0};
 const same=x=>x;
 const ctx={ClassicPetBattleProgress:require('../arena/classic-pet-battle-progression.js'),h,p,time:10,alive:x=>x?.hp>0,D:(x,y)=>Math.hypot(x.x-y.x,x.y-y.y),free:()=>true,direct:()=>true,lineClear:()=>true,nearestFree:same,fx:[],minions:[],ray:()=>{},playTone:()=>{},hit:(_,target,n)=>{target.hp-=n},navigate:()=>{}};
 vm.runInNewContext(source+'\nfreePetAI(h,p,0);',ctx);
 return {damage:100-z.hp,state:p.state,pending:!!p.bite};
}
test('ordinary and camp bites immediately return when the owner breaks leash during wind-up',()=>{
 for(const enemy of [{},{kind:'camp',team:2}]){
  a.deepEqual(bite({...enemy,contact:10.25}),{damage:0,state:'return',pending:false});
  a.deepEqual(bite(enemy),{damage:0,state:'return',pending:false});
 }
});
test('legal in-range, commanded and legacy bites keep their actual damage',()=>{
 a.equal(bite({petX:55,targetX:70}).damage,25);
 a.equal(bite({petX:155,targetX:178,commandUntil:11,kind:'camp',team:2}).damage,25);
 a.equal(bite({level:null}).damage,25);
});
test('allies, still-locked camp attacks and low-health owners cannot initiate a stale attack',()=>{
 a.equal(bite({petX:50,targetX:60,team:0}).damage,0);
 a.equal(bite({petX:50,targetX:60,kind:'camp',team:2,level:2}).damage,0);
 a.equal(bite({petX:50,targetX:60,hp:32}).damage,0);
});
