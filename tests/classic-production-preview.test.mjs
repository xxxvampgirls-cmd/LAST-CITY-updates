import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {premiumCombatFlag} from '../arena/premium-combat-profile.mjs';
const html=fs.readFileSync(new URL('../arena/index.html',import.meta.url),'utf8');
const script=html.match(/<script>(\(\(\)=>\{const u=new URL\(location.href\),features=[\s\S]*?)<\/script>/)?.[1];
assert.ok(script);
function expand(query){let url;vm.runInNewContext(script,{URL,location:{href:'https://example.test/arena/?'+query},history:{state:null,replaceState(_a,_b,u){url=u}}});return url.searchParams;}
const features=['premiumCombat','premiumCharacters','premiumArchitecture','premiumArchitectureDetail','sakuraGroundAccents','livingNightPalette','mineralOutcrops','mineralGlow','livingNightWest','livingCombatScars','smartCombatUI','smartCombatAim','minionLit','minionTexture','farview','stableFog','natureVertexUpload','bridgeAssembly','companionByteCache','companionParsedCache','maykReachGuard','livingShrinePilot','livingShrineVisual','premiumSolarGround'];
test('actual early HTML boot expands a single production profile with required world dependencies',()=>{const p=expand('productionPreview=1');for(const k of features)assert.equal(p.get(k),'1',k);assert.equal(p.get('livingNightCover'),'2');assert.equal(p.get('nature2'),'1');assert.equal(p.get('integratedNature'),'F');assert.equal(p.get('natureComposition'),'1');assert.ok(premiumCombatFlag(p,'premiumSakuraBlade'));assert.ok(premiumCombatFlag(p,'premiumLiveHeal'));assert.equal(p.has('premiumArchitectureQA'),false);assert.equal(p.has('premiumOniWaveQA'),false)});
test('explicit legacy diagnostic profile and individual opt-outs are preserved',()=>{const stock=expand('productionPreview=0');for(const k of features)assert.equal(stock.has(k),false,k);const p=expand('productionPreview=1&premiumCombat=0&livingCombatScars=0&premiumArchitecture=0&nature2=0&hero=5');assert.equal(p.get('premiumCombat'),'0');assert.equal(p.get('livingCombatScars'),'0');assert.equal(p.get('premiumArchitecture'),'0');assert.equal(p.get('nature2'),'0');assert.equal(p.get('hero'),'5');assert.equal(premiumCombatFlag(p,'premiumSakuraBlade'),false)});

test('explicit Buran cache opt-out is preserved',()=>{const p=expand('productionPreview=1&companionByteCache=0&companionParsedCache=0');assert.equal(p.get('companionByteCache'),'0');assert.equal(p.get('companionParsedCache'),'0')});

test('production polish flags remain opt-out and QA instrumentation is never enabled',()=>{const p=expand('productionPreview=1&maykReachGuard=0&livingShrinePilot=0&livingShrineVisual=0&premiumSolarGround=0');for(const k of ['maykReachGuard','livingShrinePilot','livingShrineVisual','premiumSolarGround'])assert.equal(p.get(k),'0',k);assert.equal(p.has('maykReachGuardQA'),false)});

test('the textured minion package has its exact mobile lighting prerequisites and no held recolor',()=>{
 const p=expand('productionPreview=1');
 for(const k of ['minionLit','minionTexture','farview','stableFog'])assert.equal(p.get(k),'1',k);
 assert.equal(p.get('minionNeutralPigment'),'0');assert.equal(p.has('minionIvory'),false);
 const stock=expand('productionPreview=0');for(const k of ['minionLit','minionTexture','farview','stableFog','minionNeutralPigment'])assert.equal(stock.has(k),false,k);
 const off=expand('productionPreview=1&minionLit=0&farview=0&stableFog=0&minionTexture=0&minionNeutralPigment=1');
 for(const k of ['minionLit','farview','stableFog','minionTexture'])assert.equal(off.get(k),'0',k);
 assert.equal(off.get('minionNeutralPigment'),'1');
});

const release190Flags=['productionPreview','nextControls','phase3','phase4','phase5','shoalSurface','kickoffWallClock','terrainLocalCache','oniCoverAlpha','oniPerimeterContrast','towerRubbleLit','premiumSakuraBlade'];
test('ordinary 190.0 link defaults to the exact combined tested profile without manual parameters',()=>{
 const p=expand('');
 for(const k of release190Flags)assert.equal(p.get(k),'1',k);
 for(const k of features)assert.equal(p.get(k),'1',k);
 assert.equal(p.get('minionNeutralPigment'),'0');
 for(const k of ['westBridgeLampPilot','heroLampPilot','minionIvory','premiumLiveSlow','premiumArchitectureQA','lightingAudit','framebench','v'])assert.equal(p.has(k),false,k);
 const release=html.match(/const CLASSIC_RELEASE='(\d+\.\d+)'/)?.[1];assert.equal(release,'190.0');
});
test('190.0 default profile has explicit diagnostic opt-outs, while old test URLs still activate all accepted features',()=>{
 const off=expand('phase5=0&towerRubbleLit=0&nextControls=0');
 for(const k of ['phase5','towerRubbleLit','nextControls'])assert.equal(off.get(k),'0',k);
 const disabled=expand('productionPreview=0');
 for(const k of release190Flags.filter(k=>k!=='productionPreview'))assert.equal(disabled.has(k),false,k);
 const old=expand('productionPreview=1');for(const k of release190Flags)assert.equal(old.get(k),'1',k);
 const alias=expand('v=190');for(const k of release190Flags)assert.equal(alias.get(k),'1',k);
});

test('portrait quick-buy uses the live compact HUD solver and clears measured camera/pet overlaps',()=>{
 const source=html.slice(html.indexOf('function compactBranchPosition('),html.indexOf('// Responsive alternative uses the same four choices'));
 const placement=html.slice(html.indexOf('function layoutPortraitQuickOffer('),html.indexOf('function watchPortraitQuickOffer('));
 assert.ok(source.includes('function compactBranchPosition')&&placement.includes('compactBranchPosition'));
 const rect=(x,y,width,height)=>({left:x,top:y,right:x+width,bottom:y+height,width,height});
 const cases=[{w:320,h:568,status:rect(164,127,148,92.3125),pet:rect(164,282.84375,148,38),camera:rect(8,160,120,62),height:59.28125},{w:390,h:720,status:rect(198,127,184,92),pet:rect(234,380,148,48),camera:rect(8,160,120,62),height:78}];
 for(const x of cases){
  const style={removeProperty(k){delete this[k]}};const element=(r)=>({hidden:false,getClientRects:()=>[r],getBoundingClientRect:()=>r});
  const status=element(x.status),pet=element(x.pet),camera=element(x.camera),button={...element(rect(x.status.right-112,x.status.bottom+8,112,x.height)),style};
  const all={'#lcStatus':[status],'#petBattleHud':[pet],'#cameraControls':[camera]};
  const context={innerWidth:x.w,innerHeight:x.h,matchMedia:()=>({matches:true}),$:id=>id==='lcStatus'?status:button,document:{querySelectorAll:s=>all[s]??[]}};
  vm.runInNewContext(source+placement+';layoutPortraitQuickOffer()',context);
  const left=x.status.left+parseFloat(style.left),top=x.status.top+parseFloat(style.top);const a=rect(left,top,112,x.height);
  assert.ok(a.left>=0&&a.top>=0&&a.right<=x.w&&a.bottom<=x.h);
  for(const b of [x.status,x.pet,x.camera])assert.ok(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom,JSON.stringify({a,b}));
  context.matchMedia=()=>({matches:false});vm.runInNewContext('layoutPortraitQuickOffer()',context);assert.equal(style.left,undefined);assert.equal(style.right,undefined);assert.equal(style.top,undefined);
 }
});
