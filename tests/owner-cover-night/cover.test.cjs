const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||'../preview/index.html','utf8');
const oldExpr='stealthAlpha:sakuraReadability()?stealthVisual(h).alpha:1';
const actorLine=source.split('\n').find(l=>l.includes('rigHeroes.push(')&&l.includes('stealthAlpha:'));
const expr=actorLine.match(/stealthAlpha:(.*?),x:h\.x/)[1];
const player={team:0,live:true,covered:true,hidden:true},ally={...player},enemy={...player,team:1};
const raw=f=>f.match(/function \w+\([^\n]*?(?:\n\}|\}\n)/)?.[0];
const helper=source.split('\n').find(l=>l.startsWith('function rigStealthAlpha('));
function run(h,{enabled=true,night=1,readable=true,babylon=true}={}){
 const context={h,player,preferBabylon:babylon,artParams:new URLSearchParams(enabled?'ownerCoverNight=1':''),time:390,window:{classicHUD:{dayNight:'dynamic'},ClassicDayNight:{sample:()=>({audioNight:night})}},sakuraReadability:()=>readable,stealthVisual:o=>({alpha:o.team===0&&o.live&&o.covered&&o.hidden?.45:1}),Number,Math};
 return vm.runInNewContext((helper||'')+'\n'+expr,context);
}
test('only the local concealed living hero gains legibility at full night',()=>{assert.equal(run(player),.68);assert.equal(run(ally),.45);assert.equal(run(enemy),1)});
test('normal day and disabled flag retain original alpha',()=>{assert.equal(run(player,{night:0}),.45);assert.equal(run(player,{enabled:false}),.45);assert.equal(run(player,{babylon:false}),.45)});
test('twilight interpolation is bounded and continuous',()=>{assert.ok(Math.abs(run(player,{night:.5})-.565)<1e-12);assert.equal(run(player,{night:2}),.68);assert.equal(run(player,{night:-1}),.45);assert.equal(run(player,{night:NaN}),.45)});
test('outside cover, reveal and death remain opaque; no other map changed',()=>{for(const key of ['live','covered','hidden']){const before=player[key];player[key]=false;assert.equal(run(player),1);player[key]=before;}assert.equal(run(player,{readable:false}),1)});
test('authoritative stealth label and rendering visibility gate intact',()=>{assert.ok(source.includes('function stealthVisual(h){const cover=inCover(h);return window.ClassicCombatReadability.concealment({sameTeam:h.team===side,inCover:cover,hidden:hidden(h,cover),alive:alive(h)})}'));assert.ok(actorLine.includes('h.team!==side&&!visibleTarget(h))continue'));assert.ok(source.includes("stealthTag.dataset.state=v.alpha<1?'concealed':'revealed'"));});
