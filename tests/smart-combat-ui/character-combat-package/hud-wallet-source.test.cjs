const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),{test}=require('node:test');
const arena=path.join(process.env.QA_REPO_ROOT||path.resolve(__dirname,'../../..'),'arena'),hud=fs.readFileSync(path.join(arena,'classic-hud.js'),'utf8'),index=fs.readFileSync(path.join(arena,'index.html'),'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),oldLine="    put('lcGold',Math.round(shownGold));",nextLine="    put('lcGold',Math.round(player.gold));",oldHud=hud.replace(nextLine,oldLine);
function span(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j);}
const goldSource=span(index,'function goldReadout(){','function drawLoot(){');
function setup(source){const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',style:{}});return nodes.get(id);},context=vm.createContext({player:{gold:0,lv:5},shownGold:0,goldTime:0,time:0,score:[0,0],$:node,el:node,put:(id,v)=>node(id).textContent=String(v)});const block=span(source,"    put('lcGold',","put('lcBlue',");
 vm.runInContext(goldSource+'\n function tick(){'+block+'}',context);
 return {ctx:context,tick:()=>vm.runInContext('tick()',context),legacy:()=>vm.runInContext('goldReadout()',context),wallet:()=>node('lcGold'),oldWallet:()=>node('herostat')};}
test('exact 60ab source and hashed index; no economy or gain animation authority modification',()=>{assert.equal(sha(oldHud),'e3a8f97494636762043d5ab7b298dcd3c505170cd96c4a7f706fdfd896d48b05');assert.equal(sha(index),'603b7b094aac3604b82b95e3ecf00d7d4e2ea3e9e49a331cf02ccafdfbf8febe');assert.equal(hud.replace(nextLine,oldLine),oldHud);assert.ok(hud.includes("player.gold-shownGold>.4?'0 0 8px #ffe376':''"));assert.ok(hud.includes("player.gold-shownGold>.4?'#fff6b9':''"));assert.match(goldSource,/shownGold=player.gold<shownGold\?player.gold:player.gold-\(player.gold-shownGold\)\*Math.exp/);});
test('authoritative wallet on existing HUD refresh with legitimate-shaped gain/spend values while legacy gain still animates',()=>{const s=setup(hud),old=setup(oldHud);
 for(const a of [s,old]){a.ctx.player.gold=184;a.ctx.shownGold=48;a.tick();}
 assert.equal(old.wallet().textContent,'48');assert.equal(s.wallet().textContent,'184');assert.equal(s.wallet().style.color,old.wallet().style.color);assert.equal(s.wallet().style.textShadow,old.wallet().style.textShadow);assert.equal(s.wallet().style.color,'#fff6b9');
 for(const a of [s,old]){a.ctx.time=.1;a.legacy();a.tick();}
 assert.equal(s.oldWallet().textContent,old.oldWallet().textContent);assert.equal(s.ctx.shownGold,old.ctx.shownGold);assert.ok(s.ctx.shownGold<184);assert.equal(s.wallet().textContent,'184');
 for(const a of [s,old]){a.ctx.player.gold=19;a.tick();}
 assert.equal(s.wallet().textContent,'19');assert.notEqual(old.wallet().textContent,'19');assert.equal(s.wallet().style.textShadow,'');assert.equal(s.ctx.player.gold,19);
 for(const a of [s,old]){a.ctx.time=.2;a.legacy();a.tick();}
 assert.equal(s.oldWallet().textContent,old.oldWallet().textContent);assert.equal(s.ctx.shownGold,19);assert.equal(s.wallet().textContent,'19');assert.equal(old.wallet().textContent,'19');
});
