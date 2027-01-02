'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..'),assetRoot=process.env.QA_MOTION_ASSETS;
const asset=p=>assetRoot?path.join(assetRoot,path.basename(p)):path.join(root,'arena',p);
const read=p=>fs.readFileSync(asset(p),'utf8');
const source=fs.readFileSync(process.env.QA_MOTION_SOURCE||path.join(root,'arena/classic-motion.mjs'),'utf8');
const oldSource=process.env.QA_MOTION_BASE?fs.readFileSync(process.env.QA_MOTION_BASE,'utf8'):null;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const chunk=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const sharedPin='a0a86c27cb13ce2049033000ab0fd4426b016eaf9fccdf495ef4ba628f74699f',maykPin='c0ff192ef4d5799fc82609096dd0e86454038e6af546f4d7024105a2b68a4ad0';
function ual(p,pin){
 const b=fs.readFileSync(asset(p));assert.equal(sha(b),pin);const n=b.readUInt32LE(0),clips=JSON.parse(b.subarray(4,4+n));assert.equal(Object.keys(clips).length,64);
 for(const name of ['Hit_Chest','Hit_Stomach']){const [o,a,z]=clips[name],rows=[];for(let i=0;i<=Math.ceil((z-a)/2);i++)rows.push(b.subarray(4+n+(o+i*69)*2,4+n+(o+(i+1)*69)*2).toString('hex'));assert.ok(new Set(rows).size>1,name);}
 return Object.fromEntries(Object.entries(clips).map(([n,[,a,z]])=>[n,[a,z]]));
}
function native(p,pin,mobile){
 const b=fs.readFileSync(asset(p));assert.equal(sha(b),pin);const q=zlib.gunzipSync(b),n=q.readUInt32LE(12),j=JSON.parse(q.subarray(20,20+n));
 const aliases=mobile?vm.runInNewContext('('+chunk(read('classic-native-hero.mjs'),'const clipNames=',';\n\nexport async function loadClassicSakura').replace('const clipNames=','')+')'):{};
 return Object.fromEntries(j.animations.map(a=>{
  const inputs=a.samplers.map(s=>j.accessors[s.input]),min=Math.min(...inputs.map(x=>x.min?.[0]??0)),max=Math.max(...inputs.map(x=>x.max?.[0]??1));
  return [aliases[a.name]||a.name,[min*60,max*60]];
 }));
}
const shared=ual('classic-ual.bin',sharedPin),mayk=ual('classic-final04/mayk-ual.bin',maykPin);
const mobile=native('classic-heroes/sakura-marrow-mobile.glb.gz','af3adc6bba979a25e4ad4df36fb6e58bed96ef2c00fd4fa5249fbdd30288855b',true);
const original=native('classic-heroes/sakura.glb.gz','851fbd3501ee0a251fe1f1bb368209313ce4fab304bfcaa7a6bd3083d9ccf6a6',false);
// Source selector only. Animation group objects record the exact requested frame;
// no real Babylon drawing, skeletal transformations, collision, or gameplay events.
function code(s){
 const tc=read('classic-motion-transition.mjs').replaceAll('export function','function'),vc=read('classic-combat-visual.mjs').replaceAll('export function','function').replace('function contactPhase(','function alignContact(');
 const feet=chunk(read('classic-feet.mjs'),'export function strideMotion','// Release the planted ankle').replace('export function','function');
 const persona=chunk(read('classic-personality.mjs'),'const habits=','export function samplePersonality').replaceAll('export function','function');
 const selectors=chunk(s,'const silverClips=','// Oni carries')+chunk(s,'function motion(strikes,cast','// Ninja: the two scarf strips');
 return vm.runInNewContext(tc+'\n'+vc+'\n'+feet+'\n'+persona+'\n'+selectors.replaceAll('export function','function')+'\n({playCast,motionProfile,presentationClip})',{URLSearchParams,location:{search:'?nextControls=1&phase3=1'}});
}
function bank(id,mob=true){
 if(id===0)return mob?mobile:original;if(id===1)return mayk;
 if(id===3)return {...shared,Oni_Resonator_Shot:shared.Spell_Simple_Shoot,Oni_Resonator_Burst:shared.Spell_Double_Shoot_Loop};
 if(id===8)return {...shared,Lava_Ember_Burst:shared.Pistol_Shoot};return shared;
}
function fixture(api,id,mob=true){
 const groups=Object.entries(bank(id,mob)).map(([name,[from,to]])=>({name,from,to,frame:from,weight:0,starts:0,stop(){},start(){this.starts++;this.frame=this.from},pause(){},restart(){},goToFrame(f){this.frame=f},setWeightForAllAnimatables(w){this.weight=w}}));
 const u={a:{animationGroups:groups},root:{rotation:{y:0},scaling:{x:1}},rigs:[],premiumMotion:true};
 const snapshot=()=>({clip:u.active?.name,frame:u.active?.frame,phase:(u.active.frame-u.active.from)/(u.active.to-u.active.from||1),serial:u.serial,loop:u.loop,starts:u.active.starts,weight:u.active.weight,personality:u.personalityLayer?.mode});
 return {u,step(t,fields={}){const h={id,x:0,y:0,angle:0,speed:0,strike:0,walk:false,cast:0,hit:0,dash:false,dead:false,spawn:false,...fields};api.playCast(u,h,t,()=>0);return snapshot();}};
}
const api=code(source),old=oldSource?code(oldSource):null;
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-8,msg+': '+a+' vs '+b);
const expected=['Hit_Chest','Hit_Chest','Hit_Stomach','Hit_Chest','Hit_Chest','Hit_Stomach','Hit_Chest','Hit_Chest','Hit_Chest','Hit_Stomach'];
const heavy=['Hit_Stomach','Hit_Stomach','Hit_Chest','Hit_Stomach','Hit_Chest','Hit_Chest','Hit_Stomach','Hit_Chest','Hit_Stomach','Hit_Chest'];
test('exact actual Sakura mobile selects existing native recoil for missing aliases without changing fallback GLB',()=>{
 assert.ok(mobile.Hit_Knockback&& !mobile.Hit_Chest&&!mobile.Hit_Stomach);assert.ok(original.Hit_Chest&&original.Hit_Stomach);
 for(const strength of [.2,.9]){
  const m=fixture(api,0,true).step(1,{hit:1,personality:{hitStrength:strength}});assert.equal(m.clip,'Hit_Knockback');assert.equal(m.phase,0);
  const o=fixture(api,0,false).step(1,{hit:1,personality:{hitStrength:strength}});assert.equal(o.clip,strength>.75?'Hit_Stomach':'Hit_Chest');assert.equal(o.phase,0);
 }
});
test('prior first-hit sampling is identical across existing mapped clips including legacy Sakura (no native fallback masking)',()=>{
 for(let id=0;id<10;id++)for(const strength of [.2,.9]){
  const f=fixture(api,id,id!==0),g=old&&fixture(old,id,id!==0);
  for(const age of [0,.04,.08,.12,.17]){
   const t=1+age, hit=1-age/.18,a=f.step(t,{hit,personality:{hitStrength:strength}});
   assert.equal(a.clip,(strength>.75?heavy:expected)[id]);near(a.phase,age/.24,'first hit '+id);if(g){const b=g.step(t,{hit,personality:{hitStrength:strength}});assert.deepEqual(a,b);}
  }
 }
 // Late first observed hit retains its original observed blend start.
 const f=fixture(api,2);assert.equal(f.step(1.05,{hit:1-.05/.18}).phase,0);near(f.step(1.10,{hit:1-.10/.18}).phase,.05/.24,'late first-hit phase');
});
test('repeated same-priority recoil no longer freezes while fresh actual hit fraction resets',()=>{
 for(const id of [2,3,4,7,8,9,1,5,6,0])for(const mob of id===0?[true,false]:[true]){
  const f=fixture(api,id,mob),samples=[[1,1],[1.08,1-.08/.18],[1.12,1],[1.17,1-.05/.18],[1.23,1],[1.29,1-.06/.18],[1.34,1],[1.4,1-.06/.18]];
  for(const [t,hit] of samples){const a=f.step(t,{hit,personality:{hitStrength:.2}});near(a.phase,(1-hit)*.18/.24,'repeat '+id);assert.equal(a.serial,'hit');assert.equal(a.starts,1,'no new playback allocation');}
  const idle=f.step(1.6,{hit:0});assert.equal(idle.serial,'neutral');assert.equal(idle.loop,true);
 }
});
test('selected hit override cannot affect cast, strike, death, spawn, forced, recall, neutral or walk',()=>{
 const states=[{cast:.8,hit:.7},{strike:.4,sequence:1,period:.68,visualContact:.28,hit:.7},{dead:true,deathAge:.2,hit:.7},{spawn:true,spawnAge:.2,hit:.7},{devClip:'walk',devClipPhase:.4,hit:.7},{recall:.7,hit:.7},{hit:0},{walk:true,speed:60,hit:0}];
 for(let id=0;id<10;id++)for(const mob of id===0?[true,false]:[true])for(const fields of states){
  const f=fixture(api,id,mob),g=old&&fixture(old,id,mob);
  for(const t of [1,1.08,1.15]){const a=f.step(t,fields);assert.notEqual(a.serial,'hit');if(g)assert.deepEqual(a,g.step(t,fields));}
 }
});
