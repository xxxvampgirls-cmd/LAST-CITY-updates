const test=require('node:test'),a=require('node:assert/strict');
let Hunt;try{Hunt=require('../arena/classic-night-hunt.js')}catch{}
const lairs=[{home:{x:85,y:620},gate:{x:335,y:695},patrol:{x:520,y:780},slots:Array.from({length:5},(_,i)=>({x:85+i*28,y:620}))},{home:{x:2915,y:2380},gate:{x:2665,y:2305},patrol:{x:2480,y:2220},slots:Array.from({length:5},(_,i)=>({x:2915-i*28,y:2380}))}];
const hero=(id,x,y,team=0)=>({id,kind:'hero',team,x,y,hp:500,max:500});
function setup(opts={}){
 a.ok(Hunt?.createNightHunt,'Night Hunt controller not implemented');
 let events=[],contacts=[],disallowed=new Set();
 const api={valid:(w,t)=>t.hp>0&&!disallowed.has(t),see:()=>true,canHit:()=>true,
  move(w,p,d){const dx=p.x-w.x,dy=p.y-w.y,len=Math.hypot(dx,dy);if(len){const n=Math.min(d,len)/len;w.x+=dx*n;w.y+=dy*n;}return Math.min(d,len)},
  hit(w,t,n,kind){contacts.push({w,t,n,kind});t.hp=Math.max(0,t.hp-n);return true},event:(name,w,data)=>events.push({name,w,data})};
 const h=Hunt.createNightHunt({lairs,...opts},api);
 return {h,events,contacts,disallowed,step:(from,to,heroes=[],enabled=true)=>{for(let t=from;t<=to+.0001;t+=.05)h.step(+t.toFixed(5),.05,heroes,enabled)}};
}
test('warnings once, two distinct packs emerge only at night, disabled state is empty',()=>{
 const {h,step,events}=setup();step(0,2);a.equal(h.wolves.length,0);
 step(329,339.9);a.equal(events.filter(x=>x.name==='warning').length,2);a.equal(h.wolves.length,0);
 step(340,342.5);a.equal(h.wolves.length,10);a.equal(new Set(h.wolves.map(w=>w.id)).size,10);
 a.equal(h.wolves.filter(w=>w.leader).length,2);a.ok(h.wolves.every(w=>w.team===2&&w.hp>0&&w.exposed));a.ok(h.wolves.some(w=>w.x!==w.home.x));
 h.step(343,.05,[],false);a.equal(h.wolves.length,0);step(344,345,[],false);a.equal(h.wolves.length,0);
});
test('dawn withdraws living wolves along route, no new contacts; next night full fresh composition',()=>{
 const {h,step,contacts}=setup();step(340,358);const old=h.wolves.slice();a.equal(old.length,10);old[1].hp=0;
 step(460,495);a.equal(contacts.length,0);a.ok(old.every(w=>!w.exposed),'survivors have returned to lair');
 step(820,822);a.equal(h.wolves.length,10);a.equal(h.wolves.filter(w=>w.leader&&w.hp===w.max).length,2);a.ok(h.wolves.every(w=>w.hp>0));a.ok(h.wolves.every(w=>!old.includes(w)));
});
test('protected targets and invalid delayed contact cannot take damage; no own-pack attacks',()=>{
 const {h,step,disallowed,contacts,events}=setup();const protectedHero=hero('protected',550,780);disallowed.add(protectedHero);
 step(340,370,[protectedHero]);a.equal(contacts.length,0);
 const target=hero('target',550,780);step(370.05,390,[target]);a.ok(events.some(x=>x.name==='telegraph'));a.ok(contacts.some(x=>x.t===target));
 disallowed.add(target);const n=contacts.length;step(390.05,405,[target]);a.equal(contacts.length,n);a.ok(contacts.every(x=>x.w.packId!==x.t.packId));
});
test('leader death disrupts pack and successor has no enhanced abilities; finite pursuit',()=>{
 const {h,step,events}=setup();step(340,360);const leader=h.wolves.find(w=>w.packId===0&&w.leader);leader.hp=0;step(360.05,361);
 a.ok(events.some(x=>x.name==='leaderDown'&&x.w===leader));const p=h.packs[0];a.equal(p.commander,null);step(361.05,369);a.ok(p.commander&&p.commander!==leader);a.equal(p.commander.leader,false);
 const outside=hero('far',1600,1700);step(369.05,392,[outside]);a.ok(!p.target||p.target!==outside);
});
test('leader abilities have a telegraph and actual bounded cooldowns; packs attack different angles',()=>{
 const {h,step,events,contacts}=setup({pursuitSeconds:20});const target=hero('weak',550,780);target.hp=target.max=5000;
 step(340,378,[target]);a.ok(events.some(x=>x.name==='howl'));a.ok(events.some(x=>x.name==='mark'));a.ok(events.some(x=>x.name==='telegraph'&&x.data.kind==='leap'));a.ok(contacts.some(x=>x.kind==='leap'||x.kind==='heavy'));
 const hunters=h.wolves.filter(w=>w.packId===0&&!w.leader);a.ok(new Set(hunters.map(w=>Math.round(Math.atan2(w.y-target.y,w.x-target.x)*10))).size>=3);
});
test('roaming packs can meet and fight the opposing pack, never their own members',()=>{
 const left={...lairs[0],roam:[{x:1250,y:1450},{x:1460,y:1500}]},right={...lairs[1],roam:[{x:1750,y:1550},{x:1540,y:1500}]};
 const {h,step,contacts}=setup({lairs:[left,right],pursuitSeconds:24});step(340,420);
 a.ok(contacts.some(x=>x.t.kind==='nightWolf'));
 a.ok(contacts.filter(x=>x.t.kind==='nightWolf').every(x=>x.w.packId!==x.t.packId));
});
test('existing level-five emergency protection also guards against an exposed hostile wolf, not ordinary camps',()=>{
 const {guard}=require('../arena/classic-pet-battle-progression.js');
 const owner={...hero('owner',0,0),hp:150,max:500,petBattleLevel:5},p={x:10,y:0,summoned:true};
 const wolf={kind:'nightWolf',team:2,exposed:true,hp:110};
 a.equal(guard(owner,p,wolf,24,100,()=>true),6);
 a.equal(guard(owner,p,wolf,24,101,()=>true),0);
 a.equal(guard(owner,{...p,guardReadyAt:0},{kind:'camp',team:2,hp:100},24,100,()=>true),0);
});
test('pack shields wounded leader by disengaging and regrouping instead of blindly chasing',()=>{
 const {h,step,events}=setup({pursuitSeconds:20});const t=hero('target',550,780);t.hp=t.max=5000;step(340,352,[t]);const p=h.packs[0];p.commander.hp=50;step(352.05,353,[t]);a.equal(p.state,'regroup');a.equal(p.target,null);a.ok(events.some(e=>e.name==='protect'&&e.w===p.commander));a.ok(p.commander.leader);
});
test('wolf shoreline footprint excludes rendered shallows, with only open bridge deck crossings',()=>{
 const river={bank:(x,y)=>x,bridges:[{x:0,y:0,c:1,s:0}],bridgeState:{bridges:[{}],isPassable:()=>true}};
 a.ok(Hunt.dryFootprint,'wolf-specific dry footprint is missing');
 a.equal(Hunt.dryFootprint(river,40,110,14),false);
 a.equal(Hunt.dryFootprint(river,75,110,18),true);
 a.equal(Hunt.dryFootprint(river,0,0,18),true);
 a.equal(Hunt.dryFootprint(river,0,30,18),false);
 river.bridgeState.isPassable=()=>false;a.equal(Hunt.dryFootprint(river,0,0,18),false);
});
test('packs hold their final interior hunting ground until dawn, giving delayed rivals a chance to meet',()=>{
 const left={...lairs[0],roam:[{x:760,y:830}]},right={...lairs[1],roam:[{x:2240,y:2170}]};
 const {h}=setup({lairs:[left,right]});let arrived=false;
 for(let t=340;t<452;t+=.1){h.step(t,.1,[],true);const p=h.packs[0];if(p.anchor===left.roam[0])arrived=true;else if(arrived)a.fail('pack left interior hunting ground before dawn')}
 a.ok(arrived);
});
test('night wolves withstand one levelled ultimate and a strong solo hero pays meaningful HP',()=>{const p=hero('duellist',550,780);p.hp=p.max=720;const {h,step,contacts}=setup({lairs:[lairs[0]]});step(340,350.95);const damage=(w,n,t)=>{w.hp=Math.max(0,w.hp-n);w.agg=t+5;w.attacker=p};for(let k=0;k<=100;k++){const t=351+k*.05;if(k===0)for(const w of h.wolves)if(w.exposed&&Math.hypot(w.x-p.x,w.y-p.y)<150)damage(w,210,t);if(k%14===0){const w=h.wolves.filter(w=>w.exposed&&w.hp>0&&Math.hypot(w.x-p.x,w.y-p.y)<145).sort((x,y)=>Math.hypot(x.x-p.x,x.y-p.y)-Math.hypot(y.x-p.x,y.y-p.y))[0];if(w)damage(w,115,t)}h.step(t,.05,[p],true);}a.ok(h.wolves.some(w=>w.hp>0));a.ok(p.hp<=620&&p.hp>0);a.ok(contacts.some(x=>x.kind==='heavy'||x.kind==='bite'));});
test('first-night health and later growth are bounded; rewards unchanged',()=>{const {h,step}=setup();step(340,342);const l=h.wolves[0],hunter=h.wolves[1];a.equal(l.reward,30);a.equal(hunter.reward,9);a.ok(l.max>hunter.max&&hunter.max>230);step(460,491);step(820,822);a.ok(h.wolves[0].max>l.max);a.equal(h.wolves[0].reward,30);step(480*9+340,480*9+342);a.ok(h.wolves[0].max<=Math.round(l.max*1.42));a.ok(h.wolves[1].max<=Math.round(hunter.max*1.42));});
test('attacked exposed entrance wolf reacts before reaching patrol',()=>{const {h,step,events}=setup({lairs:[lairs[0]]});step(340,340.1);const w=h.wolves[0];a.ok(w.exposed&&w.stage<2);const t=hero('ambusher',w.x+55,w.y);t.hp=t.max=500;w.agg=345.1;w.attacker=t;w.hp-=50;step(340.15,342,[t]);a.ok(events.some(x=>x.name==='notice'&&x.data.target===t));a.ok(h.packs[0].target===t);a.ok(w.stage>=2);});
test('panic is legal and bounded; level-three pet never becomes decoy; hidden/protected caller cancels immediately',()=>{const owner=hero('owner',100,100);owner.petBattleLevel=2;const p={x:120,y:100},w={kind:'nightWolf',team:2,packId:0,exposed:true,hp:200,x:165,y:100};a.equal(Hunt.petReaction(owner,p,w,1,true,()=>false),null);const fear=Hunt.petReaction(owner,p,w,2,true,()=>true);a.ok(fear&&fear.goal.x<100);a.ok(Math.hypot(fear.goal.x-owner.x,fear.goal.y-owner.y)<=100);a.equal(Hunt.petReaction(owner,p,w,2.2,false,()=>true),null);a.equal(Hunt.petReaction(owner,p,w,3,true,()=>true),null);owner.petBattleLevel=3;a.equal(Hunt.petReaction(owner,p,w,30,true,()=>true),null);owner.petBattleLevel=2;a.ok(Hunt.petReaction(owner,p,w,31,true,()=>true));a.equal(Hunt.petReaction(owner,p,w,33,true,()=>true),null);});
test('one hunter follows moving panic pet briefly but never bites pet or grants reward; combat resumes',()=>{
 const owner=hero('owner',550,780);owner.petBattleLevel=1;owner.hp=owner.max=5000;const pet={x:575,y:780},events=[],hits=[],chaseMoves=[];
 const h=Hunt.createNightHunt({lairs:[lairs[0]]},{valid:(w,t)=>t.hp>0,see:()=>true,canHit:()=>true,bodyRadius:()=>18,decoys:()=>pet.nightPanic?[pet.nightPanic]:[],decoyLegal:()=>true,move(w,p,d){const dx=p.x-w.x,dy=p.y-w.y,L=Math.hypot(dx,dy);if(L){const n=Math.min(d,L)/L;w.x+=dx*n;w.y+=dy*n}if(w.mode==='decoy')chaseMoves.push(w.id)},hit(w,t,n,kind){hits.push({w,t,n,kind});return true},event:(name,w,data)=>events.push({name,w,data})});
 for(let k=0;k<240;k++)h.step(340+k*.05,.05,[],true);const pack=h.packs[0];pack.state='encircle';pack.target=owner;pack.engageAt=352;pack.engageOrigin={x:550,y:780};pack.observeUntil=351;pack.nextDecision=352;
 for(const [j,w] of pack.wolves.entries()){Object.assign(w,{exposed:true,stage:2,x:550+Math.cos(j*1.3)*75,y:780+Math.sin(j*1.3)*75,readyAt:360,windup:null})}
 const wolf=pack.wolves[1];wolf.x=620;wolf.y=780;const fear=Hunt.petReaction(owner,pet,wolf,352,true,()=>true,h.config);a.ok(fear);
 for(let k=0;k<=50;k++){const t=352+k*.05;Hunt.petReaction(owner,pet,wolf,t,true,()=>true,h.config);if(pet.nightPanic){const g=pet.nightPanic.goal,L=Math.hypot(g.x-pet.x,g.y-pet.y)||1;pet.x+=(g.x-pet.x)*Math.min(4,L)/L;pet.y+=(g.y-pet.y)*Math.min(4,L)/L}h.step(t,.05,[owner],true)}
 a.equal(events.filter(e=>e.name==='decoy').length,1);a.equal(new Set(chaseMoves).size,1);a.ok(chaseMoves.length>0);a.equal(pet.nightPanic,null);a.equal(pack.decoy,null);a.ok(hits.every(x=>x.t===owner));a.ok(pack.target===owner);
});
