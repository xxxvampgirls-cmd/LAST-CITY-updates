import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {premiumCombatFlag,next6SakuraFlag} from '../arena/premium-combat-profile.mjs';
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

test('portrait quick buy is a reserved in-flow status row, not absolute overlays',()=>{const a=html.indexOf('@media(orientation:portrait){body.inmatch #stage #lcStatus #classicQuickOffer{position:static');assert.ok(a>=0);const css=html.slice(a,html.indexOf('</style>',a));assert.match(css,/right:auto;top:auto/);assert.match(css,/width:156px/);assert.match(css,/lc-quick-offer-stats\{grid-column:1\/-1;grid-row:3\}/);assert.equal(html.includes('function layoutPortraitQuickOffer'),false);});

test('prospective NEXT6 defaults are active without manual flags',()=>{
 const p=expand('');
 assert.equal(p.get('edgeApron'),'1');
 for(const k of ['jungleDebrisPool','jungleDebrisContact'])assert.equal(p.get(k),'1',k);
 for(const k of ['edgeApronQA','jungleDebrisPoolQA','oniImpactPigment'])assert.equal(p.has(k),false,k);
});
test('perimeter default is reversible and does not change stock diagnostic profile',()=>{
 assert.equal(expand('edgeApron=0').get('edgeApron'),'0');
 assert.equal(expand('productionPreview=0').has('edgeApron'),false);
 assert.equal(expand('productionPreview=0&edgeApron=1').get('edgeApron'),'1');
});
test('default perimeter with explicit remaining NEXT6 probes is exactly the previously exercised combined query',()=>{
 const profile=expand('');
 const explicit=expand('jungleDebrisPool=1&jungleDebrisContact=1&edgeApron=1');
 assert.deepEqual([...profile.entries()].sort(),[...explicit.entries()].sort());
});


test('NEXT6 scope is Sakura only and fails closed for unknown map or explicit opt-out',()=>{
 const flags=['jungleDebrisPool','jungleDebrisContact'];
 const on=expand('');
 for(const k of flags){assert.equal(next6SakuraFlag(on,k,0),true,k);for(const i of [1,2,3,null,undefined,'0'])assert.equal(next6SakuraFlag(on,k,i),false,k);
  assert.equal(next6SakuraFlag(expand(k+'=0'),k,0),false,k);assert.equal(next6SakuraFlag(expand('productionPreview=0'),k,0),false,k);}
 assert.equal(next6SakuraFlag(on,'framebench',0),false);
 const engine=fs.readFileSync(new URL('../arena/babylon-engine.mjs',import.meta.url),'utf8');
 assert.ok(engine.includes("next6SakuraFlag(settings,'jungleDebrisPool',w.index)"));
 assert.ok(engine.includes("next6SakuraFlag(settings,'jungleDebrisContact',w.index)"));
 assert.equal(on.has("oniImpactPigment"),false);assert.equal(expand("oniImpactPigment=1").get("oniImpactPigment"),"1");
});

test('prospective exact-profile static terrain is selected by the ordinary entry, never forced when explicitly off',()=>{
 assert.equal(expand('').get('terrainPrebake'),'1');
 assert.equal(expand('terrainPrebake=0').get('terrainPrebake'),'0');
 assert.equal(expand('productionPreview=0').has('terrainPrebake'),false);
 for(const k of ['terrainPrebakeCapture','groundTilesEarly','groundTilesAudit','oniImpactPigment','native'])assert.equal(expand('').has(k),false,k);
});
