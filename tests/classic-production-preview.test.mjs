import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {premiumCombatFlag} from '../arena/premium-combat-profile.mjs';
const html=fs.readFileSync(new URL('../arena/index.html',import.meta.url),'utf8');
const script=html.match(/<script>(\(\(\)=>\{const u=new URL\(location.href\),features=[\s\S]*?)<\/script>/)?.[1];
assert.ok(script);
function expand(query){let url;vm.runInNewContext(script,{URL,location:{href:'https://example.test/arena/?'+query},history:{state:null,replaceState(_a,_b,u){url=u}}});return url.searchParams;}
const features=['premiumCombat','premiumCharacters','premiumArchitecture','premiumArchitectureDetail','sakuraGroundAccents','livingNightPalette','mineralOutcrops','mineralGlow','livingNightWest','livingCombatScars','smartCombatUI','smartCombatAim','minionLit','minionTexture','farview','stableFog','natureVertexUpload','bridgeAssembly','companionByteCache','companionParsedCache','maykReachGuard','livingShrinePilot','livingShrineVisual','premiumSolarGround'];
test('actual early HTML boot expands a single production profile with required world dependencies',()=>{const p=expand('productionPreview=1');for(const k of features)assert.equal(p.get(k),'1',k);assert.equal(p.get('livingNightCover'),'2');assert.equal(p.get('nature2'),'1');assert.equal(p.get('integratedNature'),'F');assert.equal(p.get('natureComposition'),'1');assert.ok(premiumCombatFlag(p,'premiumSakuraBlade'));assert.ok(premiumCombatFlag(p,'premiumLiveHeal'));assert.equal(p.has('premiumArchitectureQA'),false);assert.equal(p.has('premiumOniWaveQA'),false)});
test('stock defaults remain unchanged and explicit opt-outs are preserved',()=>{const stock=expand('');for(const k of features)assert.equal(stock.has(k),false,k);const p=expand('productionPreview=1&premiumCombat=0&livingCombatScars=0&premiumArchitecture=0&nature2=0&hero=5');assert.equal(p.get('premiumCombat'),'0');assert.equal(p.get('livingCombatScars'),'0');assert.equal(p.get('premiumArchitecture'),'0');assert.equal(p.get('nature2'),'0');assert.equal(p.get('hero'),'5');assert.equal(premiumCombatFlag(p,'premiumSakuraBlade'),false)});

test('explicit Buran cache opt-out is preserved',()=>{const p=expand('productionPreview=1&companionByteCache=0&companionParsedCache=0');assert.equal(p.get('companionByteCache'),'0');assert.equal(p.get('companionParsedCache'),'0')});

test('production polish flags remain opt-out and QA instrumentation is never enabled',()=>{const p=expand('productionPreview=1&maykReachGuard=0&livingShrinePilot=0&livingShrineVisual=0&premiumSolarGround=0');for(const k of ['maykReachGuard','livingShrinePilot','livingShrineVisual','premiumSolarGround'])assert.equal(p.get(k),'0',k);assert.equal(p.has('maykReachGuardQA'),false)});

test('the textured minion package has its exact mobile lighting prerequisites and no held recolor',()=>{
 const p=expand('productionPreview=1');
 for(const k of ['minionLit','minionTexture','farview','stableFog'])assert.equal(p.get(k),'1',k);
 assert.equal(p.get('minionNeutralPigment'),'0');assert.equal(p.has('minionIvory'),false);
 const stock=expand('');for(const k of ['minionLit','minionTexture','farview','stableFog','minionNeutralPigment'])assert.equal(stock.has(k),false,k);
 const off=expand('productionPreview=1&minionLit=0&farview=0&stableFog=0&minionTexture=0&minionNeutralPigment=1');
 for(const k of ['minionLit','farview','stableFog','minionTexture'])assert.equal(off.get(k),'0',k);
 assert.equal(off.get('minionNeutralPigment'),'1');
});

const release190Flags=['productionPreview','nextControls','phase3','phase4','phase5','shoalSurface','kickoffWallClock','terrainLocalCache','oniCoverAlpha','oniPerimeterContrast','towerRubbleLit','premiumSakuraBlade'];
test('single 190 URL enables the exact combined tested profile and version',()=>{
 const p=expand('v=190');
 for(const k of release190Flags)assert.equal(p.get(k),'1',k);
 for(const k of features)assert.equal(p.get(k),'1',k);
 assert.equal(p.get('minionNeutralPigment'),'0');
 for(const k of ['westBridgeLampPilot','heroLampPilot','minionIvory','premiumLiveSlow','premiumArchitectureQA','lightingAudit','framebench'])assert.equal(p.has(k),false,k);
 const release=html.match(/const CLASSIC_RELEASE=([^;]+);/)?.[1];assert.ok(release);
 assert.equal(vm.runInNewContext(release,{URLSearchParams,location:{search:'?v=190'}}),'190');
 assert.equal(vm.runInNewContext(release,{URLSearchParams,location:{search:'?v=181.1'}}),'181.1');
});
test('version 190 keeps explicit diagnostic opt-outs; old productionPreview and stable profiles do not implicitly enable it',()=>{
 const off=expand('v=190&phase5=0&towerRubbleLit=0&nextControls=0');
 for(const k of ['phase5','towerRubbleLit','nextControls'])assert.equal(off.get(k),'0',k);
 const disabled=expand('v=190&productionPreview=0');
 assert.equal(disabled.has('phase5'),false);assert.equal(disabled.has('towerRubbleLit'),false);
 const old=expand('productionPreview=1');assert.equal(old.has('phase5'),false);assert.equal(old.has('towerRubbleLit'),false);
 const stable=expand('v=181.1');for(const k of release190Flags)assert.equal(stable.has(k),false,k);
});

