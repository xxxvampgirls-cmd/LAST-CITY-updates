import {makeTerrainEdgeApron} from './terrain-edge-apron.mjs?v=1';
import {livingMineralLevel} from './living-night-palette.mjs?v=1';
import {buildMineralOutcrop,mineralGlowPixels,mineralGlowLevel,createMineralGlowVertexData} from './mineral-outcrop.mjs?v=living-night1';
import {planArchitectureUV,createArchitectureSurface,applyArchitectureUV} from './premium-architecture.mjs?v=aged1';
import {copyStaticVertexData} from './vertex-data-safe.mjs';
import {captureMirrorRuinContact} from './mirror-contact-audit.mjs';
import {ordinaryShrineSite,ordinaryShrineMatrix,buildOrdinaryShrinePair,captureOrdinaryShrineGround} from './ordinary-shrine-ground.mjs';
import {prepareBridgeAssembly,bridgeAssemblyFrame} from './bridge-assembly.mjs';
import {selectWestBridgeLamp} from './west-bridge-lamp.mjs?v=1';
import {createOutletVertexData,ensureOutletMesh} from './outlet-body-fix.mjs?v=2';
import {auditOutletNative} from './outlet-native-consistency.mjs?v=1';
import {prepareShrineRoofGlow} from './shrine-roof-glow.mjs';
import {prepareOutletAtCreation,sameAuthoredMatrices} from './outlet-production.mjs?v=1';
import {buildPrecinctRuin} from './precinct-ruin.mjs';
import {buildLegacyRuin,captureLegacyRuin} from './mirror-legacy-ruin.mjs';
import {ruinContactSite as legacyRuinSite,ruinContactMatrix as legacyRuinMatrix} from './mirror-support-piers.mjs';
import {paintBridgePrecinct} from './bridge-precinct-runtime.mjs';
import {isRuinContactSite,ruinContactSite,ruinContactMatrix} from './support-piers.mjs';
import {foundationMaterialUV} from './architecture-foundation-material.mjs';
import {toggleNativeFallWall} from './fall-wall-repair.mjs';
import {buildLanternTorou} from './lantern-torou.mjs';
import {planOrdinaryLanternDedup} from './lantern-duplicate-gate.mjs';
import {applyGarden1100} from './garden-1100-runtime.mjs';
import {createSeparatedThinGeometry,syncSeparatedThinGeometry} from './separate-thin-geometry.mjs';
import {selectDistantInstances,compactDistantGeometry} from './third-world-distance.mjs';
import {paintCleanSakuraCrests} from './classic-premium-terrain.mjs?v=1';
import {refine044Architecture} from './architect-pr222-revise/refine-044-architecture.mjs';
import {planArchitectureGroundSite044} from './architecture-ground-composition-044.mjs';
import {auditArchitectureMesh,validateModularArchitecture,inspectBabylonModularArchitecture} from './codex-222-import-qa.mjs';
import {createWesternShrine,createWesternRuin,WEST_ARCHITECTURE} from './architect-western-precinct.mjs';
import {planWesternPrecinctGarden,paintWesternPrecinctGarden} from './western-precinct-garden.mjs';
import {isFadeTree,thirdEyeChanged,thirdTreeOccludes} from './third-tree-occlusion.mjs';
import {buildTreeCoverage,thirdTreeCoverageStable} from './third-tree-coverage.mjs';
import {createShrinePrecinct,WEST_SHRINE} from './architect-west-shrine.mjs';
import {createNativeTerrainHeight} from './natural-world-final-structural-probe.mjs';
import {planShrineEntryPrecinct,paintShrineEntryPrecinct} from './shrine-entry-precinct.mjs';
import {RUIN_REFERENCE,ruinReferencePlan,createRuinReference} from './architecture-terrain-reference.mjs?v=1';
import {planTreeGroundIntegration} from './tree-ground-integration.mjs?v=1';
import {paintTreeGroundContacts,paintArchitectureContact} from './terrain-ground-contact-paint.mjs?v=1';
import {fitTreeRootContact} from './tree-root-contact.mjs?v=1';
import {captureArchitectureTerrain} from './architecture-terrain-audit-runtime.mjs?v=1';
import {lampPanelMatrix,appendVisibleLampMatrices,quarryPoolEntries} from './quarry-light-kit.mjs?v=1';
import {installSmartGround,smartGroundBackend} from './smart-ground-detail.mjs?v=1';
import {installSmartGround as installGardenGround} from './smart-ground-detail-garden.mjs?v=1';
import {paintQuarryTerrace,quarryLandmarkPlan} from './quarry-landmark-kit.mjs?v=1';
import {registerQuarryKit,paintQuarryApron} from './quarry-world-kit.mjs?v=1';
import {buildFocalField,woodDeckArt,reedSilhouette,paintFocalBridgeGround} from './focal-bridge-art.mjs?v=1';
import {installFocalRiverShader} from './focal-river-shader.mjs?v=1';
import {paintNaturalRiverbed,selectNaturalShorePoint,riverbedProfile} from './riverbank-natural-v1.1.mjs?v=1';
import {correctBridgeSideNormals} from './bridge-normal-audit.mjs?v=1';
import {installSmartRiverShader,smartShorePoint} from './smart-river-shader-v1.1.mjs?v=1';
import {shoreMotifVariation} from './shore-motif-variation.mjs?v=1';
import {riverPigmentPixels,paintRiverbed} from './river-surface-art.mjs?v=1';
import {DRONE_CANOPY_ASSETS,chooseDroneFocus,chooseDroneCanopy} from './classic-drone-canopy.mjs?v=1';
import {energyQuarryOn,energyQuarryAnchors} from './classic-energy-quarry.mjs?v=1';
import {livingCampEntrance} from './classic-living-camps.mjs?v=sakura-world1';
import {reactorOn,reactorAnchors} from './classic-plasma-reactor.mjs?v=1';
import {foundryOn,foundryAnchors} from './classic-cyberwolf-foundry.mjs?v=1';
import {scarabRuinsOn,scarabRuinAnchors} from './classic-scarab-ruins.mjs?v=1';
import { battlegroundBridge } from './classic-battleground.mjs?v=1';
import { makeValley, paintValley, shorelineRiverGeometry } from './classic-terrain.mjs?v=sakura-river-depth1-nature3';

import {codex228HouseGuard} from "./codex228-house-guard.mjs";
// Only existing Classic asset paths. Reuse the original vertex pigments and static geometry.
const KIT={
  castle:'Buildings/Temple2',shrine:'Buildings/Temple1',house:'Buildings/House1',merchant:'Buildings/House2',inn:'Buildings/House3',villa:'Buildings/House4',forge:'Buildings/Forge1',
  ruin:'Ruins/Temple1_Ruin',gate:'Walls/Gate',wall:'Walls/StoneWall',
  sakura:'Trees/Sakura1',maple:'Trees/Maple1',pine:'Trees/Pine1',bamboo:'Trees/Bamboo1',
  bush:'Flora/Bush1',grass:'Flora/Grass1',flower:'Flora/Flower1',
  lantern:'Props/Lantern',bridge:'Paths/StoneBridge',fall:'Water/Falls',
  peak:'Stone/Peak1',crag:'Stone/Crag1',jade:'Resources/Jade',amethyst:'Resources/Amethyst'
};
const WIND=new Set(['sakura','maple','pine','bamboo','bush','flower','grass']);
const TAU=Math.PI*2, sq=x=>x*x;
const seedGen=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);


// Visual-only stone fragments, sampled from authoritative collapse time. The
// water UV offset is -0.086 t with 12 repeats over S+150 world units. Advect in
// the same positive stream direction and at its speed; never alter pathing.
export function makeBridgeDebrisPieces(bridge,valley){
  if(!Number.isFinite(bridge?.closedAt))return [];
  const r=seedGen((Math.floor(bridge.closedAt*60)^Math.imul(bridge.id+1,73471))>>>0),center=(bridge.x+bridge.y)*.5;
  return Array.from({length:12},(_,i)=>{
    const t=center-23+46*(i+.5)/12,side=(r()-.5)*34,origin=valley.stream(t);
    return {start:bridge.closedAt,t,side,phase:r()*TAU,drop:.58+r()*.28,
      height:Math.max(10.5,valley.height(origin.x+side,origin.y-side))+1.4+r()*1.8,
      drift:.86+r()*.28,size:9+r()*6,thickness:3+r()*2,life:10.5+r()*2};
  });
}
export function sampleBridgeDebris(p,now,valley){
  const age=now-p.start;
  if(age<0||age>=p.life)return null;
  const falling=age<p.drop,progress=Math.min(1,age/p.drop),driftAge=Math.max(0,age-p.drop);
  const speed=.086*(valley.S+150)/12;
  const t=p.t+progress*(3+Math.cos(p.phase)*2)+driftAge*speed*p.drift;
  if(t>valley.S+65)return null;
  const side=p.side+Math.sin(driftAge*2.1+p.phase)*Math.min(2.5,driftAge),pos=valley.stream(t);
  // Contact the actual river plane (-.85), with the irregular stone's lower
  // edge slightly submerged instead of floating above the cleared riverbed.
  const floatY=-.85+p.thickness*.39;
  const waterY=floatY+.18*Math.sin(driftAge*4.1+p.phase)*Math.min(1,driftAge*3);
  const y=falling?p.height+(floatY-p.height)*progress*progress:waterY;
  return {x:pos.x+side,y,z:pos.y-side,t,falling,yaw:p.phase+age*(falling?2.7:.55),
    pitch:(falling?.78*(1-progress):.10)*Math.sin(p.phase+age*5),roll:(falling?.58*(1-progress):.08)*Math.cos(p.phase+age*4),
    scale:Math.min(1,(p.life-age)/1.5)};
}


// One small coalesced burst per observed HP decrease. The phase and HP belong
// to the simulation; rendering cannot damage a bridge or create a collision.
function makeBridgeChipPieces(b,now,count,valley){
  const r=seedGen((Math.floor(now*60)^Math.imul(b.id+1,81731)^Math.floor(b.hp*17))>>>0);
  return Array.from({length:count},(_,i)=>{
    // The red rails sit along both edges of the deck (local lateral ±39).
    const edge=(Math.floor(b.hp/9)+i)%2?1:-1,l=(r()-.5)*33;
    const x=b.x+l*b.c+edge*39*b.s,z=b.y+l*b.s-edge*39*b.c;
    const t=(x+z)*.5,origin=valley.stream(t),side=Math.max(-20,Math.min(20,x-origin.x));
    return {start:now,t,side,phase:r()*TAU,drop:.52+r()*.24,
      height:Math.max(8,valley.height(x,z))+13+r()*4,
      drift:.86+r()*.28,size:8+r()*5,thickness:2.5+r()*2,life:9+r()*2.5};
  });
}
export function advanceBridgeDebris(q,b,now,valley){
  const pieces=q.fragments??=([]);
  // Compact the bounded active set in place. Camera changes only affect
  // drawing; they cannot re-create an observed damage burst.
  let n=0;for(const piece of pieces)if(now-piece.start<piece.life)pieces[n++]=piece;pieces.length=n;
  const previous=q.observedHP??b.max;
  if((b.phase==='open'||b.phase==='closing')&&b.hp<previous){
    const count=Math.min(3,Math.max(1,Math.ceil((previous-b.hp)/(b.max*.1))));
    const chips=makeBridgeChipPieces(b,now,count,valley);
    while(pieces.length+count>12)pieces.shift();
    pieces.push(...chips);
  }
  q.observedHP=b.hp;
  if(Number.isFinite(b.closedAt)&&q.lastCollapse!==b.closedAt){
    q.lastCollapse=b.closedAt;
    if(now-b.closedAt<13){
      // Preserve recently falling chips while appending the separate collapse.
      pieces.push(...makeBridgeDebrisPieces(b,valley));
    }
  }
  return pieces;
}
export function bridgeWearLevel(b){
  return Math.max(0,Math.min(10,Math.ceil((1-b.hp/b.max)*10-1e-6)));
}
// battlegroundBridge authors each rail beam as 10 triangles after its
// 704 continuous deck/edge triangles. Remove WHOLE beam groups, alternating
// edges, center outward. The deck index range is never touched while passable.
const BRIDGE_DECK_TRIANGLES=704;
const BRIDGE_RAIL_ORDER=[13,51,18,46,14,52,19,47,12,50,17,45,11,49,16,44,8,56,23,41];
export function bridgeWearRailGroups(level){return BRIDGE_RAIL_ORDER.slice(0,Math.max(0,Math.min(20,level*2)));}

function nextRiver5(){
 const q=new URLSearchParams(globalThis.location?.search);
 return ['productionPreview','nextControls','phase3','phase4','phase5'].every(k=>q.get(k)==='1');
}
function layoutWorld(w,valley,library,settings) {
  const scarabMarks=new Set(scarabRuinAnchors(w).values());
  const ruins=new Set(scarabRuinsOn(w,settings)?scarabMarks:[]);
  const foundryMarks=foundryAnchors(w,scarabMarks);
  if(foundryOn(w,settings))for(const anchor of foundryMarks.values())ruins.add(anchor);
  if(reactorOn(w,settings))for(const anchor of reactorAnchors(w,new Set([...scarabMarks,...foundryMarks.values()])).values())ruins.add(anchor);
  const quarryMarks=new Set(energyQuarryOn(w,settings)?energyQuarryAnchors(w,ruins,livingCampEntrance).values():[]);
  const S=w.size,items=[],rand=seedGen(7223+w.index),art=valley.battleground;
  function put(asset,x,y,r,height,angle=0,opt={}){
    items.push({asset,x,y,r,height,angle,seed:x*.4+y*.25,...opt});
  }
  const clear=(x,y,r)=>!w.rocks.some(z=>sq(x-z.x)+sq(y-z.y)<sq(z.r+r))&&
    ![...w.camps,...w.bosses,...(w.towers||[]),...w.bases].some(z=>sq(x-z.x)+sq(y-z.y)<sq(r+({camp:46,tower:44,base:111})[z.kind]||96));

  // A castle precinct is on the unplayable side of each base. The keep and its wings
  // leave the three entrances to the arena clear. The defensive units are separate.
  for(let team=0;team<2;team++){
    const rot=team?Math.PI:0,lim=S*.1;
    function mirror(asset,x,y,r,h,a=0,opt){
      put(asset,team?S-x:x,team?y:S-y,r,h,rot+a,opt);
    }
    mirror('castle',-45,-45,98,212,-Math.PI/4);
    mirror('shrine',lim,-40,69,123,Math.PI);
    mirror('shrine',-40,lim,69,123,Math.PI/2);
    for(let i=0;i<8;i++){
      const t=lim+131+i*91;
      const district=['house','forge','merchant','villa','inn','house','merchant','inn'];
      mirror(district[i],t,-66-16*(i%2),34+i%3*4,54+i%3*9,Math.PI+i%2*.22);
      mirror(district[7-i],-64-14*(i%3),t,34+i%3*4,58+i%2*14,Math.PI/2-i%2*.2);
      mirror('wall',t,-1,35,18,0);
      mirror('wall',-1,t,35,18,Math.PI/2);
    }
    for(const d of [56,lim+78,lim+178,lim+267,lim+363]){
      const h=d===56?84:55;
      mirror(d>lim?'pine':'maple',d,-95,32,h,1,{base:-5});
      mirror(d>lim?'sakura':'maple',-95,d,32,h,-1,{base:-5});
    }
    if(art?.coverage(team?S-165:165,team?165:S-165)>.7){
      // Terrace gardens wrap the two unplayable shoulders of the keeps without
      // filling their exits. The blue garden blossoms; the red uses slate and maple.
      for(const j of [0,1,2]){
        const deep=9+j*4,along=142+j*44;
        mirror(team?'maple':'sakura',deep,along,22+3*j,43+5*j,.7*j,{base:8});
        mirror(team?'maple':'sakura',along,deep,22+3*j,42+4*j,-.7*j,{base:8});
        if(j!==1){
          mirror('crag',deep+3,along+19,12,13,.55*j);
          mirror('crag',along+19,deep+3,12,13,-.55*j);
        }
      }
    }
    // Perimeter planting only on unplayable shoulders: every new footprint
    // stays outside Classic's x/y>20 movement limits. Same original GLB batches.
    if(w.index===0&&art?.coverage(team?S-165:165,team?165:S-165)>.7){
      for(const d of [108,226]){
        mirror('lantern',8,d,6,23);mirror('lantern',d,8,6,23);
        mirror('flower',9,d+13,6,8);mirror('flower',d+13,9,6,8);
      }
      mirror(team?'maple':'sakura',-24,196,22,52,0,{base:-3});
      mirror(team?'maple':'sakura',196,-24,22,52,Math.PI/2,{base:-3});
      mirror('crag',6,166,7,11);mirror('crag',166,6,7,11);
    }
    if(w.rocks.some(o=>o.zone)){
      for(const k of [0,1]){
        const x=k?lim*.72:49,y=k?49:lim*.72;
        mirror('gate',x,y,35,63,k?Math.PI:Math.PI/2);
        mirror(team?'pine':'sakura',x+36,y+36,25,58,k);
      }
    }else mirror('gate',lim*.42,lim*.42,50,78,-Math.PI/4);
    for(const s of [-1,1]){
      const x=lim*.42+s*49,y=lim*.42-s*49;
      mirror(team&&art?'maple':'sakura',x,y,32,61,s*.45);
      mirror('lantern',x+16,y+16,8,27);
    }
  }

  // Match every solid object to the same collision site used by the simulation.
  for(let i=0;i<w.rocks.length;i++) {
    const z=w.rocks[i],s=2*(i%2)-1,r=z.r,angle=(i%2)*Math.PI;
    const place=(name,wid,h,a=0)=>put(name,z.x,z.y,r*wid,r*h,angle+a);
    const before=items.length;
    if(z.zone){
      const pair=i>>1,west=i%2===0;
      let [core,canopy,accent]=({
        blossom:west?['crag','sakura','maple']:['crag','pine','maple'],
        bamboo:['bamboo','bamboo',west?'pine':'sakura'],
        ruins:[pair%3?'ruin':'shrine','maple','pine'],
        canyon:['crag','crag',west?'pine':'maple'],
        shrine:[pair%3?'pine':'shrine','pine',west?'sakura':'bamboo']
      })[z.zone];
      const bi=art?.coverage(z.x,z.y)>.13?art.theme(z.x,z.y):0;
      if(bi<-.13&&['blossom','shrine','ruins'].includes(z.zone)){canopy='sakura';accent=z.zone==='ruins'?'pine':'bamboo'}
      if(bi>.13&&['blossom','shrine','ruins','bamboo'].includes(z.zone)){canopy='maple';accent='pine'}
      const built=core==='shrine'||core==='ruin',cliff=z.zone==='canyon';
      place(core,built?.89:1,cliff?2.48:built?2.1:1.62,pair*.65);
      if(art?.coverage(z.x,z.y)>.5&&core==='crag'){
        // A folded stone shoulder on the same solid footprint: the high crest is
        // broken into ledges rather than making a round pile of boulders.
        for(let u=0;u<3;u++){
          const a=angle+pair*.65-.52+u*.48,dist=r*(.52-.1*u);
          put('crag',z.x+dist*Math.cos(a),z.y+dist*Math.sin(a),r*(.46+.04*u),r*(.5+.35*u),a-.42);
        }
      }
      const count=built?2:cliff?4:7;
      for(let j=0;j<count;j++){
        const a=angle+pair*2.4+j*TAU/count;
        const d=r*(built?1.04:.73+.25*rand());
        const kind=j%4===0?accent:canopy;
        put(kind,z.x+d*Math.cos(a),z.y+d*Math.sin(a),r*(built?.36:.47+.27*rand()),
          r*(cliff?1.12+rand():1.62+rand()*.91),a);
        put(j%3?'grass':'flower',z.x+1.21*d*Math.cos(a+.23),z.y+1.21*d*Math.sin(a+.23),9,11,a);
      }
      if(ruins.has(z)||quarryMarks.has(z))items.length=before; // retain the same RNG sequence for the rest of the map
      continue;
    }
    // Exposed outcrops are the only collision props permitted in the shallows.
    const type=Math.abs(valley.bank(z.x,z.y))<r+36?4:Math.floor(i/2)%8;
    if(type===0)place('shrine',1.04,2.6,Math.PI*.25);
    else if(type===1)place('pine',1.16,2.6,-Math.PI*.25);
    else if(type===2)place('ruin',1.05,1.55,Math.PI*.25);
    else if(type===3)place('bamboo',1,2.65,Math.PI*.5);
    else if(type===4)place('crag',1.12,2.3,1.3);
    else {
      place('crag',.97,1,.47);
      put(['pine','sakura','maple'][type-5],z.x+r*.17*s,z.y-r*.23*s,r*1.15,r*2.35,i*.4);
    }
    if(type<4){
      const names=['maple','sakura','pine','bamboo','pine'];
      put(names[type],z.x+r*.72*s,z.y-r*.67*s,r*.72,r*1.88,i*.81);
    }
    if(type===4){if(quarryMarks.has(z))items.length=before;continue;}
    if(type!==0&&type!==2)for(let k=0;k<4;k++){
      const a=k*1.571+i*.46;
      put(['bamboo','pine','sakura','maple'][(k+Math.floor(i/2))%4],z.x+Math.cos(a)*r*.86,z.y+Math.sin(a)*r*.86,r*.61,r*(1.35+.6*rand()),a);
    }
    for(let j=0;j<4;j++){
      const a=j*1.6+i;
      put(j===0?'flower':'grass',z.x+Math.cos(a)*r,z.y+Math.sin(a)*r,7+rand()*5,6+rand()*6,a);
    }
    if(quarryMarks.has(z))items.length=before;
  }
  // Thin cover preserves silhouettes of concealed heroes.
  const clusters=w.index===0&&nextRiver5();
  for(let i=0;i<w.bush.length;i++){
    const q=w.bush[i],angle=i*2.39996;
    for(let j=0;j<5;j++){
      const variation=clusters?Math.sin(q.x*.31+q.y*.19+j*4.72):0;
      const a=angle+j*TAU/5+.25*variation,d=q.r*(.46+.07*variation+(clusters?0:.07));
      put(j%2?'grass':'bush',q.x+d*Math.cos(a),q.y+d*Math.sin(a),q.r*(.41-.045*variation),13+j*.9+1.7*variation,a+.43*variation);
    }
    if(i%3===0) put('bamboo',q.x+q.r*.34,q.y-q.r*.52,14,43,angle);
  }
  // Each approach stays open toward the nearest trail. The rear arc
  // carries the minerals and rubble, outside the monster's spawn radius.
  if(w.rocks.some(o=>o.zone)){
    for(const o of [...w.camps,...w.bosses]){
      const boss=o.kind!=='camp';
      const set=boss?(o.kind==='guardian'?['jade','pine','guardian','bamboo']:['amethyst','crag','guardian','maple']):
        ({gold:['crag','maple','grass','lantern'],red:['amethyst','maple','crag','flower'],
          blue:['crag','amethyst','crag','maple'],xp:['bamboo','flower','jade','pine']})[o.type];
      const front=Math.atan2(S/2-o.y,S/2-o.x);
      for(let j=0;j<9;j++){
        const a=front+Math.PI+(j-4)*.42,d=(boss?112:68)+(j%2)*10;
        const x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;
        if(Math.abs(valley.bank(x,y))<45||w.paths.some(l=>pathDist({x,y},l)<86)||
           w.cross.some(l=>pathDist({x,y},l)<42)||w.rocks.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+22))continue;
        const kind=set[j%4],tall=WIND.has(kind)&&kind!=='flower'&&kind!=='grass';
        put(kind,x,y,boss?16:11,tall?47:boss?35:19,a);
      }
    }
  }else
  for(const o of [...w.camps,...w.bosses]){
    const big=o.kind!=='camp',r=big?88:48;
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+Math.PI/4,x=o.x+r*Math.cos(a),y=o.y+r*Math.sin(a);
      put(big&&j%2?'guardian':({blue:'jade',gold:'crag',xp:'bamboo',red:'amethyst'}[o.type]||'lantern'),x,y,big?11:8,big?34:22,a+Math.PI/2);
    }
    if(big)for(let j=0;j<12;j++){
      const a=j*TAU/12;
      if(j%3===0)continue;
      put(o.kind==='guardian'?'jade':'amethyst',o.x+r*Math.cos(a),o.y+r*Math.sin(a),7,12,a);
    }
  }
  for(const p of valley.bridges) {
    if(!(art?.coverage(p.x,p.y)>.94))put('bridge',p.x,p.y,0,1,Math.PI/2-p.dir,{sx:30,sy:10,sz:21,base:1});
    for(const s of [-1,1])for(const v of [-1,1]){
      const x=p.x+s*p.c*88+v*p.s*48,y=p.y+s*p.s*88-v*p.c*48;
      if(clear(x,y,7))put('lantern',x,y,7,23,p.dir);
    }
  }
  // Art on the existing blocked shallows only, so no new obstacle can surprise the player.
  if(art){
    const bands=[.09,.16,.23,.31,.36,.42,.45,.47,.53,.55,.58,.64,.69,.77,.84,.91],shoreUsed=[],shoreEntries=[];
    const safeShore=(b,r)=>!w.paths.some(l=>pathDist(b,l)<100+r*.35)&&!w.cross.some(l=>pathDist(b,l)<45+r*.35)&&!valley.bridges.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<116+r)&&!w.rocks.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<(p.r||0)+r);
    for(const f of bands){
      const p=valley.stream(S*f);
      for(const sign of [-1,1]){
        const x=p.x+sign*22,y=p.y-sign*22;
        if(art.coverage(x,y)<.3||!w.river?.blocked(x,y)||w.paths.some(l=>pathDist({x,y},l)<100))continue;
        for(let j=0;j<4;j++){
          const u=x+(j-1.5)*8,v=y+(j-1.5)*8;
          if(!w.river.blocked(u,v))continue;
          if(settings.get('nature2')==='1'&&settings.get('worldArt')==='B'&&settings.get('shoreArt')==='1'){
            const a=shoreMotifVariation(f,sign,j);
            const enabled=settings.get('smartShore')==='1'||nextRiver5(),q=enabled?smartShorePoint(w,valley,f,sign,j,{x:u,y:v},a.r,(b,r)=>safeShore(b,r)&&!shoreUsed.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<Math.max(5,(p.r+r)*.45))):{x:u,y:v,moved:false};
            shoreUsed.push({...q,r:a.r});shoreEntries.push({a,q,f,sign,j,enabled});
          }else put(j===0?'crag':'grass',u,v,j===0?13:7,j===0?9:12+j*2,.9*j,{base:-1});
        }
      }
    }
    const grouped=riverbedProfile(settings.get('naturalRiverbank')).group;
    for(const [i,e] of shoreEntries.entries()){
      const {a,q,f,sign,j,enabled}=e;
      // Baseline is computed for every original token before any relocation.
      // Failed candidates keep the exact previous safe coordinates; no revert.
      const peers=shoreUsed.filter((_,k)=>k!==i);
      const pos=grouped&&enabled?selectNaturalShorePoint(w,valley,f,sign,j,q,a.r,safeShore,peers):q;
      shoreUsed[i]={...pos,r:a.r};
      put(a.asset,pos.x,pos.y,a.r,a.h,a.angle,{base:-1,smartShore:enabled,shoreMoved:q.moved||pos.moved,shoreToken:f+':'+sign+':'+j});
    }
  }
  // Composed gardens at the inner towers. Low clumps never add navigational
  // obstacles and leave the road, attack range and short cross trails legible.
  if(art)for(const t of w.towers){
    if(t.rank!==2||art.coverage(t.x,t.y)<.7)continue;
    const road=w.paths[t.lane],k=road.slice(1).reduce((best,b,i)=>{
      const d=pathDist(t,[road[i],b]);return d<best.d?{d,a:road[i],b}:best
    },{d:Infinity});
    const len=Math.hypot(k.b.x-k.a.x,k.b.y-k.a.y),co=(k.b.x-k.a.x)/len,si=(k.b.y-k.a.y)/len;
    for(const [lateral,along,asset,height] of [
      [91,-42,'grass',13],[96,-30,'crag',7],[98,-24,'grass',10],[103,-13,'flower',8],
      [-95,25,'grass',13],[-105,33,'crag',8],[-100,45,'flower',8],[-113,42,'grass',13],
    ]){
      const dir=t.team?-1:1;
      const x=t.x+dir*(co*along-si*lateral),y=t.y+dir*(si*along+co*lateral);
      if(Math.abs(valley.bank(x,y))<53||w.paths.some(l=>pathDist({x,y},l)<72)||
        w.cross.some(l=>pathDist({x,y},l)<40)||!clear(x,y,9))continue;
      put(asset,x,y,asset==='crag'?12:9,height,t.team?Math.PI:0);
    }
  }
  for(const o of w.lamps)put('lantern',o.x,o.y,7,23,0);
  // Two natural lair mouths at the western/eastern mountain foot. All
  // additional stone footprints are outside the playable x/y>20 boundary.
  // Existing crag/peak GLBs and materials; no new blocking objects or map.
  if(w.index===0&&w.nightLairs?.length)for(const l of w.nightLairs){
    const east=l.home.x>S/2,d=east?-1:1,x=east?S:0,y=l.home.y;
    for(const dy of [-71,71])put('crag',x-d*49,y+dy,58,84,dy>0?.42:-.42,{base:-6});
    put('peak',x-d*127,y,115,132,east?Math.PI:0,{base:-12});
    // Continuous stone entrance is authored in makeLand below; no floating lintel.
    put('crag',x-d*118,y,51,43,east?Math.PI:0,{base:-8});
    for(const dy of [-91,91])put('pine',x-d*27,y+dy,24,53,east?Math.PI:0,{base:-4});
  }
  // Border forest and mountain amphitheatre. No camera-distance mesh swaps.
  for(let edge=0;edge<4;edge++){
    const putEdge=(name,t,d,r,h,angle)=>put(name,[t,S+d,S-t,-d][edge],[ -d,t,S+d,S-t][edge],r,h,angle,{base:-4});
    for(let i=0;i<S/103;i++){
      const t=i*103,house=(edge%2===0?t>S-S*.1-350:t<S*.1+350);
      if(i%5===1)putEdge('peak',t,300+rand()*70,140+rand()*64,120+rand()*145,rand()*TAU);
      if(!house&&i%2===0)putEdge('crag',t+51,158+rand()*68,87+rand()*60,57+rand()*65,rand()*TAU);
      if(house)continue;
      const species=w.rocks.some(o=>o.zone)?
        (edge<2?['pine','pine','maple','pine','bamboo']:['sakura','sakura','pine','bamboo','sakura']):
        ['pine','pine','sakura','maple','bamboo'];
      if(w.rocks.some(o=>o.zone)){
        const cluster=(i+edge*3)%7;
        if(cluster===3||cluster===4)continue;
        const depth=25+41*(1+Math.cos(i*1.7+edge));
        for(let j=0;j<(cluster===0?4:2);j++){
          putEdge(species[(i+j)%5],t+j*37+rand()*16,depth+rand()*38,24+rand()*26,46+rand()*73,rand()*TAU);
        }
        continue;
      }
      putEdge(species[i%5],t+21,28+rand()*34,34+rand()*20,65+rand()*35,rand()*TAU);
      putEdge(species[(i+2)%5],t+65,36+rand()*34,38,64+rand()*34,rand()*TAU);
    }
  }
  for(const side of [-1,1]){
    const p=side<0?-88:S+88;
    put('fall',p,p,113,127,side<0?-Math.PI*.75:Math.PI*.25,{base:-10});
  }
  if(!w.rocks.some(z=>z.zone))return items;
  const structures=[],trees=new Set(['bamboo','sakura','maple','pine']);
  const buildings=new Set(['gate','house','forge','merchant','inn','villa','shrine','castle','ruin']);
  const accepted=items.filter(a=>{
    const info=library.get(a.asset);
    if(!info||(!trees.has(a.asset)&&!buildings.has(a.asset)))return true;
    const rad=a.bound=info.radius*Math.min(a.height/info.h,a.r*2.08/info.span);
    if(w.paths.some(line=>pathDist(a,line)<68+rad)||w.cross.some(line=>pathDist(a,line)<27+rad))return false;
    if(buildings.has(a.asset)){
      if(structures.some(o=>Math.hypot(a.x-o.x,a.y-o.y)<rad+o.bound+2))return false;
      structures.push(a);
    }
    return true;
  });
  if(new URLSearchParams(location.search).has('worldAudit'))
    window.classicFootprints=accepted.filter(a=>a.bound).map(({x,y,bound,asset})=>({x,y,bound,asset}));
  return accepted;
}

function guardianData(B) {
  // Carved stone foxes guard the two objective circles.
  const p=[],c=[],idx=[];
  function shape(x,y,z,w,h,d,col,k=6){
    const start=p.length/3;
    for(const [height,r] of [[-.5,.67],[-.14,1],[.24,.88],[.5,.28]]){
      for(let i=0;i<k;i++){
        const a=i*TAU/k;p.push(x+w*r*Math.cos(a),y+height*h,z+d*r*Math.sin(a));
        c.push(...col,1);
      }
    }
    for(let j=0;j<3;j++)for(let i=0;i<k;i++){
      const a=start+j*k+i,b=start+j*k+(i+1)%k;
      idx.push(a,b,a+k,b,b+k,a+k);
    }
    for(let i=1;i<k-1;i++)idx.push(start+3*k,start+3*k+i,start+3*k+i+1);
  }
  const stone=[.62,.66,.64],pale=[.79,.77,.66],dark=[.22,.29,.31];
  shape(0,.1,0,.6,.21,.58,dark,8);shape(0,.58,.06,.37,.96,.44,stone);
  shape(0,1.14,-.08,.4,.53,.37,pale);
  shape(0,1.1,-.37,.18,.2,.22,stone);shape(0,1.13,-.55,.07,.07,.06,dark);
  shape(0,.9,-.06,.36,.14,.39,[.84,.31,.19]);
  for(const s of [-1,1]){
    shape(s*.21,1.42,-.06,.135,.48,.13,stone,4);
    shape(s*.19,.46,-.23,.097,.63,.11,pale);
    shape(s*.17,1.18,-.38,.055,.046,.04,dark);
  }
  const data=new B.VertexData(),normals=[];
  B.VertexData.ComputeNormals(p,idx,normals,{useRightHandedSystem:true});
  Object.assign(data,{positions:p,normals,indices:idx,colors:c});
  return data;
}

export function createClassicWorld({B,scene,hemi,sun,mobile=false,fast=false,high=false}){
  const library=new Map(),failures=new Set(),pending=new Map();
  let valley=null,deckBridges=[],bridgeCasters=[],nightLairCasters=[],bridgeState=null,bridgeVisuals=[],bridgeFragments=null,objects=[],materials=[],textures=[],batches=[],water=null,foam=null,riverMat=null,lastSky=null,nightGlowMat=null,disposed=false;
  let lastHX=NaN,lastHY=NaN,lastThirdEye=null,lastFarPose=null;const farFlora=new URLSearchParams(location.search).get('farview')==='1'&&new URLSearchParams(location.search).get('farflora')==='1',farFloraAudit=new URLSearchParams(location.search).has('farfloraAudit');const turboTreeFade=new URLSearchParams(location.search).get('turboPrecinct044')==='1';const useArch222=new URLSearchParams(location.search).get('artArchPr222')==='1';
  let droneCanopies=new Map(),lastDroneX=null,lastDroneY=null,droneCanopyFaded=0;
  let naturePrepared=null,natureActive=null,natureStatus={enabled:false};
  let premiumArchitecture=null;
  let source='painted',worldInstances=0,lastX=NaN,lastY=NaN,lastWidth=NaN,lastHeight=NaN,lastCa=NaN,lastSa=NaN,lastPitch=NaN,lastWind=-1;
  const color=h=>B.Color3.FromHexString(h);
  const rgb=(r,g,b)=>new B.Color3(r,g,b);
  function surface(name,unlit=false){
    const m=new B.StandardMaterial(name,scene);
    m.backFaceCulling=false;m.specularColor=rgb(.025,.032,.04);
    m.disableLighting=unlit;m.maxSimultaneousLights=2;
    materials.push(m);return m;
  }
  function dynamic(name,width,height) {
    const tex=new B.DynamicTexture(name,{width,height},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
    textures.push(tex);return tex;
  }
  function geometry(name,data,mat){
    const mesh=new B.Mesh(name,scene);data.applyToMesh(mesh);
    mesh.material=mat;mesh.isPickable=false;mesh.receiveShadows=true;
    objects.push(mesh);return mesh;
  }
  function pigment(data,asset){
    const pos=data.positions,n=pos.length/3;
    let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
    for(let i=0;i<pos.length;i+=3){
      minX=Math.min(minX,pos[i]);minY=Math.min(minY,pos[i+1]);minZ=Math.min(minZ,pos[i+2]);
      maxX=Math.max(maxX,pos[i]);maxY=Math.max(maxY,pos[i+1]);maxZ=Math.max(maxZ,pos[i+2]);
    }
    const h=maxY-minY,span=Math.max(maxX-minX,maxZ-minZ);
    if(!(h>0&&span>0))throw Error('Empty mesh '+asset);
    const cols=data.colors,channels=cols?cols.length/n:0;
    if(cols){
      // Vertex pigments in the source GLBs are linear. StandardMaterial uses display-space
      // colors; bake the conversion and a local ambient occlusion ramp once per source.
      const colors=new Float32Array(n*4);
      for(let i=0;i<n;i++){
        const y=(pos[i*3+1]-minY)/h;
        const ao=.74+.27*Math.min(1,y*1.8);
        for(let j=0;j<3;j++)colors[i*4+j]=Math.pow(Math.max(0,cols[i*channels+j]),.46)*ao;
        colors[i*4+3]=1;
      }
      data.colors=colors;
    }
    let radius=0;
    for(let i=0;i<pos.length;i+=3)radius=Math.max(radius,Math.hypot(pos[i]-(minX+maxX)/2,pos[i+2]-(minZ+maxZ)/2));
    return {data,h,span,radius,minY,cx:(minX+maxX)*.5,cz:(minZ+maxZ)*.5};
  }
  async function loadAsset(key) {
    if(library.has(key))return;
    if(pending.has(key))return pending.get(key);
    const task=(async()=>{
      const [folder,file]=KIT[key].split('/');
      let container;
      try{
        container=await B.SceneLoader.LoadAssetContainerAsync('./assets/world/'+folder+'/',file+'.glb',scene);
        if(disposed||scene.isDisposed)return;
        const parts=container.meshes.filter(m=>m.getTotalVertices()&&!m.name.includes('_door'));
        if(!parts.length)throw Error('Missing body '+key);
        const body=parts.find(m=>m.name.includes('_body'))||parts[0];
        const info=pigment(B.VertexData.ExtractFromMesh(body,true,true),key);
        library.set(key,info);failures.delete(key);
        if(key==='fall'){
          for(const m of parts.filter(m=>m.name.includes('_flow'))){
            const data=B.VertexData.ExtractFromMesh(m,true,true),uv=[];
            for(let j=0;j<data.positions.length;j+=3)uv.push(data.positions[j]*.5,data.positions[j+1]*.68);
            data.uvs=uv;data.colors=null;
            library.set(m.name,{...info,data});
          }
        }
      }catch(error){
        failures.add(key);console.warn('Classic scenery unavailable',key,error.message);
      }finally{container?.dispose();pending.delete(key)}
    })();
    pending.set(key,task);return task;
  }
  const indicesByKind=new Map();
  let levelsReady;
  async function prepareIndices(){
    const response=await fetch('./classic/foliage-137.bin');
    if(!response.ok)throw Error('foliage '+response.status);
    const data=new Uint16Array(await response.arrayBuffer());
    if(data[0]!==137||data[1]!==WIND.size)throw Error('foliage version');
    let offset=2;
    for(const name of WIND){
      const vertices=data[offset++],indices=data[offset++],levels=[];
      for(let i=0;i<3;i++){
        const n=data[offset++],level=data.subarray(offset,offset+n);
        if(n%3||level.length!==n||level.some(j=>j>=vertices))throw Error('invalid '+name);
        levels.push(level);offset+=n;
      }
      indicesByKind.set(name,{vertices,indices,levels});
    }
  }
  let localContactModule=null,localContactLoadError=null,lairArtModules=null,lairArtLoadError=null;
  // Isolated Living Shrine visual preview; no resources or mutations when flag off.
  let livingShrineResources=null,livingShrineVisual=null,livingShrineBatch=null,livingShrineEpoch=0;
  async function prepare(w){
    if(typeof window!=='undefined'&&window.__lcTerrainPrebakeCapture){window.__lcTerrainPrebakeCapture.release?.();delete window.__lcTerrainPrebakeCapture;}
    // Recovered opt-in exact source; never in ordinary play.
    if(w.index===0&&mobile&&window.classicHUD?.quality==='Ultra'&&new URLSearchParams(location.search).get('localContact')==='1'&&!localContactModule){
      try{localContactModule=await import('./local-contact-production/local-contact.mjs');localContactLoadError=null;}catch(e){localContactLoadError=String(e.message||e);}
    }
    if(w.index===0&&mobile&&window.classicHUD?.quality==='Ultra'&&localContactModule&&new URLSearchParams(location.search).get('localContact')==='1'&&new URLSearchParams(location.search).get('lairArtReview')==='1'&&!lairArtModules){
      try{const [a,b]=await Promise.all([import('./local-contact-production/lair-art.mjs'),import('./local-contact-production/lair-blend.mjs')]);lairArtModules={buildLairArt:a.buildLairArt,blendLairContact:b.blendLairContact};lairArtLoadError=null;}catch(e){lairArtLoadError=String(e.message||e);}
    }
    const shrinePreview=w.index===0&&new URLSearchParams(location.search).get('livingShrinePilot')==='1'&&new URLSearchParams(location.search).get('livingShrineVisual')==='1'&&new URLSearchParams(location.search).get('ordinaryShrineGround')==='1';
    if(shrinePreview&&!livingShrineResources){
      try{const [module,asset,manifest]=await Promise.all([import('./living-shrine-pilot/shrine-render-binding.mjs'),fetch('./assets/world/Buildings/Temple1.glb'),fetch('./living-shrine-pilot/shrine-segment-manifest.json')]);
        if(!asset.ok||!manifest.ok)throw Error('existing Temple1 source/manifest unavailable');livingShrineResources={module,bytes:await asset.arrayBuffer(),manifest:await manifest.json()};
      }catch(e){console.warn('Living Shrine render HOLD',e.message);}
    }
    const focalProfile=new URLSearchParams(location.search).get('focalBridge');
    if(w.index===0&&focalProfile==='B')KIT['lantern-focal']='Props/SmartLantern-focal';
    if(w.index===0&&new URLSearchParams(location.search).get('premiumPrecinct')==='1')KIT['ruin-smart']='Ruins/SmartRuin-strong';
    if(w.index===0&&(new URLSearchParams(location.search).get('architectRuin')==='1'||new URLSearchParams(location.search).get('westPrecinctRuin')==='1'))KIT['ruin-architect']='Ruins/Architect-Ruin-Collapsed-Hall';
    if(w.index===0&&new URLSearchParams(location.search).get('codex228House')==='1')KIT['house-codex228']='Buildings/House1-Codex228';
    levelsReady??=prepareIndices().catch(e=>console.warn('Original foliage only',e));
    if(!B.SceneLoader.IsPluginForExtensionAvailable('.glb'))throw Error('Classic requires Babylon glTF loader');
    const queue=Object.keys(KIT).filter(k=>!library.has(k));
    // Limit simultaneous GLB decodes during startup on phones.
    async function worker(){while(queue.length&&!disposed)await loadAsset(queue.shift());}
    if(turboTreeFade)window.__turboPrep={phase:"world-load",queue:queue.slice(),loaded:()=>Array.from(library.keys()),pending:()=>Array.from(pending.keys())};
    await levelsReady;if(turboTreeFade)window.__turboPrep.phase="world-assets";await Promise.all(Array.from({length:mobile?4:6},()=>worker()));if(turboTreeFade)window.__turboPrep.phase="nature-art";
    if(!library.has('guardian'))library.set('guardian',pigment(guardianData(B),'guardian'));
    if(naturePrepared){for(const t of Object.values(naturePrepared.textures))t.dispose();naturePrepared=null;}
    natureStatus={enabled:false};
    const params=new URLSearchParams(location.search);
    if(w.index===0&&params.get('nature2')==='1'){
      const start=performance.now(),made=[];
      try {
        if(turboTreeFade)window.__turboPrep.phase="nature-pack";const [loader,ground]=await Promise.all([import('./nature-pack.mjs?v=nature2-1'),import('./nature-ground-loader.mjs?v=nature2-1')]);
        const raw=await loader.fetchNaturePack(new URL('./classic-nature-hybrid-pack.bin.gz?v=nature2-5',import.meta.url));
        const art={};
        for(const [key,item] of Object.entries(raw)){
          const base=key==='sakura-landmark'?'sakura':key.replace('-rich',''),src=library.get(['limestone','basalt'].includes(base)?'crag':base);
          if(!src)throw Error('nature source missing '+key);
          const d=new B.VertexData();d.positions=item.positions;d.normals=item.normals;d.colors=item.colors.slice();d.uvs=item.uvs;d.indices=item.levels[0];
          const info=pigment(d,base);
          if(['h','span','cx','cz','minY'].some(k=>Math.abs(info[k]-src[k])>1e-4))throw Error('nature art footprint drift '+key);
          art[key]={data:info.data,lods:item.levels};
        }
        if(focalProfile==='B'&&art.grass){
          const src=library.get('grass');const desired=reedSilhouette(art.grass.data,src.cx,src.cz);
          art['reed-focal']={data:params.get('natureVertexUpload')==='1'?copyStaticVertexData(B,art.grass.data,desired):Object.assign(new B.VertexData(),desired),lods:art.grass.lods};
        }
        const atlasNames={tree:'rounded-foliage-atlas.webp',green:'green-foliage-atlas.webp',rock:'stone-moss-albedo-atlas.jpg'};
        const atlases={};
        await Promise.all(Object.entries(atlasNames).map(async([name,file])=>{
          const tex=new B.Texture(new URL('./'+file+'?v=nature2-1',import.meta.url).href,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);made.push(tex);tex.name='Nature preview / '+name;tex.hasAlpha=name!=='rock';tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=4;
          await new Promise((ok,no)=>{if(tex.isReady())ok();else{tex.onLoadObservable.addOnce(ok);setTimeout(()=>tex.isReady()?ok():no(Error('nature atlas timeout '+name)),14000)}});
          atlases[name]=tex;
        }));
        const v=makeValley(w,mobile||fast||(params.get('battleground')!=='off'&&window.classicHUD?.quality==='Low'),params.get('battleground')||'full');
        const [contact,edge]=await Promise.all([import('./nature-contact.mjs?v=nature2-3'),import('./nature-edge-band.mjs?v=1')]);
        const patches=edge.edgeBandLayout(w,v),composition=params.get('natureComposition')==='1'?await import('./nature-landscape-composition.mjs?v=1'):null,
          natureArt={contactProfile:contact.contactProfile,paintMeadow:(g,w,v,halo)=>composition?composition.paintLandscape(g,w,v,halo,patches):edge.paintEdgeBands(g,w,v,halo,patches),paintChannel:composition?.paintNaturalChannel,paintShoreVerge:edge.paintShoreVerge,meadowPatches:0,shorePoints:0};
        const originalLayout=layoutWorld(w,v,library,params);
        if(focalProfile==='B'){const bridge=v.bridges[1];for(const a of originalLayout){if(!a.shoreToken||Math.hypot(a.x-bridge.x,a.y-bridge.y)>320)continue;const r=a.r*.8,safe=w.river.blocked(a.x,a.y)&&Array.from({length:8},(_,i)=>i*Math.PI/4).every(t=>w.river.blocked(a.x+Math.cos(t)*r,a.y+Math.sin(t)*r))&&!w.paths.some(l=>pathDist(a,l)<100+a.r*.35)&&!w.cross.some(l=>pathDist(a,l)<45+a.r*.35)&&!v.bridges.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<116+a.r);if(safe&&a.asset==='crag'){a.height=Math.min(a.r*1.35,a.height+4.2);a.focalRole='rock';a.focalSafe=true;}}}
        const baseDecor=composition?composition.coherentDecor(w,v,patches):edge.planEdgeDecor(w,v,patches);
        let integrated=null;
        let hierarchyLayout=originalLayout;
        if(composition&&['B','C','D','E','F'].includes(params.get('integratedNature'))){
          const artComposer=await import('./integrated-nature.mjs?v=1');
          if(['E','F'].includes(params.get('integratedNature'))){
            const garden=await import('./grove-garden-v2.mjs?v=1');
            integrated=garden.buildGardenV2(w,v,originalLayout,baseDecor,{refine:params.get('integratedNature')==='F'});
            hierarchyLayout=integrated.layout;
          }else{
            integrated=artComposer.composeIntegratedNature(w,v,originalLayout,baseDecor);
            if(['C','D'].includes(params.get('integratedNature')))hierarchyLayout=artComposer.integratedHierarchy(w,v,originalLayout,integrated,{includeInnerCanyon:params.get('integratedNature')==='D'});
          }
          const prior=natureArt.paintMeadow;
          natureArt.paintMeadow=(g,w,v,halo)=>{const result=prior(g,w,v,halo);if(['D','E','F'].includes(params.get('integratedNature')))integrated.foundationCount=artComposer.paintGroveFoundation(g,w,v,halo,integrated);artComposer.paintIntegratedNature(g,w,v,halo,integrated);return result;};
        }
        let village=null,villageModule=null;
        const fDecor=integrated?.decor||baseDecor;
        if(params.get('premiumPrecinct')==='1'&&params.get('integratedNature')==='F'&&integrated){
          villageModule=await import('./village-precinct-premium.mjs?v=1');village=villageModule.planVillagePrecinctPremium(w,v,hierarchyLayout,fDecor);
        }
        if(turboTreeFade)window.__turboPrep.phase="west-garden-plan";const westGarden=params.get('turboPrecinct044')==='1'&&village?planWesternPrecinctGarden(w,v,hierarchyLayout,village):null;
        if(westGarden&&!westGarden.routes.length)throw Error('Western garden route plan missing');
        const decor=westGarden?.decor||village?.decor||fDecor,layout=hierarchyLayout.concat(decor),res=natureGroundRes(v);
        const garden1100=params.get('garden1100')==='1'&&w.index===0?applyGarden1100({layout,valley:v,world:w},{enabled:true}):null;
        const worldProfile=params.get('worldArt'),worldArt=composition&&['A','B','C'].includes(worldProfile)?await import('./world-composition-system.mjs?v=1'):null;
        if(worldArt)natureArt.paintComposition=g=>worldArt.paintWorldComposition(g,w,v,originalLayout,patches,worldProfile);
        const precinctProfile=params.get('precinctArt');
        if(worldArt&&['A','B','C'].includes(precinctProfile)){
          const precinct=await import('./precinct-composition.mjs?v=1');
          natureArt.paintPrecincts=g=>precinct.paintPrecincts(g,w,v,scarabRuinAnchors(w),precinctProfile==='C'?'B':precinctProfile);
        }
        const riverProfile=params.get('riverArt');if(worldArt&&['A','B','C'].includes(riverProfile))natureArt.paintChannel=(g,v)=>paintRiverbed(g,v,riverProfile);
        if(turboTreeFade)window.__turboPrep.phase="terrain-atlas";
        const startupDetail=(params.get('startupDetail')==='1'||params.get('terrainPrebakeCapture')==='1'||params.get('terrainPrebake')==='1'||params.get('terrainLocalCache')==='1')?{prePaintMs:performance.now()-start}:null;
        const meanLuma=[0.40882, 0.33733, 0.52188, 0.54992, 0.36856, 0.65224],chroma=worldArt?worldArt.VARIANTS[worldProfile].chroma:0;
        // Rejected atlas-order pilot is disabled. Static full canonical base image
        // is a separate capture/use experiment, before untouched postbake overlays.
        const prebakeScope=w.index===0&&mobile&&window.classicHUD?.quality==='Ultra'&&res===2048&&w.size===3000;
        const requestCapture=prebakeScope&&params.get('terrainPrebakeCapture')==='1',requestPrebake=prebakeScope&&!requestCapture&&params.get('terrainPrebake')==='1',requestLocal=prebakeScope&&!requestCapture&&params.get('terrainLocalCache')==='1';
        let pre=null,identity=null,capturedRGBA=null,prebaked=null;
        if(requestCapture||requestPrebake||requestLocal){const preStart=performance.now();try{
          pre=await import('./terrain-prebake.mjs?v=1');const sourceRows=await pre.sourceIdentity({base:import.meta.url});
          identity=await pre.buildInputIdentity({w,v,layout,originalLayout,hierarchyLayout,decor,patches,integrated,params,res,meanLuma,chroma,mobile,fast,quality:window.classicHUD?.quality,profile:await pre.browserProfile(scene.getEngine()),sourceRows});
          if(requestLocal){const loaded=await pre.loadLocalPrebake({identity});if(loaded.ok){pre.restorePaintMetadata(loaded.paint,natureArt,integrated);prebaked=loaded;}else if(startupDetail)startupDetail.localCacheReject=loaded.reason;}
          if(requestPrebake&&!prebaked){const loaded=await pre.loadPrebake({identity,base:import.meta.url});if(loaded.ok){pre.restorePaintMetadata(loaded.paint,natureArt,integrated);prebaked=loaded;}
            else if(startupDetail)startupDetail.prebakeReject=loaded.reason;}
        }catch(e){if(startupDetail)startupDetail.prebakeReject=String(e.message||e);prebaked=null;}
        if(startupDetail){startupDetail.prebakeCheckMs=performance.now()-preStart;startupDetail.prebakeRequested=!!requestPrebake;startupDetail.prebakeCaptureRequested=!!requestCapture;startupDetail.localCacheRequested=!!requestLocal;startupDetail.prebakeIdentity=identity?.sha256??null;}}
        const paintStart=startupDetail?performance.now():0;if(startupDetail)startupDetail.prePaintMs=paintStart-start;
        const canvas=prebaked?.canvas||paintGroundCanvas(w,v,layout,res,natureArt),img=new Image();
        if(startupDetail)startupDetail.paintCanvasCallMs=performance.now()-paintStart;
        const atlasStart=startupDetail?performance.now():0;
        img.src=new URL('./terrain-albedo-atlas.jpg?v=nature2-1',import.meta.url).href;await img.decode();
        if(startupDetail){startupDetail.atlasDecodeAwaitMs=performance.now()-atlasStart;
          const entry=performance.getEntriesByName?.(img.src,'resource')?.filter(e=>e.startTime>=atlasStart-.1).at(-1);
          startupDetail.atlasResource=entry?{startTime:entry.startTime,duration:entry.duration,responseStart:entry.responseStart,responseEnd:entry.responseEnd,transferSize:entry.transferSize,encodedBodySize:entry.encodedBodySize}:null;
        }
        const groundBakeStart=startupDetail?performance.now():0;
        const bake=prebaked?{applied:true,staticPrebake:!prebaked.localPrebake,localPrebake:!!prebaked.localPrebake,identitySHA:prebaked.identitySHA,rgbaSHA:prebaked.rgbaSHA,pngSHA:prebaked.pngSHA,bytes:prebaked.bytes}:await ground.prepareNatureGround(canvas,img,{S:w.size,meanLuma,strength:.82,chroma,trace:!!startupDetail,captureRGBA:(requestCapture||requestLocal)&&identity?(rgba,W,H)=>{if(W===2048&&H===2048)capturedRGBA=new Uint8Array(rgba).slice()}:null});
        if(requestCapture&&identity&&capturedRGBA&&bake.applied){try{window.__lcTerrainPrebakeCapture=await pre.createCapture(identity,capturedRGBA,2048,2048,pre.paintMetadata(natureArt,integrated));if(startupDetail)startupDetail.prebakeCaptureReady=true;}catch(e){if(startupDetail)startupDetail.prebakeCaptureError=String(e.message||e);}}
        if(requestLocal&&!prebaked&&identity&&capturedRGBA&&bake.applied){
          // Defer persistent cache I/O out of the normal terrain/ready critical path.
          // Old captured bytes have their own exact identity; all later overlays still execute.
          const localRGBA=capturedRGBA,localPaint=JSON.parse(JSON.stringify(pre.paintMetadata(natureArt,integrated)));
          if(startupDetail)startupDetail.localCacheSaveStatus='pending';
          const persist=async()=>{try{const record=await pre.createLocalPrebakeRecord(identity,localRGBA,2048,2048,localPaint),saved=await pre.saveLocalPrebake(record);if(startupDetail)startupDetail.localCacheSaveStatus=saved?'saved':'unavailable';}catch(e){if(startupDetail){startupDetail.localCacheSaveStatus='unavailable';startupDetail.localCacheSaveError=String(e.message||e);}}};
          if(typeof requestIdleCallback==='function')requestIdleCallback(persist,{timeout:5000});else setTimeout(persist,1000);
        }
        const postBakeStart=startupDetail?performance.now():0;if(startupDetail){startupDetail.groundBakeAwaitMs=postBakeStart-groundBakeStart;startupDetail.groundBake=bake;}

        if(['E','F'].includes(params.get('integratedNature'))&&integrated?.groups?.length){
          const gardenGround=await import('./grove-garden-ground.mjs?v=1');
          integrated.ground=gardenGround.paintGardenGround(canvas,w,v,integrated,img,{refine:params.get('integratedNature')==='F'});
        }
        const requestedPrecinctPaint=params.get('westPrecinctPaint')==='1'&&w.index===0&&mobile&&window.classicHUD?.quality==='Ultra';
        let precinctStoneAtlas=null,precinctPaintResult=null;
        let ruinCandidate=null,treePlan=null,treePaint=null,architecturePaint=null;
        if(params.get('architectureTerrainCandidate')==='1'){
          const target=layout.find(a=>a.asset==='ruin'&&Math.hypot(a.x-RUIN_REFERENCE.x,a.y-RUIN_REFERENCE.y)<.001);
          const plan=ruinReferencePlan(v,target,library.get('ruin'));
          ruinCandidate=createRuinReference(v,plan,library.get('ruin-architect').data);
          if(!ruinCandidate.ok)throw Error('Terrain architecture candidate rejected: '+ruinCandidate.reason);
          ruinCandidate.target=target;
        }
        if(params.get('treeGroundCandidate')==='1'){
          treePlan=planTreeGroundIntegration(w,v,hierarchyLayout,decor,art);
          if(treePlan.sites.length!==4)throw Error('Four native tree sources required '+JSON.stringify(treePlan.failed));
          treePaint=paintTreeGroundContacts(canvas,w,v,treePlan,img);
        }
        const shoreProfile=riverbedProfile(params.get('naturalRiverbank'));
        if(shoreProfile.paint||['B','C'].includes(params.get('quarryKit'))||village?.groundPatches?.length||requestedPrecinctPaint){
          const atlasImg=new Image();atlasImg.src=new URL('./stone-moss-albedo-atlas.jpg?v=nature2-1',import.meta.url).href;await atlasImg.decode();
          if(requestedPrecinctPaint)precinctStoneAtlas=atlasImg;
          if(village?.groundPatches?.length){
            const [painter,originalVillage]=await Promise.all([import('./village-courtyard-premium-mosaic.mjs?v=1'),import('./village-precinct.mjs?v=1')]);
            if(westGarden){village.paint=paintWesternPrecinctGarden(canvas,w,v,westGarden,atlasImg,img,originalVillage.clearVillageGround);}
            else if(params.get('shrinePrecinctFinal')==='1'){const entryPlan=planShrineEntryPrecinct(w,v,hierarchyLayout,village);village.paint=paintShrineEntryPrecinct(canvas,w,v,entryPlan,atlasImg,img,originalVillage.clearVillageGround);}
            else village.paint=painter.paintPremiumVillageCourtyard(canvas,w,v,village,atlasImg,img,originalVillage.clearVillageGround);
          }
          if(ruinCandidate?.ok)architecturePaint=paintArchitectureContact(canvas,w,v,ruinCandidate.target,ruinCandidate,atlasImg,img);
          if(shoreProfile.paint){natureArt.naturalRiverbank=paintNaturalRiverbed(canvas,v,atlasImg,w);if(focalProfile==='B')natureArt.focalGround=paintFocalBridgeGround(canvas,v,v.bridges[1],atlasImg);}
          if(['B','C'].includes(params.get('quarryKit'))&&energyQuarryOn(w,params)){
            const scarabMarks=new Set(scarabRuinAnchors(w).values()),reserved=new Set(scarabRuinsOn(w,params)?scarabMarks:[]);
            const foundryMarks=foundryAnchors(w,scarabMarks);
            if(foundryOn(w,params))for(const q of foundryMarks.values())reserved.add(q);
            if(reactorOn(w,params))for(const q of reactorAnchors(w,new Set([...scarabMarks,...foundryMarks.values()])).values())reserved.add(q);
            const marks=energyQuarryAnchors(w,reserved,livingCampEntrance),near=[],pairs=[];
            for(const z of w.camps||[])if(z.name==='Энергоголем'){
              const h=z.home??z,a=livingCampEntrance(w,z);near.push({x:h.x,y:h.y,angle:a+Math.PI,kind:'camp'});
              const q=marks.get(z);if(q){near.push({x:q.x,y:q.y,r:q.r,angle:Math.atan2(h.y-q.y,h.x-q.x),kind:'anchor'});pairs.push({actor:z,anchor:q});}
            }
            natureArt.quarryApron=paintQuarryApron(canvas,w,v,near,atlasImg);if(params.get('quarryKit')==='C'){
              natureArt.quarryTerrace=paintQuarryTerrace(canvas,w,v,pairs,atlasImg);
              if(params.get('quarryLights')==='1'&&focalProfile==='B')natureArt.quarryLightPlans=pairs.flatMap(({actor,anchor})=>quarryLandmarkPlan(actor,anchor,(x,y)=>v.height(x,y)).map(p=>({...p,poolRadius:anchor.r*1.9}))).filter(p=>p.kind==='lamp');
            }
          }
        }
        let sakuraGroundAccents=null;
        if(w.index===0&&params.get('sakuraGroundAccents')==='1'){const mod=await import('./sakura-ground-accents.mjs?v=1');sakuraGroundAccents=mod.paintSakuraGroundAccents(canvas,w,v,layout);}
        if(v.battleground)paintCleanSakuraCrests(canvas,w);
        if(requestedPrecinctPaint&&precinctStoneAtlas){
          // Check the immutable source asset bytes before any added pigment. Keep
          // the exact existing current canvas, never substitute a captured atlas.
          let verifiedStoneBlob=null;
          try{
            const stoneResponse=await fetch(precinctStoneAtlas.currentSrc||precinctStoneAtlas.src,{cache:'force-cache'});
            if(!stoneResponse.ok)throw Error('stone source response '+stoneResponse.status);
            const bytes=new Uint8Array(await stoneResponse.arrayBuffer()),header=new TextEncoder().encode('blob '+bytes.length+'\0'),gitBytes=new Uint8Array(header.length+bytes.length);
            gitBytes.set(header);gitBytes.set(bytes,header.length);
            verifiedStoneBlob=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',gitBytes)),v=>v.toString(16).padStart(2,'0')).join('');
          }catch(e){precinctPaintResult={ok:false,applied:false,reason:'stone source byte verification '+String(e.message||e)};}
          if(verifiedStoneBlob)precinctPaintResult=paintBridgePrecinct(canvas,{world:w,valley:v,layout,stoneAtlas:precinctStoneAtlas,verifiedStoneBlob,enabled:true});
        }
        if(startupDetail)startupDetail.postBakePaintAndAwaitMs=performance.now()-postBakeStart;
        const horizonStart=startupDetail?performance.now():0;
        if(disposed)throw Error('disposed while preparing nature');
        const nativeHorizon=await import('./nature-horizon.mjs?v=nature2-1');
        const horizon=await nativeHorizon.prepareNatureHorizon(scene,new URL('./sakura-horizon-painted.jpg?v=nature2-1',import.meta.url).href);
        let detail=null;
        if(params.get('natureDetail')==='1'){
          const groundMode=params.get('groundDetail'),smart=['B','C'].includes(groundMode)&&smartGroundBackend(B,scene.getEngine()),file=smart?(['E','F'].includes(params.get('integratedNature'))?'terrain-material-detail-garden.png':'terrain-material-detail-atlas.png'):'ground-microdetail.png';
          detail=new B.Texture(new URL('./'+file+'?v=1',import.meta.url).href,scene,false,smart,B.Texture.TRILINEAR_SAMPLINGMODE);made.push(detail);detail.name=smart?'Nature material detail atlas':'Nature micro ground detail';detail.gammaSpace=false;
          detail.wrapU=detail.wrapV=smart?B.Texture.CLAMP_ADDRESSMODE:B.Texture.WRAP_ADDRESSMODE;
          if(!smart)detail.uScale=detail.vScale=w.size/50;
          detail.anisotropicFilteringLevel=4;
          await new Promise((ok,no)=>{if(detail.isReady())ok();else{detail.onLoadObservable.addOnce(ok);setTimeout(()=>detail.isReady()?ok():no(Error('microdetail texture timeout')),12000)}});
          atlases.detail=detail;
        }
        const [night,ridgeArt]=await Promise.all([import(['E','F'].includes(params.get('integratedNature'))?(w.index===0&&params.get('livingNightCover')==='2'?'./nature-night-garden-cover-v2.mjs?v=living-night1':w.index===0&&params.get('livingNightCover')==='1'?'./nature-night-garden-cover.mjs?v=1':'./nature-night-garden.mjs?v=1'):'./nature-night.mjs?v=nature2-4'),import('./nature-ridge.mjs?v=1')]);
        if(startupDetail)startupDetail.horizonAndDetailAwaitMs=performance.now()-horizonStart;
        let wetShoreContact=null;
        if(params.get('wetShoreContact')==='1'&&focalProfile==='B'&&art['reed-focal']&&params.get('garden1100')!=='1'){
          try{const mod=await import('./shore-contact.mjs?v=1');wetShoreContact=mod.planWetShoreContact({layout,valley:v,world:w},raw,{enabled:true});}catch(e){wetShoreContact={ok:false,applied:false,reason:String(e.message||e)};}
        }
        let wetReedAnchor=null;
        if(wetShoreContact?.ok&&wetShoreContact.applied&&params.get('wetReedAnchor')==='1'){
          try{wetReedAnchor={module:await import('./wet-reed-anchor.mjs?v=1'),raw:raw.grass};}catch(e){wetReedAnchor={reason:String(e.message||e)};}
        }
        let wetShoreNativeAudit=null;
        if(wetShoreContact?.ok&&wetShoreContact.applied&&params.get('wetShoreNativeAudit')==='1'){
          try{wetShoreNativeAudit=(await import('./wet-contact-native.mjs?v=1')).captureWetContactNative;}catch(e){console.warn('Wet shore native audit unavailable',e);}
        }
        let horizonCapSource=null;
        if(w.index===0&&mobile&&window.classicHUD?.quality==='Ultra'&&params.get('horizonCapIntegration')==='1'&&params.get('integratedNature')==='F'){
          try{const mod=await import('./horizon-native-apply.mjs?v=1');horizonCapSource={apply:mod.applyHorizonAfterContact,raw:raw.basalt};}catch(e){horizonCapSource={reason:String(e.message||e)};}
        }
        let terrainBoxCull=null;
        if(w.index===0&&mobile&&window.classicHUD?.quality==='Ultra'&&params.get('terrainBoxCulling')==='1'&&params.get('integratedNature')==='F'&&params.get('localContact')==='1'){
          try{const mod=await import('./terrain-sector-culling.mjs?v=1');terrainBoxCull={apply:mod.applyScopedTerrainBoxCulling,capture:mod.captureTerrainBoxCulling};}catch(e){terrainBoxCull={reason:String(e.message||e)};}
        }
        let flowerRootAudit=null;
        if(w.index===0&&params.get('flowerRootAudit')==='1'&&params.get('integratedNature')==='F'){
          try{flowerRootAudit={capture:(await import('./flower-root-native.mjs?v=1')).captureFlowerRoots,raw:raw.flower};}catch(e){console.warn('Flower root diagnostic unavailable',e);}
        }
        let flowerRootFit=null;
        if(w.index===0&&params.get('flowerRootFit')==='1'&&params.get('integratedNature')==='F'){
          try{flowerRootFit={module:await import('./flower-root-fit.mjs?v=1'),raw:raw.flower};}catch(e){flowerRootFit={reason:String(e.message||e)};}
        }
        let reactorEnsemble=null;
        if(w.index===0&&params.get('reactorEnsemble')==='1'&&params.get('garden1100')!=='1'&&reactorOn(w,params)){
          try{const mod=await import('./reactor-ensemble.mjs?v=1'),scarab=scarabRuinAnchors(w),foundries=foundryAnchors(w,new Set(scarab.values())),marks=reactorAnchors(w,new Set([...scarab.values(),...foundries.values()]));reactorEnsemble={plan:mod.planReactorEnsemble({layout,valley:v,world:w},raw,{enabled:true,reactors:marks}),overlay:mod.overlayReactorEnsemble};}catch(e){reactorEnsemble={plan:{ok:false,applied:false,reason:String(e.message||e)}};}
        }
        let outletLipApply=null;
        if(w.index===0&&params.get('outletFlowPreview')==='1'&&params.get('outletPoolLip')==='1'){
          try{outletLipApply=(await import('./outlet-pool-lip.mjs?v=1')).applyPoolLipAfterOutlet;}catch(e){console.warn('Outlet pool lip unavailable',e);}
        }
        if(turboTreeFade)window.__turboPrep.phase="prepared";naturePrepared={...(terrainBoxCull?{terrainBoxCull}:{}),...(flowerRootFit?{flowerRootFit}:{}),...(flowerRootAudit?{flowerRootAudit}:{}),...(reactorEnsemble?{reactorEnsemble}:{}),...(outletLipApply?{outletLipApply}:{}),...(wetReedAnchor?{wetReedAnchor}:{}),...(wetShoreNativeAudit?{wetShoreNativeAudit}:{}),...(horizonCapSource?{horizonCapSource}:{}),wetShoreContact,id:w.id,ruinCandidate,treePlan,art,textures:atlases,valley:v,layout,garden1100,canvas,bake,night,ridgeArt,quarryLightPlans:natureArt.quarryLightPlans||[]};
        if(startupDetail){startupDetail.totalNatureMs=performance.now()-start;startupDetail.status='complete';}
        natureStatus={enabled:true,...(startupDetail?{startupDetail}:{}),westGarden:westGarden?{version:westGarden.version,bounds:westGarden.bounds,doors:westGarden.doors,routes:westGarden.routes,counts:westGarden.counts,moved:westGarden.moved,changes:westGarden.changes,groups:westGarden.groups.map(g=>({recipe:g.recipe,points:g.points.length})),planMs:westGarden.planMs,added:westGarden.added,donorCount:westGarden.donorCount,paint:village.paint}:null,architectureTerrain:ruinCandidate?.report||null,architecturePaint,treeGround:treePaint,treeRootReports:[],prepareMs:performance.now()-start,assets:Object.keys(art).length,worker:bake,horizon,worldArt:natureArt.compositionStats||null,precinct:natureArt.precinctStats||null,naturalRiverbank:natureArt.naturalRiverbank||null,focalGround:natureArt.focalGround||null,quarryApron:natureArt.quarryApron||null,quarryTerrace:natureArt.quarryTerrace||null,quarryLightPlans:natureArt.quarryLightPlans||[],meadowPatches:natureArt.meadowPatches,shorePoints:natureArt.shorePoints,meadowDecorations:decor.length,meadowFlowers:decor.filter(a=>a.asset==='flower').length,villagePrecinct:village?{version:village.version,focus:village.focus,moved:village.moved,routeCount:village.routes.length,groups:village.groups.map(g=>({x:g.x,y:g.y,points:g.points.length,anchor:g.anchor})),stones:village.stones,groundPatches:village.groundPatches,paint:village.paint||null}:null,integratedNature:integrated?{version:integrated.version,moved:integrated.moved,foundationCount:integrated.foundationCount||0,gardenGround:integrated.ground||null,gardenChanges:integrated.changes||null,focus:integrated.focus,hierarchy:hierarchyLayout.filter(a=>a.integratedRole).map(a=>({x:a.x,y:a.y,asset:a.asset,role:a.integratedRole,scale:a.integratedHeightScale})),groups:integrated.groups.map(g=>({id:g.id,x:g.x,y:g.y,anchor:g.anchor,points:g.points.length,flowers:g.points.filter(p=>p.asset==='flower').length}))}:null};
        if(precinctPaintResult)natureStatus.westPrecinctPaint=precinctPaintResult;
        if(sakuraGroundAccents)natureStatus.sakuraGroundAccents=sakuraGroundAccents;
      }catch(e){for(const t of made)t.dispose();naturePrepared=null;natureStatus={enabled:false,error:String(e.message||e)};console.warn('Nature preview fallback',e);}
    }
  }
  function natureGroundRes(valley){
    const tier=window.classicHUD?.quality;
    return valley.battleground?({Low:1024,Medium:1536,High:2048,Ultra:mobile?2048:3072}[tier]||2048):fast?1024:mobile?1536:high?3072:2048;
  }
  function paintGroundCanvas(w,valley,layout,res,natureArt=null){
    const S=valley.S,canvas=paintValley(w,valley,layout,res,natureArt);
    // A feathered dirt/moss trail follows the safe lair entry; texture only.
    if(w.index===0&&w.nightLairs?.length){
      const c=canvas.getContext('2d'),rand=seedGen(9271);c.save();c.scale(res/S,res/S);c.lineCap='round';c.lineJoin='round';
      for(const l of w.nightLairs){const dir=l.home.x>S/2?-1:1,x=dir===1?0:S,y=l.home.y,g=l.gate;
        for(const [width,rgba] of [[49,'rgba(103,94,76,.13)'],[33,'rgba(127,110,85,.18)'],[17,'rgba(142,121,92,.18)']]){
          c.strokeStyle=rgba;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(l.home.x+dir*38,y-17,g.x,g.y);c.stroke();
        }
        for(let i=0;i<66;i++){const u=rand(),px=x+(g.x-x)*u,py=y+(g.y-y)*u+Math.sin(u*5)*9+(rand()-.5)*28;c.fillStyle=i%3?'rgba(198,183,153,.16)':'rgba(61,70,51,.18)';c.beginPath();c.ellipse(px,py,1+rand()*4,1+rand()*2,rand()*3,0,Math.PI*2);c.fill();}
      }c.restore();
    }
    return canvas;
  }
  function makeLand(w,layout){
    const {n,step,samples,S}=valley,res=natureGroundRes(valley);
    const canvas=natureActive?.canvas||paintGroundCanvas(w,valley,layout,res),tex=dynamic('garden atlas',res,res);

    if(natureActive)natureActive.canvas=null;
    tex.getContext().drawImage(canvas,0,0);tex.update(false);
    tex.anisotropicFilteringLevel=4;tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
    const m=surface('moss / limestone');
    m.diffuseTexture=tex;m.diffuseColor=rgb(.94,.94,.95);m.specularColor=rgb(.012,.014,.012);
    const groundMode=new URLSearchParams(location.search).get('groundDetail');let smartGround=null;
    if(natureActive?.textures.detail&&m.detailMap){
      if(['B','C'].includes(groundMode)&&natureActive.textures.detail.name==='Nature material detail atlas')smartGround=['E','F'].includes(new URLSearchParams(location.search).get('integratedNature'))?installGardenGround(B,m,natureActive.textures.detail,groundMode,{garden:true,gardenSoft:new URLSearchParams(location.search).get('integratedNature')==='F'}):installSmartGround(B,m,natureActive.textures.detail,groundMode);
      if(!smartGround?.active){const d=m.detailMap;d.texture=natureActive.textures.detail;d.isEnabled=true;d.diffuseBlendLevel=.30;d.bumpLevel=.19;d.roughnessBlendLevel=0;window.engine2DetailSwitch=on=>{d.diffuseBlendLevel=on ? .30:0;d.bumpLevel=on ? .19:0;};}
    }
    if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('groundDetail'))window.smartGroundInspect=()=>{
      const mesh=scene.meshes.find(x=>x.material===m&&x.subMeshes?.[0]?.effect),fx=mesh?.subMeshes[0]?.effect,source=fx?.getFragmentShaderSource?.()||fx?._fragmentSourceCode||'';
      return {mode:smartGround?.plugin?.mode||'A',active:!!smartGround?.active,garden:!!smartGround?.garden||!!smartGround?.gardenSoft,gardenSoft:!!smartGround?.gardenSoft,texture:natureActive?.textures.detail?.name,dimensions:natureActive?.textures.detail?.getSize(),legacyDetail:m.detailMap?.isEnabled||false,ready:mesh?m.isReady(mesh,false):false,sourceContains:source.includes('lcTerrainDetailSampler'),samplers:fx?.getSamplers?.()||[],baseTexture:tex.getSize(),material:m.name,sectorCount:scene.meshes.filter(x=>x.material===m).length}
    };
    const data=new B.VertexData(),p=[],uv=[],idx=[],normals=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const k=j*(n+1)+i;
      p.push(i*step,samples[k],j*step);uv.push(i/n,j/n);
      if(i<n&&j<n)idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
    }
    B.VertexData.ComputeNormals(p,idx,normals,{useRightHandedSystem:true});
    if(normals[1]<0)for(let i=0;i<normals.length;i++)normals[i]*=-1;
    Object.assign(data,{positions:p,indices:idx,uvs:uv,normals});
    if(!valley.battleground)geometry('garden paths',data,m).freezeWorldMatrix();
    else{
      // Share atlas and global normals. Small static cells let Babylon cull terrain
      // beyond the camera instead of issuing the whole 177×177 landscape every frame.
      const side=n+1,cell=32;
      for(let j=0;j<n;j+=cell)for(let i=0;i<n;i+=cell){
        const wp=Math.min(cell,n-i)+1,hp=Math.min(cell,n-j)+1;
        const tile=new B.VertexData();
        tile.positions=[];tile.normals=[];tile.uvs=[];tile.indices=[];
        for(let v=0;v<hp;v++)for(let u=0;u<wp;u++){
          const k=(j+v)*side+i+u,t=v*wp+u;
          tile.positions.push(p[k*3],p[k*3+1],p[k*3+2]);tile.normals.push(normals[k*3],normals[k*3+1],normals[k*3+2]);tile.uvs.push(uv[k*2],uv[k*2+1]);
          if(u<wp-1&&v<hp-1)tile.indices.push(t,t+wp,t+1,t+1,t+wp,t+wp+1);
        }
        geometry('garden sector '+i+':'+j,tile,m).freezeWorldMatrix();
      }
    }
    // Stitch a non-playable mossy foothill shoulder to the exact terrain edge.
    // Same atlas/material; no change to any playable height or navigation.
    if(w.index===0&&w.nightLairs?.length)for(const l of w.nightLairs){
      const east=l.home.x>S/2,dir=east?-1:1,edge=east?S:0,py=l.home.y,rows=20,cols=9,positions=[],uvs=[],indices=[],normals=[];
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const v=j/rows,u=i/cols,z=py+(v-.5)*420,x=edge-dir*u*270;
        const h0=valley.land(edge,z),soft=Math.sin(Math.PI*v)**.65;
        const rise=54*Math.sin(u*Math.PI*.80)*soft,base=h0*(1-u)-5*u;
        positions.push(x,base+rise+(u>0?2*Math.sin(j*.9+i*.7)*soft*u:0),z);
        uvs.push(edge/S,z/S);
        if(i<cols&&j<rows){const k=j*(cols+1)+i,sp=cols+1;
          if(east)indices.push(k,k+sp,k+1,k+1,k+sp,k+sp+1);else indices.push(k,k+1,k+sp,k+1,k+sp+1,k+sp);}
      }
      B.VertexData.ComputeNormals(positions,indices,normals,{useRightHandedSystem:true});if(normals[1]<0)for(let i=0;i<normals.length;i++)normals[i]*=-1;
      const shoulder=new B.VertexData();Object.assign(shoulder,{positions,indices,uvs,normals});
      geometry('night hunt mountain shoulder',shoulder,m).freezeWorldMatrix();
    }
    // Connected faceted arch: flank footings stay outside the walkable boundary;
    // the overhang extends toward the lair slots only above safe body clearance.
    if(w.index===0&&w.nightLairs?.length){
      const positions=[],indices=[],colors=[],normals=[];
      const face=(pts,tone,want)=>{
        const a=B.Vector3.FromArray(pts[0]),b=B.Vector3.FromArray(pts[1]),c=B.Vector3.FromArray(pts[2]);
        let n=B.Vector3.Cross(b.subtract(a),c.subtract(a)).normalize();
        if(B.Vector3.Dot(n,B.Vector3.FromArray(want))<0){pts=[pts[0],pts[3],pts[2],pts[1]];n.scaleInPlace(-1);}
        const k=positions.length/3;for(const q of pts){positions.push(...q);colors.push(...tone,1);normals.push(n.x,n.y,n.z)}indices.push(k,k+1,k+2,k,k+2,k+3);
      };
      for(const l of w.nightLairs){
        const east=l.home.x>S/2,dir=east?-1:1,edge=east?S:0,y=l.home.y,b0=valley.land(edge,y),N=12;
        const ring=(i,outer,front)=>{const theta=i*Math.PI/N,h=Math.sin(theta),c=Math.cos(theta),r=(outer?86:59)*(1+.045*Math.sin(i*2.7+(outer?1:0))),z=y+c*r;
          const px=front?edge+dir*(6+61*Math.pow(Math.max(0,(h-.78)/.22),1.4)):edge-dir*(56+7*Math.sin(i*1.6));
          return [px,b0+(outer?96:76)*h*(1+.035*Math.sin(i*2.13)),z];};
        for(let i=0;i<N;i++){
          const theta=(i+.5)*Math.PI/N,tint=.83+.12*Math.sin(i*2.4),moss=Math.sin(theta)>.8?[.48*tint,.55*tint,.46*tint]:[.49*tint,.53*tint,.60*tint];
          face([ring(i,true,true),ring(i,false,true),ring(i+1,false,true),ring(i+1,true,true)],moss,[dir,0,0]);
          face([ring(i,true,false),ring(i+1,true,false),ring(i+1,false,false),ring(i,false,false)],moss,[-dir,0,0]);
          face([ring(i,false,true),ring(i,false,false),ring(i+1,false,false),ring(i+1,false,true)],[.22,.27,.30],[0,-Math.sin(theta),-Math.cos(theta)]);
          face([ring(i,true,true),ring(i+1,true,true),ring(i+1,true,false),ring(i,true,false)],moss,[0,Math.sin(theta),Math.cos(theta)]);
        }
        // Deep, shadowed rock behind the opening, outside the playable square.
        const x=edge-dir*106;face([[x,b0-4,y-68],[x,b0+76,y-68],[x,b0+76,y+68],[x,b0-4,y+68]],[.095,.13,.15],[dir,0,0]);
      }
      const data=new B.VertexData();Object.assign(data,{positions,indices,colors,normals});
      const mat=surface('night hunt cave basalt');mat.diffuseColor=rgb(.94,.94,.94);mat.emissiveColor=rgb(.065,.078,.093);mat.specularColor=rgb(.015,.015,.016);mat.backFaceCulling=false;
      const arch=geometry('night hunt connected stone lairs',data,mat);arch.useVertexColors=true;arch.freezeWorldMatrix();nightLairCasters.push(arch);
    }
    const skirt=surface('mountain shelf');skirt.diffuseColor=color('#62716b');
    const floor=dynamic('slate terraces',256,256),ctx=floor.getContext(),rand=seedGen(283);
    ctx.fillStyle='#828778';ctx.fillRect(0,0,256,256);
    for(let row=0;row<16;row++)for(let col=-1;col<=7;col++){
      const x=32*col+row%2*16,y=16*row;
      ctx.fillStyle=['#afab96','#bab598','#979b87','#a6aa97'][Math.floor(rand()*4)];
      ctx.fillRect(x+1,y+1,31,15);
      ctx.fillStyle='#e5d7b566';ctx.fillRect(x+2,y+1,29,1);
    }
    floor.uScale=floor.vScale=(S+2000)/265;floor.update(false);skirt.diffuseTexture=floor;
    if(w.index===0&&valley.battleground){
      // The outside slate shelf must not span the new deeper riverbed.
      // A single annulus preserves its material, UVs and draw-call count.
      const p=[],idx=[],uv=[],no=[],lo=-1000,hi=S+1000,span=S+2000;
      for(const [x0,z0,x1,z1] of [[lo,lo,hi,0],[lo,S,hi,hi],[lo,0,0,S],[S,0,hi,S]]){
        const k=p.length/3;for(const [x,z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1]]){p.push(x,-5,z);uv.push((x-lo)/span,(z-lo)/span);no.push(0,1,0)}
        idx.push(k,k+1,k+2,k+1,k+3,k+2);
      }
      const data=new B.VertexData();Object.assign(data,{positions:p,indices:idx,uvs:uv,normals:no});geometry('valley shelf',data,skirt).freezeWorldMatrix();
    }else{
      const rim=B.MeshBuilder.CreateGround('valley shelf',{width:S+2000,height:S+2000},scene);
      rim.position.set(S*.5,-5,S*.5);rim.material=skirt;rim.isPickable=false;
      rim.freezeWorldMatrix();objects.push(rim);
    }
    const wall=new B.VertexData(),verts=[],faces=[],vNormals=[];
    for(let edge=0;edge<4;edge++)for(let i=0;i<=n;i++){
      const x=[i*step,S,S-i*step,0][edge],z=[0,i*step,S,S-i*step][edge],k=verts.length/3;
      const h=valley.land(x,z);verts.push(x,h,z,x,w.index===0&&valley.battleground?Math.min(-5,h-1):-5,z);
      if(i>0)faces.push(k-2,k-1,k,k-1,k+1,k);
    }
    B.VertexData.ComputeNormals(verts,faces,vNormals);
    Object.assign(wall,{positions:verts,indices:faces,normals:vNormals});
    const apronParams=new URLSearchParams(location.search),apronQA=w.index===0&&valley.battleground&&apronParams.get('edgeApronQA')==='1',apronEnabled=w.index===0&&valley.battleground&&apronParams.get('edgeApron')==='1';
    const apron=apronEnabled||apronQA?new B.VertexData():null;
    if(apron)Object.assign(apron,makeTerrainEdgeApron({n,S,step,samples,normals}));
    const bank=geometry('cutaway banks',apronEnabled?apron:wall,apronEnabled?m:skirt);bank.freezeWorldMatrix();
    if(apronQA){
      window.terrainEdgeApronQA={meshId:bank.uniqueId,apply:on=>{
        (on?apron:wall).applyToMesh(bank);
        if(!on&&bank.isVerticesDataPresent(B.VertexBuffer.UVKind))bank.removeVerticesData(B.VertexBuffer.UVKind);
        bank.material=on?m:skirt;bank.refreshBoundingInfo();return bank.uniqueId;
      }};
    }
  }
  // Continuous foothills with staggered ridgelines. The low edge leaves room for the outer village.
  let natureRidgeMaterial=null,natureEmbeddedPeaks=0;
  function makeRidges(layout){
    const S=valley.S,rand=seedGen(171),p=[],c=[],idx=[],normals=[];
    const steps=90,rows=11;
    for(let side=0;side<4;side++)for(let i=0;i<=steps;i++){
      const t=i/steps,along=t*S;
      const ridge=145+70*Math.sin(t*20+side)+28*Math.cos(t*51-side)+55*rand();
      for(let j=0;j<=rows;j++){
        const u=j/rows,depth=92+u*730,spread=along+(2*t-1)*depth+(i&&i<steps?rand()*22:0);
        const k=p.length/3;
        const h=-7+Math.max(0,Math.sin(Math.PI*u))*(ridge+u*70+25*Math.sin(i*.78+j*.9)+rand()*41);
        const x=[spread,S+depth,S-spread,-depth][side],z=[-depth,spread,S+depth,S-spread][side];
        p.push(x,h,z);
        const snow=Math.max(0,Math.min(1,(h-237)/100)),b=.85+rand()*.16;
        c.push((.19+u*.19+snow*.39)*b,(.32+u*.11+snow*.33)*b,(.29+u*.25+snow*.27)*b,1);
        if(i&&j)idx.push(k-rows-2,k-1,k,k-rows-2,k,k-rows-1);
      }
    }
    if(natureActive?.ridgeArt){const softened=natureActive.ridgeArt.softenRidges(p,c,steps,rows),embedded=natureActive.ridgeArt.embedExteriorPeaks(softened.positions,softened.colors,layout,S);p.splice(0,p.length,...embedded.positions);c.splice(0,c.length,...embedded.colors);natureEmbeddedPeaks=embedded.embedded;}
    const data=new B.VertexData();
    B.VertexData.ComputeNormals(p,idx,normals,{useRightHandedSystem:true});
    if(normals[4]<0)for(let i=0;i<normals.length;i++)normals[i]*=-1;
    Object.assign(data,{positions:p,indices:idx,colors:c,normals});
    const mesh=geometry('cedar ridges',data,surface('mountain strata'));
    if(natureActive){mesh.receiveShadows=false;natureRidgeMaterial=mesh.material;natureRidgeMaterial.specularColor=rgb(.005,.007,.009);natureRidgeMaterial.emissiveColor=rgb(.019,.026,.029);}
    mesh.useVertexColors=true;mesh.freezeWorldMatrix()
  }
  function makeRiver(smoothShore=false) {
    const rand=seedGen(5438);
    water=dynamic('river reflection',256,512);
    let g=water.getContext();
    const gradient=g.createLinearGradient(0,0,256,0);
    const recessed=smoothShore&&!!valley.battleground;
    const stationaryBed=natureActive&&recessed&&riverbedProfile(new URLSearchParams(location.search).get('naturalRiverbank')).paint;
    const tones=natureActive&&recessed?[[0,'#b2ad90'],[.075,'#9ca78a'],[.15,'#82a99a'],[.24,'#528980'],[.36,'#3b6969'],[.48,'#27505a'],[.52,'#294f58'],[.64,'#3b6767'],[.76,'#568b80'],[.86,'#83a89a'],[.94,'#9fad92'],[1,'#b5b69a']]:recessed?[[0,'#b3bda0'],[.075,'#91b59c'],[.15,'#6baba1'],[.25,'#377f89'],[.36,'#205868'],[.48,'#154054'],[.52,'#133d52'],[.64,'#225e71'],[.76,'#397f87'],[.86,'#79aaa1'],[.94,'#97ba9e'],[1,'#bac9a8']]:[[0,'#91c5a1'],[.2,'#469397'],[.51,'#227087'],[.76,'#3b979a'],[1,'#b6c995']];
    for(const [k,c] of tones)gradient.addColorStop(k,c);
    g.fillStyle=gradient;g.fillRect(0,0,256,512);
    const riverProfile=new URLSearchParams(location.search).get('riverArt');if(natureActive&&recessed&&['A','B','C'].includes(riverProfile))g.putImageData(new ImageData(riverPigmentPixels(256,512,riverProfile),256,512),0,0);
    // Broken reflections of the bright sky and shaded banks, elongated with the current.
    for(let i=0;i<(recessed?240:370);i++){
      const x=rand()*256,y=rand()*512;
      const shallow=Math.abs(x/256-.5)*2;
      g.fillStyle=recessed?(i%3?'rgba(207,246,232,'+(.05+.22*shallow)+')':'#153e5945'):(i%3?'#ccf9eb43':'#12547347');
      g.beginPath();g.ellipse(x,y,rand()*1.8+.45,4+rand()*15,.14*rand(),0,TAU);g.fill();
    }
    for(const x of [19,237]){
      for(let i=0;i<(recessed?52:85);i++){
        g.fillStyle=recessed?'#d3f3df66':'#d7ffde99';g.fillRect(x+rand()*17-8,rand()*512,rand()*3,rand()*28);
      }
    }
    if(recessed){
      // Visible submerged pebbles and broken caustic arcs only in the shallows.
      // All detail stays in the one existing animated texture.
      for(let i=0;i<140;i++){
        const side=i%2?-1:1,x=128+side*(73+rand()*43),y=rand()*512,rx=1.3+rand()*3.7,ry=3+rand()*5;
        const angle=rand()*.5;if(stationaryBed)continue;g.fillStyle=['#526e6780','#b4b99d5e','#46685f62'][i%3];g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.fill();
        if(i%3===0){g.strokeStyle='#d2ece45c';g.lineWidth=.8;g.beginPath();g.ellipse(x+1,y-1,rx+2,ry+3,.12,Math.PI*.1,Math.PI*.8);g.stroke();}
      }
      if(!stationaryBed)for(const side of [-1,1]){
        g.strokeStyle=natureActive&&new URLSearchParams(location.search).get('natureComposition')==='1'?'#57786b21':'#173e4b62';g.lineWidth=2;g.beginPath();
        for(let y=0;y<=512;y+=4){const x=128+side*(89+2.8*Math.sin(y*Math.PI/64)+1.1*Math.sin(y*Math.PI/16));y?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
      }
    }
    if(natureActive&&recessed){
      // Small irregular sandy/shallow glints remain within the existing strip.
      for(const side of [-1,1])for(let i=0;i<64;i++){
        const x=128+side*(92+rand()*26),y=rand()*512,r=5+rand()*9,glint=g.createRadialGradient(x,y,0,x,y,r);
        glint.addColorStop(0,i%3===0?'#c8c7a967':'#a1b5a94d');glint.addColorStop(1,'#b5bda000');
        g.save();g.translate(x,y);g.scale(.65,1.5);g.translate(-x,-y);g.fillStyle=glint;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
      }
    }
    if(smoothShore){
      // Feather both sides of the same animated atlas, including highlights.
      g.save();g.globalCompositeOperation='destination-in';
      const edge=g.createLinearGradient(0,0,256,0);
      const opacity=stationaryBed?[[0,0],[.045,.06],[.10,.25],[.18,.43],[.29,.72],[.45,.97],[.55,.97],[.71,.72],[.82,.43],[.90,.25],[.955,.06],[1,0]]:recessed?[[0,0],[.045,.10],[.10,.40],[.18,.66],[.29,.85],[.45,.97],[.55,.97],[.71,.85],[.82,.66],[.90,.40],[.955,.10],[1,0]]:[[0,0],[.035,.12],[.09,.55],[.17,1],[.83,1],[.91,.55],[.965,.12],[1,0]];
      for(const [u,a] of opacity)edge.addColorStop(u,'rgba(255,255,255,'+a+')');
      g.fillStyle=edge;g.fillRect(0,0,256,512);g.restore();water.hasAlpha=true;
    }
    water.update(false);water.wrapV=B.Texture.WRAP_ADDRESSMODE;water.wrapU=B.Texture.CLAMP_ADDRESSMODE;
    const mat=riverMat=surface('jade river');
    mat.diffuseTexture=water;mat.emissiveColor=rgb(.012,.045,.051);mat.alpha=recessed?.96:.85;
    if(smoothShore)mat.useAlphaFromDiffuseTexture=true;
    mat.specularColor=rgb(.22,.31,.34);mat.specularPower=32;
    const d=new B.VertexData(),p=[],uv=[],idx=[],normals=[];
    for(let i=0;i<=180;i++){
      const t=(valley.S+150)*i/180-75,o=valley.stream(t);
      for(const a of [-1,1]){
        p.push(o.x+a*31,-.85,o.y-a*31);uv.push((a+1)/2,i/15);normals.push(0,1,0);
      }
      const k=i*2;if(i)idx.push(k-2,k-1,k,k-1,k+1,k);
    }
    Object.assign(d,smoothShore?shorelineRiverGeometry(valley):{positions:p,indices:idx,normals,uvs:uv});
    const riverMesh=geometry('river of lanterns',d,mat);riverMesh.freezeWorldMatrix();
    const smartProfile=new URLSearchParams(location.search).get('smartRiver');
    if(smoothShore&&nextRiver5()&&!smartProfile){
      const tide=installSmartRiverShader(B,mat,'B',true);
      if(tide.active)riverMesh.metadata={...riverMesh.metadata,nextTide:true};
    }else if(natureActive&&recessed&&['A','B'].includes(smartProfile)){
      const focal=new URLSearchParams(location.search).get('focalBridge');if(['A','B'].includes(focal)){const bridge=valley.bridges[1],rocks=(natureActive?.layout||[]).filter(a=>a.shoreToken&&a.asset==='crag'&&Math.hypot(a.x-bridge.x,a.y-bridge.y)<450);riverMesh.setVerticesData('lcRiverField',buildFocalField(d.positions,valley,bridge,rocks),false,4);}
      const tide=smoothShore&&nextRiver5();
      const smart=['A','B'].includes(focal)?installFocalRiverShader(B,mat,smartProfile,tide):installSmartRiverShader(B,mat,smartProfile,tide);
      if(tide&&smart.active)riverMesh.metadata={...riverMesh.metadata,nextTide:true};
      if(smart.active&&new URLSearchParams(location.search).get('smartRiverLab')==='1'){
        window.smartRiverSelect=mode=>smart.plugin.select(mode);
        window.smartRiverInspect=()=>{const fx=riverMesh.subMeshes[0]?.effect,src=fx?.getFragmentShaderSource?.()||fx?._fragmentSourceCode||'';return {active:true,mode:smart.plugin.mode,ready:mat.isReady(riverMesh,false),defines:fx?.defines||'',sourceContains:src.includes('lcRiverNoise'),noNewSampler:!src.includes('lcRiverSampler'),vertices:riverMesh.getTotalVertices(),indices:riverMesh.getTotalIndices(),material:mat.getClassName()}}
      }
    }
    foam=dynamic('cascade',128,128);g=foam.getContext();
    g.fillStyle='#82cdd1';g.fillRect(0,0,128,128);
    for(let i=0;i<75;i++){g.fillStyle='#e2fffad0';g.fillRect(rand()*128,rand()*128,rand()*3,rand()*50)}
    foam.update(false);foam.wrapU=foam.wrapV=B.Texture.WRAP_ADDRESSMODE;
  }
  // Render only the three original crossing meshes. Damage removes railing
  // portions; a closed span shows the water and the stone fragments underneath.
  // Repair reveals actual sections of the original deck as construction proceeds.
  function bridgeExtras(b,mat){
    const xyz=(l,r,y)=>[b.x+b.c*l+b.s*r,y,b.y+b.s*l-b.c*r];
    // The continuous shore-aware river already lies beneath the complete
    // deck. Removing the span exposes that very mesh, not a duplicate decal.
    const r=seedGen(Math.floor(b.x+b.y*13)),d=new B.VertexData(),positions=[],indices=[],colors=[],normals=[];
    const tri=(a,c,v,col)=>{const n=positions.length/3;positions.push(...a,...c,...v);indices.push(n,n+1,n+2);for(let i=0;i<3;i++)colors.push(...col,1)};
    for(let i=0;i<10;i++){
      const l=(i%2?1:-1)*(27+r()*24),x=(r()-.5)*69,y=1.2+r()*1.3,h=2.7+r()*3.9,rx=3.8+r()*4,rz=3+r()*4;
      const a=xyz(l-rx,x-rz,y),c=xyz(l+rx,x-rz*.65,y),v=xyz(l+rx*.7,x+rz,y),e=xyz(l-rx*.72,x+rz*.72,y),top=xyz(l+(r()-.5)*rx,x+(r()-.5)*rz,y+h);
      tri(a,c,top,[.47,.47,.42]);tri(c,v,top,[.55,.56,.51]);tri(v,e,top,[.36,.39,.37]);tri(e,a,top,[.64,.62,.52]);
    }
    B.VertexData.ComputeNormals(positions,indices,normals,{useRightHandedSystem:true});Object.assign(d,{positions,indices,colors,normals});
    const rubble=geometry('crossing stone debris',d,mat);rubble.useVertexColors=true;rubble.freezeWorldMatrix();rubble.setEnabled(false);
    return {rubble};
  }

  // One pooled, instanced irregular masonry shard, shared by all three
  // crossings. No particle emitter, physics body, per-piece material or shadow
  // caster. Allocate on first damage, or preflight once before the match.
  function makeBridgeFragmentBatch(mat){
    const data=new B.VertexData(),positions=[],indices=[],colors=[],normals=[];
    const rim=[[-.48,-.30],[-.22,-.48],[.36,-.44],[.52,-.11],[.38,.39],[.02,.48],[-.41,.33],[-.53,.06]];
    const ring=(y,f,dx=0,dz=0)=>rim.map(([x,z])=>[x*f+dx,y,z*f+dz]);
    const lower=ring(-.45,.77),mid=ring(0,1),upper=ring(.46,.78,.04,-.03);
    function face(v,shade){
      const k=positions.length/3;for(const p of v){positions.push(...p);colors.push(shade,shade*.986,shade*.90,1)}
      for(let i=1;i<v.length-1;i++)indices.push(k,k+i,k+i+1);
    }
    face(upper.slice().reverse(),.79);face(lower,.49);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      face([lower[i],lower[j],mid[j],mid[i]],.50+(i%3)*.065);
      face([mid[i],mid[j],upper[j],upper[i]],.61+(i%3)*.065);
    }
    B.VertexData.ComputeNormals(positions,indices,normals,{useRightHandedSystem:true});Object.assign(data,{positions,indices,colors,normals});
    const mesh=geometry('bridge-current-fragments',data,mat);mesh.useVertexColors=true;mesh.receiveShadows=false;
    mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix();
    const matrices=new Float32Array(3*24*16);
    mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceCount=0;mesh.setEnabled(false);
    return {mesh,matrices,scale:new B.Vector3(),position:new B.Vector3(),rot:new B.Quaternion(),matrix:new B.Matrix()};
  }
  async function preflightBridgeFragments(){
    if(!bridgeState||!bridgeVisuals.length)return false;
    bridgeFragments??=makeBridgeFragmentBatch(bridgeVisuals[0].mesh.material);
    const f=bridgeFragments;
    try{f.mesh.thinInstanceCount=1;await f.mesh.material.forceCompilationAsync(f.mesh,{useInstances:true});}
    finally{f.mesh.thinInstanceCount=0;f.mesh.setEnabled(false);}
    return true;
  }
  function syncBridgeDebris(v){
    if(!bridgeState)return;
    const t=v.time||0,width=v.cw/v.scale,height=v.ch/v.scale;
    let count=0;
    for(const q of bridgeVisuals){
      const b=bridgeState.bridges[q.id];
      const pieces=advanceBridgeDebris(q,b,t,valley);
      for(const piece of pieces){
        const a=sampleBridgeDebris(piece,t,valley);if(!a)continue;
        const dx=a.x-v.cam.x,dz=a.z-v.cam.y;
        if(Math.abs(dx*v.ca+dz*v.sa)>width*.5+32||Math.abs((dx*v.sa-dz*v.ca)*(v.sin||.65))>height*.57+52)continue;
        bridgeFragments??=makeBridgeFragmentBatch(q.mesh.material);
        const f=bridgeFragments,k=count++*16;
        f.scale.set(piece.size*a.scale,piece.thickness*a.scale,piece.size*.7*a.scale);
        f.position.set(a.x,a.y,a.z);B.Quaternion.RotationYawPitchRollToRef(a.yaw,a.pitch,a.roll,f.rot);
        B.Matrix.ComposeToRef(f.scale,f.rot,f.position,f.matrix);f.matrix.copyToArray(f.matrices,k);
      }
    }
    if(bridgeFragments){const f=bridgeFragments;f.mesh.thinInstanceCount=count;f.mesh.setEnabled(count>0);if(count)f.mesh.thinInstanceBufferUpdated('matrix');}
  }
  function syncBridgeVisuals(){
    if(!bridgeState)return;
    for(const q of bridgeVisuals){
      const b=bridgeState.bridges[q.id],phase=b.phase,broken=phase==='closed'||phase==='repairing',step=broken?Math.min(3,Math.floor(b.repair*4)):0;
      const wear=bridgeWearLevel(b);
      const variant=broken?(phase==='repairing'?'repairing':'closed'):wear?'damaged':'intact';
      const assembly=q.assembly?bridgeAssemblyFrame(q.assembly,b):null;
      const key=variant+':'+step+':'+wear+(assembly?':'+assembly.key:'');
      if(q.key===key)continue;q.key=key;q.variant=variant;
      const gap=broken?Math.max(12,44-step*10):0,out=assembly?assembly.indices:[],P=q.data.positions,I=q.data.indices;
      const l=i=>(P[i*3]-b.x)*b.c+(P[i*3+2]-b.y)*b.s;
      const missing=broken?null:bridgeWearRailGroups(wear);
      if(!assembly)for(let j=0;j<I.length;j+=3){
        const a=I[j],c=I[j+1],v=I[j+2],ls=[l(a),l(c),l(v)],lo=Math.min(...ls),hi=Math.max(...ls),center=(lo+hi)*.5;
        if(broken&&lo<gap&&hi>-gap)continue;
        // Missing individual rail panels only; an open span keeps its full walkable deck.
        if(!broken&&wear&&j/3>=BRIDGE_DECK_TRIANGLES&&missing.includes(Math.floor((j/3-BRIDGE_DECK_TRIANGLES)/10)))continue;
        out.push(a,c,v);
      }
      const colors=q.data.colors.slice();
      if(wear||broken)for(let i=0;i<P.length/3;i++){
        const z=l(i),near=Math.abs(z)<(broken?gap+18:50);
        if(!near)continue;
        let factor=broken?.76:1-wear*.022;
        // Authored 88 vertices per deck segment: first 48 are tile seam /
        // slab quads. Accent individual joints and fractured stone corners;
        // never move vertices or remove walkable triangles before closure.
        if(!broken&&i<16*88){
          const row=Math.floor(i/88),local=i%88,k=Math.floor(local/12);
          if(local<48&&(row*7+k*3)%11<wear){
            factor*=local%12<8?.70:(local%4===0?.62:.84);
          }
        }
        for(let c=0;c<3;c++)colors[i*4+c]*=factor;
      }
      q.mesh.setIndices(out,null,false);q.mesh.setVerticesData(B.VertexBuffer.ColorKind,colors,false);
      q.wear=wear;q.triangles=out.length/3;q.rubble.setEnabled(broken&&step<3);
    }
  }
  function makeBattlegroundBridges(worldIndex){
    const p=valley.bridges.filter(o=>valley.battleground?.coverage(o.x,o.y)>.94);
    deckBridges=p;
    if(!p.length)return;
    const mat=surface('river crossings: stone and vermilion');
    mat.specularColor=rgb(.025,.02,.012);
    for(const b of p){
      const focal=new URLSearchParams(location.search).get('focalBridge')==='B'&&valley.bridges.indexOf(b)===1;
      const premiumRails=worldIndex===0&&!focal&&new URLSearchParams(location.search).get('premiumRails')==='1';
      const d=new B.VertexData(),m=battlegroundBridge(valley,b,{premiumRails});
      Object.assign(d,m);d.normals=[];
      B.VertexData.ComputeNormals(d.positions,d.indices,d.normals,{useRightHandedSystem:true});
      // Arrow of the bridge frame can reverse the top normal at mirrored crossings.
      if(d.normals[1]<0){for(let i=0;i<d.normals.length;i++)d.normals[i]*=-1;}
      if(new URLSearchParams(location.search).get('bridgeNormals')==='1'&&d.positions.length===2728*3)d.normals=correctBridgeSideNormals(d.positions,d.normals);
      if(focal)Object.assign(d,woodDeckArt(d,b));
      const bridgeMat=focal?surface('focal timber bridge'):mat;if(focal)bridgeMat.specularColor=rgb(.025,.018,.012);
      const mesh=geometry('vermilion stone crossing',d,bridgeMat);mesh.useVertexColors=true;mesh.freezeWorldMatrix();bridgeCasters.push(mesh);
      if(bridgeState){const id=valley.bridges.indexOf(b),extras=bridgeExtras(b,mat),assemblyRequested=worldIndex===0&&new URLSearchParams(location.search).get('bridgeAssembly')==='1',assembly=assemblyRequested?prepareBridgeAssembly(d,b):null;bridgeVisuals.push({id,mesh,data:{positions:d.positions,indices:d.indices,colors:d.colors},variant:'intact',key:assembly?'intact:0:0:wear:0':'intact:0:0',triangles:d.indices.length/3,assemblyRequested,assembly,...extras});}
    }
  }
  function lightPanels(info,kind,excludeShrineRoof=false){
    const lantern=kind==='lantern',building=['castle','shrine','house','merchant','inn','villa','forge'].includes(kind);
    const source=info.data;if(!lantern&&!building||!source.colors||!source.normals)return null;
    // Extract only existing warm side-facing panels. No edits to source asset; no glowing roofs or walls.
    const P=source.positions,N=source.normals,C=source.colors,I=source.indices;
    const isPanel=i=>{
      const y=(P[i*3+1]-info.minY)/info.h,r=C[i*4],g=C[i*4+1],b=C[i*4+2];
      if(Math.abs(N[i*3+1])>.62)return false;
      if(lantern)return y>.57&&y<.88&&r>.74&&g>.34&&g<.73&&b<.38;
      return y>.20&&y<.62&&r>.73&&g>.46&&g<.85&&b<.43&&
       Math.max(Math.abs(P[i*3]-info.cx),Math.abs(P[i*3+2]-info.cz))>info.span*.22;
    };
    const roofGuard=excludeShrineRoof&&kind==='shrine'?prepareShrineRoofGlow(info,isPanel):null;
    if(roofGuard)natureStatus.shrineRoofGlow={ok:roofGuard.ok,reason:roofGuard.reason||null,report:roofGuard.report||null};
    const d=new B.VertexData(),p=[],n=[],indices=[],lookup=new Map();
    for(let j=0;j<I.length;j+=3){
      const face=[I[j],I[j+1],I[j+2]];
      if(!face.every(isPanel)||roofGuard?.ok&&roofGuard.exclude(j))continue;
      for(const i of face){
       if(!lookup.has(i)){
        lookup.set(i,p.length/3);const offset=info.h*.0018;
        for(let k=0;k<3;k++){p.push(P[i*3+k]+N[i*3+k]*offset);n.push(N[i*3+k])}
       }
       indices.push(lookup.get(i));
      }
    }
    if(indices.length<3)return null;
    d.positions=p;d.normals=n;d.indices=indices;return d;
  }
  let naturePools=null,villageRuinMat=null,livingNightCoverActive=false,mineralGlow=null;
  function refineArch222Candidate(candidate,source,key,a,terrain){
    if(!useArch222||!candidate?.ok)return candidate;
    const before=candidate,site={x:a.x,z:a.y},original=before.data,M=before.matrix;
    const protectedMetadata={x:a.x,z:a.y,r:a.r,height:a.height,angle:a.angle,asset:a.asset};
    const srcAudit=auditArchitectureMesh(original,{triangleBudget:original.indices.length/3,atlasPolicy:'range'});
    const revised=refine044Architecture(before,source,{kind:key,site,terrain:(x,z)=>terrain.height(x,z)});
    natureStatus.arch222??={};
    if(!revised?.ok){natureStatus.arch222[key]={ok:false,reason:revised?.reason||'adapter rejected',srcAudit};return before;}
    const P=original.positions;let radius=0;for(let i=0;i<P.length;i+=3){const x=M[0]*P[i]+M[4]*P[i+1]+M[8]*P[i+2]+M[12],z=M[2]*P[i]+M[6]*P[i+1]+M[10]*P[i+2]+M[14];radius=Math.max(radius,Math.hypot(x-a.x,z-a.y));}
    const env=revised.report.architecture222.baseBounds;
    const audit=validateModularArchitecture(original,revised.data,{matrix:M,candidateMatrix:revised.matrix,anchor:{x:a.x,z:a.y,radius},collisionBefore:protectedMetadata,collisionAfter:protectedMetadata,allowVisual:(x,z,y)=>x>=env[0][0]-.0002&&x<=env[1][0]+.0002&&z>=env[0][2]-.0002&&z<=env[1][2]+.0002&&y>=env[0][1]-.0002&&y<=env[1][1]+.0002,triangleBudget:original.indices.length/3,tolerance:.0002,atlasPolicy:'range'});
    const m=audit.mesh,nonRegression=m.degenerate<=srcAudit.degenerate&&m.inverted<=srcAudit.inverted&&m.normalOutliers<=srcAudit.normalOutliers;
    const accepted=!audit.outside&&!audit.maskViolations&&!audit.expansion&&nonRegression&&revised.report.architecture222.unchangedFoundation;
    natureStatus.arch222[key]={ok:accepted,reason:accepted?null:'mesh/bounds regression',srcAudit,audit,protectedMetadata,report:revised.report.architecture222};
    return accepted?revised:before;
  }
  function populate(layout,worldIndex,w,params){
    const stone=surface('painted basalt'),wood=surface('cedar and lacquer'),leaf=surface('garden foliage');
    stone.specularColor=rgb(.035,.036,.049);wood.specularColor=rgb(.092,.056,.04);wood.specularPower=36;
    leaf.specularColor=rgb(.022,.03,.018);leaf.emissiveColor=rgb(.012,.019,.01);
    const spray=surface('cascade foam');spray.diffuseTexture=foam;spray.alpha=.9;
    const grouped=new Map();let precinctRuin=null,legacyRuins=null,ordinaryShrineGround=null;
    // Two original interior sites only; use exact paired native source and terrain contact.
    if(params.get('westPrecinctRuin')==='1'&&worldIndex===0&&natureActive){
      const sites=layout.filter(a=>isRuinContactSite(a)),info=library.get('ruin'),donor=library.get('ruin-architect'),results=[];
      if(sites.length===2&&info&&donor)for(const a of sites){
        const matrix=ruinContactMatrix(valley,a,info),nativeTerrain=createNativeTerrainHeight(B,scene,{x:a.x,z:a.y,radius:130});
        const result=buildPrecinctRuin({terrain:{...valley,land:(x,z)=>nativeTerrain.height(x,z)??NaN},site:a,source:info.data,donor:donor.data,matrix,uvHelper:foundationMaterialUV});
        results.push({site:ruinContactSite(a),result,terrainMeshes:nativeTerrain.terrainMeshes});
      }
      const pairOK=results.length===2&&new Set(results.map(q=>q.site.id)).size===2&&results.every(q=>q.result.ok);
      const equivalent=pairOK&&Object.keys(results[0].result.data).every(k=>{const a=results[0].result.data[k],b=results[1].result.data[k];return a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));});
      if(pairOK&&equivalent){precinctRuin={data:results[0].result.data,sites:new Map(results.map(q=>[q.site.id,q.result]))};}
      natureStatus.westPrecinctRuin={ok:!!precinctRuin,geometryByteEquivalent:!!equivalent,sites:results.map(q=>({id:q.site.id,ok:q.result.ok,reason:q.result.reason||null,report:q.result.report||null,terrainMeshes:q.terrainMeshes}))};
    }
    // Scoped correction for BOTH verified legacy floating platforms. Different
    // actual slopes require separate in-place geometry batches, never copy a
    // foundation to another site. All-or-nothing preflight, default off.
    if(params.get('legacyRuinContact')==='1'&&params.get('westPrecinctRuin')==='1'&&worldIndex===0&&natureActive){
      const sites=layout.filter(a=>legacyRuinSite(a)),info=library.get('ruin'),donor=library.get('ruin-architect'),results=[];
      if(sites.length===2&&info&&donor)for(const a of sites){
        const matrix=legacyRuinMatrix(valley,a,info),nativeTerrain=createNativeTerrainHeight(B,scene,{x:a.x,z:a.y,radius:130});
        const result=nativeTerrain.terrainMeshes?.length?buildLegacyRuin({terrain:{...valley,land:(x,z)=>nativeTerrain.height(x,z)??NaN},site:a,source:info.data,donor:donor.data,matrix,uvHelper:foundationMaterialUV}):{ok:false,reason:'native mesh missing'};
        results.push({site:legacyRuinSite(a),result,terrainMeshes:nativeTerrain.terrainMeshes});
      }
      const pairOK=results.length===2&&new Set(results.map(q=>q.site.id)).size===2&&results.every(q=>q.result.ok);
      if(pairOK)legacyRuins=new Map(results.map(q=>[q.site.id,q.result]));
      natureStatus.legacyRuinContact={ok:pairOK,additionalOpaqueBatches:pairOK?2:0,sites:results.map(q=>({id:q.site.id,ok:q.result.ok,reason:q.result.reason||null,matrix:q.result.matrix,report:q.result.report||null,terrainMeshes:q.terrainMeshes}))};
    }
    // Exact ordinary shrine pair, independent native terrain inputs; one common
    // conservative underside geometry. Existing ordinary batch remains unchanged.
    if(params.get('ordinaryShrineGround')==='1'&&worldIndex===0&&natureActive){
      const sites=layout.filter(a=>ordinaryShrineSite(a)),info=library.get('shrine'),inputs=[];
      if(sites.length===2&&info)for(const a of sites){const nativeTerrain=createNativeTerrainHeight(B,scene,{x:a.x,z:a.y,radius:130}),matrix=ordinaryShrineMatrix(valley,a,info);
        inputs.push({site:a,matrix,height:(x,z)=>nativeTerrain.height(x,z)??NaN,nativeTerrainMeshes:nativeTerrain.terrainMeshes});}
      const result=buildOrdinaryShrinePair({source:info?.data,sites:inputs});
      if(result.ok)ordinaryShrineGround=result;
      natureStatus.ordinaryShrineGround={ok:result.ok,reason:result.reason||null,report:result.report||null};
    }
    const natureMats={};
    // Exact opt-in only for the two already-authorized visual-only ore batches
    // and the existing v2 night pool. Shared wood/stone materials are untouched.
    if(worldIndex===0&&params.get('mineralOutcrops')==='1'&&params.get('mineralGlow')==='1'&&params.get('livingNightCover')==='2'&&livingNightCoverActive&&['jade','amethyst'].every(k=>buildMineralOutcrop(k,library.get(k)?.data).ok)){
      const material=wood.clone('Living Night / mineral internal glow');material.maxSimultaneousLights=wood.maxSimultaneousLights;
      const tex=B.RawTexture.CreateRGBATexture(mineralGlowPixels(params.get('livingNightPalette')==='1'),16,2,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE);
      tex.name='Living Night / mineral emission ramp';tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.level=0;
      material.emissiveTexture=tex;material.emissiveColor=rgb(0,0,0);materials.push(material);textures.push(tex);
      mineralGlow={material,tex,enabled:true,level:0,warmup:[],living:params.get('livingNightPalette')==='1'};
    }
    if(natureActive&&natureActive.night){const extra=quarryPoolEntries(natureActive.quarryLightPlans||[]),poolLayout=extra.length?layout.concat(extra):layout;naturePools=livingNightCoverActive?natureActive.night.createNatureLanternPools(B,scene,poolLayout,valley,{world:w,coverFireflies:true,mineralGlow:!!mineralGlow,livingPalette:params.get('livingNightPalette')==='1'}):natureActive.night.createNatureLanternPools(B,scene,poolLayout,valley);}
    if(natureActive){
      for(const [name,atlasName] of Object.entries({tree:'tree',green:'green',rock:'rock',limestone:'rock'})){
        const m=surface('Nature preview / '+name);m.diffuseTexture=natureActive.textures[atlasName];
        if(atlasName==='rock'){m.diffuseColor=name==='limestone'?rgb(.77,.82,.84):rgb(.90,.93,.94);m.specularColor=rgb(.023,.025,.026);m.specularPower=24;}
        else{m.specularColor=leaf.specularColor.clone();m.emissiveColor=leaf.emissiveColor.clone();m.useAlphaFromDiffuseTexture=true;m.alphaCutOff=.44;m.transparencyMode=B.Material.MATERIAL_ALPHATEST;}
        natureMats[name]=m;
      }
    }
    let codex228Site=null;
    if(worldIndex===0&&params.get('codex228House')==='1'){const r=codex228HouseGuard(layout,library.get('house'),library.get('house-codex228'),natureActive?.art?.house);natureStatus.codex228House=r.ok?r.report:{requested:true,ok:false,applied:false,reason:r.reason};if(r.ok)codex228Site=r.site;}
    const variantBases={'ruin-architect':'ruin','ruin-smart':'ruin','reed-focal':'grass','lantern-focal':'lantern',limestone:'crag',basalt:'crag',cedar:'bush',vermilion:'bush','sakura-rich':'sakura','maple-rich':'maple','sakura-landmark':'sakura'};
    const variantTints={limestone:[1.16,1.14,.97],basalt:[.84,.76,.91],cedar:[.75,1.06,.86],vermilion:[1.23,.81,.66]};
    for(const a of layout){
      if(natureActive?.ridgeArt?.isExteriorRidgePeak(a,valley.S))continue;
      let key=library.has(a.asset)?a.asset:(a.asset==='bridge'?null:'crag');
      if(!key||!library.has(key))continue;
      if(key==='ruin'&&natureActive&&new URLSearchParams(location.search).get('premiumPrecinct')==='1'&&library.has('ruin-smart')&&Math.hypot(a.x-1230,a.y-816)<.001)key='ruin-smart';
      if(key==='ruin'&&natureActive&&new URLSearchParams(location.search).get('architectRuin')==='1'&&library.has('ruin-architect')&&Math.hypot(a.x-1322.2254839696195,a.y-914.641624241664)<.001)key='ruin-architect';
      if(natureActive&&new URLSearchParams(location.search).get('focalBridge')==='B'){
        const b=valley.bridges[1],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(key==='grass'&&a.shoreToken&&(d<320||a.shoreRootReed===true)&&natureActive.art['reed-focal'])key='reed-focal';
        if(key==='lantern'&&Math.abs(d-Math.hypot(88,48))<.05&&library.has('lantern-focal'))key='lantern-focal';
      }
      const variantX=a.reactorEnsembleSourceX??(a.gardenRole==='connected-ledge'?a.gardenSourceX:a.x),variantY=a.reactorEnsembleSourceY??(a.gardenRole==='connected-ledge'?a.gardenSourceY:a.y);
      if(valley.battleground?.coverage(variantX,variantY)>.42){
        const t=valley.battleground.theme(variantX,variantY);
        if(key==='crag'&&Math.abs(t)>.14)key=t>0?'basalt':'limestone';
        if(key==='bush'&&Math.abs(t)>.14)key=t>0?'vermilion':'cedar';
      }
      if(natureActive&&['sakura','maple'].includes(key)){
        if(key==='sakura'&&Math.hypot(a.x-1047.4931018714735,a.y-2279.8348831050707)<.001)key='sakura-landmark';
        else {const S=modernWorld.size,xx=Math.round(Math.min(a.x,S-a.x)),yy=Math.round(Math.min(a.y,S-a.y));if(((Math.imul(xx,73856093)^Math.imul(yy,19349663))>>>0)%100<43)key+='-rich';}
      }
      const rootSite=natureActive?.treePlan?.sites.find(q=>q.key===key&&Math.hypot(a.x-q.x,a.y-q.y)<.001);
      const westShrine=key==='shrine'&&natureActive&&new URLSearchParams(location.search).get('shrinePrecinctFinal')==='1'&&Math.hypot(a.x-WEST_SHRINE.x,a.y-WEST_SHRINE.z)<.001;
      const groupKey=key==='house'&&a===codex228Site?'house:codex228-reference':key==='ruin'&&precinctRuin?.sites.has(ruinContactSite(a)?.id)?'ruin:precinct-pair':key==='ruin'&&legacyRuins?.has(legacyRuinSite(a)?.id)?'ruin:legacy-contact:'+legacyRuinSite(a).id:key==='shrine'&&ordinaryShrineGround?.sites.has(ordinaryShrineSite(a)?.id)?'shrine:ordinary-ground-pair':westShrine?'shrine:west-precinct':rootSite&&key!=='sakura-landmark'?key+':root-reference':key;
      if(!grouped.has(groupKey))grouped.set(groupKey,[]);
      grouped.get(groupKey).push(a);
    }
    for(const key of library.keys())if(key.includes('_flow')&&grouped.has('fall'))grouped.set(key,grouped.get('fall'));
    const outletPlan=params.get('outletFlowPreview')==='1'?prepareOutletAtCreation({w,valley,query:params,quality:window.classicHUD?.quality,mobile,fast,high,natureActive:!!natureActive,webgpu:!!scene.getEngine().isWebGPU,library,grouped,scene,material:spray,texture:foam}):null;
    if(outletPlan)natureStatus.outletPreview=outletPlan.ok?{ok:true,...outletPlan.report}:{ok:false,reason:outletPlan.reason};
    for(const [groupKey,items] of grouped) {
      const isLegacy=groupKey.startsWith('ruin:legacy-contact:'),legacy= isLegacy?legacyRuins.get(groupKey.slice('ruin:legacy-contact:'.length)):null;
      const fittedShrine=groupKey==='shrine:ordinary-ground-pair'?ordinaryShrineGround:null;
      const key=fittedShrine?'shrine':isLegacy?'ruin':groupKey.replace(':root-reference','').replace(':west-precinct','').replace(':precinct-pair','').replace(':codex228-reference',''),pairedRuin=groupKey==='ruin:precinct-pair'?precinctRuin:legacy?{data:legacy.data}:null;
      const rootSite=items.length===1?natureActive?.treePlan?.sites.find(q=>q.key===key&&Math.hypot(items[0].x-q.x,items[0].y-q.y)<.001):null;
      const ruinCandidate=key==='ruin-architect'&&items.length===1?natureActive?.ruinCandidate:null;
      const base=variantBases[key]||key,info=library.get(base),wind=WIND.has(base),tint=variantTints[key];
      const art=natureActive?.art[key]||(['cedar','vermilion'].includes(key)?natureActive?.art.bush:null);
      let data=['lantern-focal','ruin-smart','ruin-architect'].includes(key)?library.get(key).data:art?.data||info.data;
      if(groupKey==='house:codex228-reference')data=library.get('house-codex228').data;
      // Decorative camp indicators only. Preserve gameplay and the authored
      // thin-instance transform/mat, replace the visibly artificial pedestal.
      let mineral=null;
      if(worldIndex===0&&params.get('mineralOutcrops')==='1'&&['jade','amethyst'].includes(groupKey)){
        const original=data,result=buildMineralOutcrop(groupKey,original);
        natureStatus.mineralOutcrops??={};
        natureStatus.mineralOutcrops[groupKey]={ok:result.ok,reason:result.reason||null,report:result.report||null,instances:items.length};
        if(result.ok){data=Object.assign(new B.VertexData(),result.data);mineral={original,candidate:data,active:true,report:result.report,emission:result.emission};}
      }

      const lanternTorou=key==='lantern'&&worldIndex===0&&new URLSearchParams(location.search).get('lanternTorou')==='1'?buildLanternTorou(info.data):null;
      if(lanternTorou){natureStatus.lanternTorou={ok:lanternTorou.ok,reason:lanternTorou.reason||null,report:lanternTorou.report||null,instances:items.length};if(lanternTorou.ok)data=Object.assign(new B.VertexData(),lanternTorou.data);}
      const uploadEnabled=params.get('natureVertexUpload')==='1'&&worldIndex===0;
       let uploadSource=uploadEnabled&&key==='reed-focal'?natureActive?.art?.grass?.data:null,uploadKind=uploadSource?'reed':null;
       if(tint&&data.colors&&!(art&&['limestone','basalt'].includes(key))){
        const colors=Float32Array.from(data.colors,(v,i)=>i%4===3?v:Math.min(1,v*tint[i%4]));
        if(uploadEnabled){uploadSource=data;uploadKind='pigment';data=copyStaticVertexData(B,data,{colors});}
         else data=Object.assign(new B.VertexData(),data,{colors});
      }
      if(rootSite&&art){const result=fitTreeRootContact(data,rootSite.matrix,valley,rootSite.species);if(uploadEnabled){uploadSource=data;uploadKind='root';data=copyStaticVertexData(B,data,result.data);}else data=Object.assign(new B.VertexData(),result.data);natureStatus.treeRootReports.push({...result.report,x:rootSite.x,y:rootSite.y,rootMatrix:rootSite.matrix});}
      let westernRuinCandidate=null;
      if(turboTreeFade&&items.length===1&&['ruin-smart','ruin-architect'].includes(key)&&[WEST_ARCHITECTURE.ruinWest,WEST_ARCHITECTURE.ruinEast].some(p=>Math.hypot(items[0].x-p.x,items[0].y-p.y)<.001)){
        const a=items[0],nativeTerrain=createNativeTerrainHeight(B,scene,{x:a.x,z:a.y,radius:130}),nativeValley={...valley,land:(x,z)=>nativeTerrain.height(x,z)??NaN};
        westernRuinCandidate=createWesternRuin(nativeValley,a,info,library.get(key).data);
        westernRuinCandidate=refineArch222Candidate(westernRuinCandidate,library.get(key).data,key,a,nativeTerrain);
        natureStatus.westernPrecinct??={};natureStatus.westernPrecinct[key]={ok:!!westernRuinCandidate.ok,reason:westernRuinCandidate.reason||null,...westernRuinCandidate.report,terrainMeshes:nativeTerrain.terrainMeshes};
      }
      if(westernRuinCandidate?.ok)data=Object.assign(new B.VertexData(),westernRuinCandidate.data);
      else if(ruinCandidate?.ok)data=Object.assign(new B.VertexData(),ruinCandidate.data);
      let westShrineCandidate=null;if(groupKey==='shrine:west-precinct'){const nativeTerrain=createNativeTerrainHeight(B,scene,{x:WEST_SHRINE.x,z:WEST_SHRINE.z,radius:130});const nativeValley={...valley,land:(x,z)=>nativeTerrain.height(x,z)??NaN};westShrineCandidate=turboTreeFade?createWesternShrine(nativeValley,items[0],info,data):createShrinePrecinct(nativeValley,items[0],info,data);if(turboTreeFade&&!westShrineCandidate.ok){natureStatus.westernPrecinct??={};natureStatus.westernPrecinct.shrineFailed={ok:false,reason:westShrineCandidate.reason};westShrineCandidate=createShrinePrecinct(nativeValley,items[0],info,data);}if(!westShrineCandidate.ok)throw Error('West shrine candidate rejected '+westShrineCandidate.reason);westShrineCandidate=refineArch222Candidate(westShrineCandidate,info.data,'shrine',items[0],nativeTerrain);data=Object.assign(new B.VertexData(),westShrineCandidate.data);natureStatus.westShrineReport={...westShrineCandidate.report,terrainMeshes:nativeTerrain.terrainMeshes};}
      const artMat=art?(['crag','basalt','limestone','peak'].includes(key)?natureMats[key==='limestone'?'limestone':'rock']:['sakura','maple'].includes(base)?natureMats.tree:natureMats.green):null;
      let chosenMat=(pairedRuin||westShrineCandidate?.ok||['ruin-smart','ruin-architect'].includes(key))?(villageRuinMat??=surface('Smart Ruin existing neutral trim')):artMat||(key.includes('_flow')?spray:wind?leaf:['crag','peak','ruin','guardian','wall','fall'].includes(base)?stone:wood);
      if(pairedRuin)data=Object.assign(new B.VertexData(),pairedRuin.data);
      if(fittedShrine)data=Object.assign(new B.VertexData(),fittedShrine.data);
      const outletData=outletPlan?.ok&&Object.hasOwn(outletPlan.data,groupKey)?outletPlan.data[groupKey]:null;
      if(outletData)data=createOutletVertexData(B,outletData);
      let archPlan=null;
       if(worldIndex===0&&params.get('premiumArchitecture')==='1'&&['house','inn','shrine','forge'].includes(groupKey)&&chosenMat===wood&&!chosenMat.diffuseTexture&&!outletData&&!pairedRuin&&!fittedShrine){
         const plan=planArchitectureUV(data);if(plan.ok){if(!premiumArchitecture){premiumArchitecture=createArchitectureSurface(B,scene,wood,{detailed:params.get('premiumArchitectureDetail')==='1'});materials.push(premiumArchitecture.material);textures.push(...premiumArchitecture.textures);}
           archPlan=plan;chosenMat=premiumArchitecture.material;
         }
       }
       if(mineral&&mineralGlow){data=createMineralGlowVertexData(B,data,mineral.emission);chosenMat=mineralGlow.material;}
       const mesh=geometry('classic / '+groupKey,data,chosenMat);
       if(mineral&&mineralGlow){const actual=mesh.getVerticesData(B.VertexBuffer.UVKind);if(!actual||actual.length!==data.uvs.length||actual.some((v,i)=>Math.fround(v)!==data.uvs[i]))throw Error('mineral actual UV upload mismatch '+groupKey);}
       if(archPlan)applyArchitectureUV(B,mesh,archPlan);
       let uploadWitness=null;
       if(uploadSource&&uploadKind){const channels=uploadKind==='pigment'?['colors']:['positions','normals'];
         const keys={positions:B.VertexBuffer.PositionKind,normals:B.VertexBuffer.NormalKind,colors:B.VertexBuffer.ColorKind};
         const rows=channels.map(k=>{const original=uploadSource[k],desired=data[k],actual=mesh.getVerticesData(keys[k]);if(!actual||actual.length!==desired.length||original.length!==desired.length||actual.some((v,i)=>Math.fround(v)!==Math.fround(desired[i])))throw Error('native vertex upload mismatch '+groupKey+':'+k);
           return {channel:k,length:actual.length,changed:actual.reduce((n,v,i)=>n+(Math.fround(v)!==Math.fround(original[i])),0)};
         });
         const ix=mesh.getIndices();if(!ix||ix.length!==uploadSource.indices.length||ix.some((v,i)=>v!==uploadSource.indices[i]))throw Error('native vertex upload index drift '+groupKey);
         uploadWitness={kind:uploadKind,rows,sourceVertices:uploadSource.positions.length/3,sourceIndices:uploadSource.indices.length};
       }
      if(outletData){
        const checked=ensureOutletMesh(B,scene,mesh,groupKey,outletData,library.get(groupKey).data);
        natureStatus.outletGeometryValidation??={};natureStatus.outletGeometryValidation[groupKey]=checked;
        if(!checked.ok)throw Error('Outlet actual geometry mismatch '+groupKey+': '+checked.reason);
      }
      mesh.useVertexColors=!!data.colors;
      let matrices=new Float32Array(items.length*16);
      const direct=Boolean(art&&key==='sakura-landmark');
      const batch={mesh,wind,matrices,items,shown:[],key,level:0,engine2LandmarkDirect:direct,engine2RockActive:Boolean(art&&['crag','basalt','limestone','peak'].includes(key)),engine2OrdinaryAiryActive:Boolean(art&&['sakura','maple'].includes(base)&&!direct),engine2Landmark:direct};
      if(['pine','sakura','maple','bamboo','house','shrine','castle','forge','gate','crag'].includes(base)||valley.battleground&&base==='ruin'){
        const ghost=new B.Mesh('canopy fade '+key,scene);
        if(direct)mesh.geometry.applyToMesh(ghost);else{batch.ghostLink=createSeparatedThinGeometry(B,mesh,ghost);if(!batch.ghostLink){mesh.geometry.applyToMesh(ghost);ghost.makeGeometryUnique();}}
        ghost.isPickable=false;ghost.alwaysSelectAsActiveMesh=true;
        const translucent=art?surface('screened '+key):archPlan?wood.clone('screened '+key):mesh.material.clone('screened '+key);
         if(archPlan){translucent.diffuseTexture=premiumArchitecture.textures[0];translucent.bumpTexture=premiumArchitecture.textures[1];}
        if(art){translucent.diffuseTexture=mesh.material.diffuseTexture;translucent.diffuseColor=mesh.material.diffuseColor.clone();translucent.emissiveColor=mesh.material.emissiveColor.clone();translucent.specularColor=mesh.material.specularColor.clone();if(artMat===natureMats.tree||artMat===natureMats.green){translucent.useAlphaFromDiffuseTexture=true;translucent.alphaCutOff=.44;translucent.transparencyMode=B.Material.MATERIAL_ALPHATESTANDBLEND;}else translucent.transparencyMode=B.Material.MATERIAL_ALPHABLEND;}
        else{translucent.transparencyMode=B.Material.MATERIAL_ALPHABLEND;materials.push(translucent);}
        translucent.alpha=.24;objects.push(ghost);ghost.material=translucent;
        batch.faded=new Float32Array(items.length*16);
        if(!direct)ghost.thinInstanceSetBuffer('matrix',batch.faded,16,false);
        ghost.setEnabled(false);batch.ghost=ghost
      }
      const asset=indicesByKind.get(base);
      if(!outletData&&!pairedRuin&&!fittedShrine&&art){batch.lods=art.lods;batch.diameter=Math.max(...items.concat(grouped.get(key)||[],grouped.get(key+':root-reference')||[]).map(a=>Math.max(a.r*2,a.height)));}else if(!outletData&&!pairedRuin&&!fittedShrine&&asset&&asset.vertices===mesh.getTotalVertices()&&asset.indices===mesh.getTotalIndices()){
        batch.lods=[info.data.indices,...asset.levels];
        batch.diameter=Math.max(...items.map(a=>Math.max(a.r*2,a.height)));
      }
      if(turboTreeFade&&batch.ghost&&isFadeTree(key))batch.treeCoverage=buildTreeCoverage(data.positions,batch.lods||[data.indices]);
      let reedAnchor=null;
      if(key==='reed-focal'&&natureActive?.wetReedAnchor){
        const source=natureActive.wetReedAnchor;
        reedAnchor=source.module?source.module.planWetReedAnchor({positions:mesh.getVerticesData(B.VertexBuffer.PositionKind),raw:source.raw,info,items,report:natureActive.wetShoreContact.report}):{ok:false,applied:false,reason:source.reason||'wet reed anchor unavailable'};
        natureStatus.wetReedAnchor={ok:reedAnchor.ok,applied:reedAnchor.applied,reason:reedAnchor.reason||null,report:reedAnchor.report||null};
      }
      for(const a of items){
        const wetAnchor=reedAnchor?.ok&&reedAnchor.applied&&reedAnchor.tokens.includes(a.shoreToken)?reedAnchor:null;
        const scale=Math.min(a.height/info.h,a.r*2.08/info.span);
        const sx=(a.sx||scale)*(a.gardenNarrowX||1)*(wetAnchor?.factor??1),sy=(a.sy||Math.min(a.height/info.h,scale*1.34))*(a.integratedHeightScale||1),sz=(a.sz||scale)*(a.gardenNarrowZ||1)*(wetAnchor?.factor??1);
        if(wetAnchor)a.wetReedPivotY=wetAnchor.pivotY;
        const angle=a.angle,co=Math.cos(angle),si=Math.sin(angle);
        const centerX=info.cx*sx,centerZ=info.cz*sz;
        const terrainGround=a.base??valley.land(a.x,a.y),ground=terrainGround-(a.gardenSink||0);if(a.gardenSink){a.gardenTerrainGround=terrainGround;a.gardenVisualGround=ground;}
        a.renderHeight=info.h*sy;a.renderRadius=info.span*Math.max(sx,sz)*.5;a.renderGround=ground;
        a.matrix=[sx*co,0,-sx*si,0, 0,sy,0,0, sz*si,0,sz*co,0,
          a.x-centerX*co-centerZ*si,ground-info.minY*sy-(a.base==null?.45:0),a.y+centerX*si-centerZ*co,1];
      }
      if(key==='flower'&&natureActive?.flowerRootFit){
        const source=natureActive.flowerRootFit,mod=source.module;
        const plan=mod?.planFlowerRootFit({items,positions:mesh.getVerticesData(B.VertexBuffer.PositionKind),lods:batch.lods,raw:source.raw,enabled:true,sampler:t=>{const terrain=createNativeTerrainHeight(B,scene,{x:t.x,z:t.y,radius:60});return (x,z)=>{const y=terrain.height(x,z);return Number.isFinite(y)?{y,name:'native garden terrain'}:null;};}})||{ok:false,applied:false,reason:source.reason||'flower root fit unavailable'};
        const fitted=mod?.applyFlowerRootFit(plan)||plan;
        natureStatus.flowerRootFit={ok:fitted.ok,applied:fitted.applied,reason:fitted.reason||null,report:fitted.report||null,addedTriangles:0,addedObjects:0};
      }
      if(westernRuinCandidate?.ok){const before=items[0].matrix;for(let i=0;i<16;i++)if(i!==13&&Math.abs(before[i]-westernRuinCandidate.matrix[i])>1e-5)throw Error('Western ruin source transform drift');items[0].matrix=westernRuinCandidate.matrix.slice();items[0].renderGround+=westernRuinCandidate.matrix[13]-before[13];natureStatus.westernPrecinct[key].nativeOriginalMatrix=before.slice();natureStatus.westernPrecinct[key].actualMatrix=items[0].matrix.slice();}
      else if(ruinCandidate?.ok){const before=items[0].matrix;for(let i=0;i<16;i++)if(i!==13&&Math.abs(before[i]-ruinCandidate.matrix[i])>1e-5)throw Error('Ruin source transform drift');items[0].matrix=ruinCandidate.matrix.slice();items[0].renderGround-=ruinCandidate.report.datumDrop;}
      if(westShrineCandidate?.ok){const before=items[0].matrix;for(let i=0;i<16;i++){if(i!==13&&Math.abs(before[i]-westShrineCandidate.matrix[i])>1e-5)throw Error('West shrine source transform drift');}natureStatus.westShrineReport.nativeOriginalMatrix=before.slice();items[0].matrix=westShrineCandidate.matrix.slice();items[0].renderGround+=westShrineCandidate.matrix[13]-before[13];natureStatus.westShrineReport.actualMatrix=items[0].matrix.slice();items[0].westShrinePrecinct=true;}
      if(rootSite){const actual=items[0].matrix,maxDelta=Math.max(...actual.map((v,i)=>Math.abs(v-rootSite.matrix[i])));natureStatus.treeRootReports.at(-1).matrixDelta=maxDelta;if(maxDelta>1e-4)throw Error('Root source matrix drift '+key+' '+maxDelta);}
      // BEGIN guarded visual-only ordinary lantern dedup
      if(groupKey==='lantern'&&worldIndex===0&&new URLSearchParams(location.search).get('lanternDedup')==='1'){
        const plan=planOrdinaryLanternDedup({items,world:w,groupKey,enabled:true});
        natureStatus.lanternDedup={ok:plan.ok,applied:plan.applied,reason:plan.reason||null,report:plan.report||null};
        if(plan.ok&&plan.applied){
          items.splice(0,items.length,...plan.items);
          batch.matrices=matrices=new Float32Array(items.length*16);
        }
      }
      // END guarded visual-only ordinary lantern dedup
      if(fittedShrine){
        if(items.length!==2)throw Error('Ordinary shrine pair source count drift');
        for(const a of items){const matrix=fittedShrine.sites.get(ordinaryShrineSite(a)?.id);if(!matrix||a.matrix.some((v,i)=>Math.abs(v-matrix[i])>1e-5))throw Error('Ordinary shrine pair native matrix drift');}
        batch.ordinaryShrineGround=fittedShrine;
      }else if(legacy){
        if(items.length!==1||items[0].matrix.some((v,i)=>Math.abs(v-legacy.matrix[i])>1e-5))throw Error('Legacy ruin native matrix drift');
        batch.legacyRuinContact=legacy;
      }else if(pairedRuin){
        if(items.length!==2)throw Error('Precinct ruin source group changed');
        for(const a of items){const result=pairedRuin.sites.get(ruinContactSite(a)?.id);if(!result||a.matrix.some((v,i)=>Math.abs(v-result.matrix[i])>1e-5))throw Error('Precinct ruin native matrix drift');}
        batch.precinctRuin=true;
      }
      for(let i=0;i<items.length;i++)matrices.set(items[i].matrix,16*i);
      if(groupKey==='house:codex228-reference'){const a=items[0];if(items.length!==1||a!==codex228Site||mesh.getTotalIndices()!==4246*3)throw Error('Codex228 exact one-house batch drift');Object.assign(natureStatus.codex228House,{applied:true,actualMatrix:Array.from(matrices),authoredMatrix:a.matrix.slice(),actualTriangles:mesh.getTotalIndices()/3,batchName:mesh.name,material:mesh.material.name,instances:1});}
      if(outletData&&!sameAuthoredMatrices(matrices,outletPlan.matrices[groupKey]))throw Error('Outlet authored matrices changed after preflight');
      if(direct){if(items.length!==1)throw Error('nature landmark should be unique');mesh.freezeWorldMatrix(B.Matrix.FromArray(matrices));mesh.refreshBoundingInfo(true);if(batch.ghost){batch.ghost.freezeWorldMatrix(B.Matrix.FromArray(matrices));batch.ghost.refreshBoundingInfo(true);} }
      else{mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();}
      const panels=lightPanels(key==='lantern-focal'||lanternTorou?.ok?{...info,data}:info,base,key==='shrine'&&(groupKey==='shrine'||!!fittedShrine)&&new URLSearchParams(location.search).get('shrineRoofGlow')==='1');
      if(panels){
        if(!nightGlowMat){nightGlowMat=surface('sakura warm lamp and window panels',true);nightGlowMat.diffuseColor=rgb(0,0,0);nightGlowMat.emissiveColor=rgb(1,.62,.24);nightGlowMat.alpha=0;nightGlowMat.disableDepthWrite=true;nightGlowMat.zOffset=-1;}
        const lit=geometry('night panels / '+key,panels,nightGlowMat);lit.receiveShadows=false;lit.alwaysSelectAsActiveMesh=true;
        const extra=key==='lantern-focal'?(natureActive?.quarryLightPlans||[]).map(a=>({...a,matrix:lampPanelMatrix(library.get(key),a)})):[];
        if(extra.length){batch.extraLightPlans=extra;batch.lightMatrices=new Float32Array((items.length+extra.length)*16);batch.lightMatrices.set(matrices);batch.lightCount=0;}
        lit.thinInstanceSetBuffer('matrix',batch.lightMatrices||matrices,16,false);lit.thinInstanceCount=0;lit.freezeWorldMatrix();lit.setEnabled(false);batch.light=lit;
      }
      // Opt-in, separate coarse thin-instance batch; no new texture, material, shadow or game object.
      if(farFlora&&['sakura','pine','crag'].includes(key)&&groupKey===key&&items.length>1&&batch.lods?.length>=2){
        const coarse=batch.lods.at(-1),triangles=coarse.length/3,max=Math.min(items.length,Math.floor(8000/triangles));
        if(Number.isInteger(triangles)&&triangles>0&&max>0){
          const packed=Object.assign(new B.VertexData(),compactDistantGeometry(data,coarse));
          const farMesh=geometry('distant flora / '+key,packed,chosenMat),farMatrices=new Float32Array(max*16);
          farMesh.useVertexColors=!!packed.colors;farMesh.receiveShadows=false;farMesh.alwaysSelectAsActiveMesh=true;
          farMesh.thinInstanceSetBuffer('matrix',farMatrices,16,false);farMesh.thinInstanceCount=0;farMesh.freezeWorldMatrix();farMesh.setEnabled(false);
          batch.far={mesh:farMesh,matrices:farMatrices,triangles,budget:8000,count:0};
        }
      }
      if(useArch222&&items.length===1&&natureStatus.arch222?.[key]&&natureStatus.arch222[key].ok){batch.arch222={expected:data,matrix:items[0].matrix.slice(),sourceMaterial:chosenMat};}
      if(archPlan)batch.premiumArchitecture={counts:archPlan.counts,uvLength:archPlan.uvs.length};
      if(uploadWitness)batch.natureVertexUpload=uploadWitness;
      if(mineral&&mineralGlow)batch.mineralGlow=true;
      if(mineral){Object.assign(natureStatus.mineralOutcrops[groupKey],{actualIndices:mesh.getTotalIndices(),actualVertices:mesh.getTotalVertices(),material:mesh.material.name,matrices:items.map(a=>a.matrix.slice())});
        if(params.get('mineralOutcropQA')==='1'){
          const pos=mineral.candidate.positions,minY=info.minY,bottom=[];
          for(let k=0;k<pos.length;k+=3)if(Math.abs(pos[k+1]-minY)<1e-6)bottom.push([pos[k],pos[k+1],pos[k+2]]);
          const contact=items.map(a=>{
            const m=a.matrix,terrain=createNativeTerrainHeight(B,scene,{x:a.x,z:a.y,radius:Math.max(30,a.r*2+8)});
            const rows=bottom.map(([x,y,z])=>{const wx=m[0]*x+m[4]*y+m[8]*z+m[12],wy=m[1]*x+m[5]*y+m[9]*z+m[13],wz=m[2]*x+m[6]*y+m[10]*z+m[14],ground=terrain.height(wx,wz);
              return Number.isFinite(ground)?wy-ground:null;});
            return {x:a.x,y:a.y,samples:rows.length,missing:rows.filter(x=>x==null).length,min:Math.min(...rows.filter(Number.isFinite)),max:Math.max(...rows.filter(Number.isFinite)),terrainMeshes:terrain.terrainMeshes};
          });
          batch.mineral={...mineral,contact};
        }
      }

       batches.push(batch);worldInstances+=items.length;
    }
    return outletPlan;
  }
  function clear(){
    livingShrineEpoch++;livingShrineVisual?.dispose();livingShrineVisual=null;livingShrineBatch=null;
    if(typeof window!=='undefined'){delete window.prepareLivingShrineVisual;delete window.canPrepareLivingShrineVisual;delete window.consumeLivingShrineReceipt;delete window.livingShrineVisualStatus;}
    if(typeof window!=='undefined'&&window.captureOutletLifecycle)delete window.captureOutletLifecycle;
    if(typeof window!=='undefined'&&window.captureFlowerRoots)delete window.captureFlowerRoots;
    if(typeof window!=='undefined'&&window.captureWetShoreNative)delete window.captureWetShoreNative;
    if(typeof window!=='undefined'&&window.captureTerrainBoxCulling)delete window.captureTerrainBoxCulling;
    if(typeof window!=='undefined'&&window.terrainEdgeApronQA)delete window.terrainEdgeApronQA;
    if(typeof window!=='undefined'&&window.captureEnvironmentVisibility)delete window.captureEnvironmentVisibility;
    if(typeof window!=='undefined'&&window.worldArtAuditSnapshot)delete window.worldArtAuditSnapshot;
    if(villageRuinMat){villageRuinMat.diffuseTexture=null;villageRuinMat=null;}naturePools?.dispose();naturePools=null;livingNightCoverActive=false;natureRidgeMaterial=null;natureEmbeddedPeaks=0;
    deckBridges=[];bridgeCasters=[];nightLairCasters=[];bridgeState=null;bridgeVisuals=[];bridgeFragments=null;duelGround=null;
    for(const o of objects)o.dispose();
    premiumArchitecture=null;mineralGlow=null;
    for(const m of materials)m.dispose();
    for(const t of textures)t.dispose();
    objects=[];materials=[];textures=[];batches=[];water=null;foam=null;riverMat=null;lastSky=null;nightGlowMat=null;
    droneCanopies.clear();lastThirdEye=null;lastFarPose=null;lastDroneX=lastDroneY=null;droneCanopyFaded=0;
    valley=null;natureActive=null;worldInstances=0;lastX=lastY=lastWidth=NaN;lastWind=-1;
  }
  // The honour shrine is part of the existing scene, but behind the mountain
  // silhouette and inaccessible to ordinary navigation. No second world or GLBs.
  let duelGround=null;
  function makeDuelShrine(q,layout){
    duelGround=q;
    const tex=dynamic('honour shrine stone mosaic',1024,1024),g=tex.getContext(),rng=seedGen(9834);
    const C=512;
    g.fillStyle='#8d9285';g.fillRect(0,0,1024,1024);
    const circle=(r,col,width)=>{g.beginPath();g.arc(C,C,r,0,TAU);g.strokeStyle=col;g.lineWidth=width;g.stroke()};
    // Individually cut radial limestone slabs, with wide quiet central fighting space.
    let bands=[0,115,220,332,449,490];
    for(let j=1;j<bands.length;j++){
      const n=12+j*8;
      for(let i=0;i<n;i++){
        const a=i*TAU/n+(j%2)*.32,b=(i+1)*TAU/n+(j%2)*.32;
        const v=Math.floor(137+rng()*24);
        g.fillStyle='rgb('+v+','+(v+5)+','+(v-5)+')';
        g.beginPath();g.arc(C,C,bands[j]-2,a+.004,b-.004);g.arc(C,C,bands[j-1]+2,b-.004,a+.004,true);g.closePath();g.fill();
      }
    }
    for(let i=0;i<1800;i++){const x=rng()*1024,y=rng()*1024;g.fillStyle=rng()<.5?'#dce0cb18':'#343c351a';g.fillRect(x,y,2+rng()*5,1+rng()*4)}
    circle(449,'#3f554e',9);circle(461,'#d2ba7e',5);circle(473,'#687974',8);
    circle(222,'#aebbb0',3);circle(115,'#c2b885',4);
    // Small eight-petal crest cut into the centre; readable but not an attack indicator.
    g.save();g.translate(C,C);g.strokeStyle='#52675e';g.lineWidth=3;
    for(let i=0;i<8;i++){g.rotate(TAU/8);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-37,-34,0,-82);g.quadraticCurveTo(37,-34,0,0);g.stroke()}g.restore();
    tex.update(false);tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
    const stone=surface('honour shrine limestone');stone.diffuseTexture=tex;stone.specularColor=rgb(.035,.035,.025);
    const stoneBase=surface('honour shrine basalt');stoneBase.diffuseColor=rgb(.27,.36,.34);
    function disk(name,r,top,bottom,mat){
      const d=new B.VertexData(),positions=[],uvs=[],indices=[],normals=[];
      // Two independent rings and a top cap avoid stretched cap UVs on the sides.
      positions.push(q.x,top,q.y);uvs.push(.5,.5);
      const n=96;
      for(let i=0;i<=n;i++){const a=i*TAU/n,co=Math.cos(a),si=Math.sin(a);positions.push(q.x+r*co,top,q.y+r*si);uvs.push(.5+.5*co,.5+.5*si);if(i)indices.push(0,i+1,i)}
      for(let i=0;i<=n;i++){const a=i*TAU/n,x=q.x+r*Math.cos(a),z=q.y+r*Math.sin(a);positions.push(x,top,z,x,bottom,z);uvs.push(i/n,1,i/n,0);const k=n+2+i*2;if(i)indices.push(k-2,k,k-1,k-1,k,k+1)}
      B.VertexData.ComputeNormals(positions,indices,normals);if(normals[1]<0)for(let i=0;i<normals.length;i++)normals[i]*=-1;
      Object.assign(d,{positions,indices,uvs,normals});geometry(name,d,mat).freezeWorldMatrix();
    }
    const garden=surface('honour shrine gravel and moss');
    const gardenTex=dynamic('honour shrine moss atlas',512,512),gg=gardenTex.getContext();
    gg.fillStyle='#647b69';gg.fillRect(0,0,512,512);
    for(let i=0;i<420;i++){
      const a=rng()*TAU,r=Math.sqrt(rng())*256,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;
      const grad=gg.createRadialGradient(x,y,0,x,y,8+rng()*22);
      grad.addColorStop(0,['#b4b1978c','#405d4e9c','#a0a7876f','#607454a0'][i%4]);grad.addColorStop(1,'#60745400');
      gg.fillStyle=grad;gg.fillRect(x-32,y-32,64,64);
    }
    for(let i=0;i<1600;i++){const x=rng()*512,y=rng()*512;gg.fillStyle=i%3===0?'#e3ca9e52':'#32483a42';gg.fillRect(x,y,1+rng()*3,1+rng()*2)}
    gardenTex.update(false);garden.diffuseTexture=gardenTex;garden.specularColor=rgb(.01,.01,.01);
    disk('honour shrine island',460,-8,-65,garden);
    disk('honour shrine foundation',q.radius+21,-2,-17,stoneBase);
    disk('honour shrine fighting floor',q.radius+8,.65,-2,stone);
    const put=(asset,a,r,w,h,base=-8)=>layout.push({asset,x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r,r:w,height:h,angle:-a+Math.PI/2,base,seed:a*19});
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      put('lantern',a,210,10,31,-2);
      put(i%2?'pine':'sakura',a+.18,282,35,82);
      put('crag',a-.21,345,53,91);
      put('bush',a+.2,247,19,13);
      put('flower',a+.12,224,10,9,-2);
      put('crag',a-.16,227,13,19,-2);
      put('crag',a+.39,410,57,67);
    }
    for(const a of [-Math.PI/2,Math.PI/2])put('gate',a,245,55,92,-2);
    for(const a of [0,Math.PI])put('gate',a,255,44,68,-2);
    put('shrine',Math.PI,345,73,112);
    put('shrine',0,345,73,112);
  }
  function setup(w){
    clear();
    hemi.diffuse=color('#dbeeff');hemi.groundColor=rgb(.39,.43,.46);hemi.intensity=.74;
    sun.diffuse=rgb(1,.924,.792);sun.intensity=.82;
    scene.clearColor=new B.Color4(.24,.38,.38,1);
    const p=new URLSearchParams(location.search);
    livingNightCoverActive=w.index===0&&['1','2'].includes(p.get('livingNightCover'))&&['E','F'].includes(p.get('integratedNature'));
    const readyNature=naturePrepared?.id===w.id?naturePrepared:null;
    if(naturePrepared&&!readyNature)for(const t of Object.values(naturePrepared.textures))t.dispose();
    naturePrepared=null;natureActive=readyNature;
    if(natureActive){
      textures.push(...Object.values(natureActive.textures));
      if(['A','B','C'].includes(p.get('quarryKit'))){
        const art=natureActive.art;
        if(p.get('quarryKit')==='C'){
          const lamp=library.get('lantern-focal')?.data,ore=library.get('amethyst')?.data;
          if(lamp&&ore)registerQuarryKit(w,{...art,lamp:{data:lamp,lods:[lamp.indices]},ore:{data:ore,lods:[ore.indices]}},natureActive.textures.rock);
          else console.warn('Quarry C source kit unavailable');
        }else registerQuarryKit(w,art,natureActive.textures.rock);
      }
    }
    valley=natureActive?.valley||makeValley(w,mobile||fast||(p.get('battleground')!=='off'&&window.classicHUD?.quality==='Low'),p.get('battleground')||'full');
    bridgeState=w.index===0?w.river?.bridgeState||null:null;
    const baseLayout=natureActive?.layout||layoutWorld(w,valley,library,p);
    const wetShore=natureActive?.wetShoreContact;
    if(wetShore)natureStatus.wetShoreContact={ok:wetShore.ok,applied:wetShore.applied,reason:wetShore.reason||null,report:wetShore.report||null};
    let layout=natureActive?.garden1100?.applied?natureActive.garden1100.layout:wetShore?.applied?wetShore.layout:baseLayout;
    const re=natureActive?.reactorEnsemble;if(re){const overlay=re.plan?.ok&&re.plan.applied&&re.overlay?re.overlay(layout,re.plan):null;natureStatus.reactorEnsemble={ok:overlay?.ok??false,applied:overlay?.applied??false,reason:overlay?.reason||re.plan?.reason||null,report:re.plan?.report||null};if(overlay?.applied)layout=overlay.layout;}
    if(natureActive?.garden1100){const {ok,applied,reason,report}=natureActive.garden1100;natureStatus.garden1100={ok,applied,reason:reason||null,report:report||null};}
    // Isolated read-only lab capture. No runtime work when disabled.
    let auditPalette=null;
    if(natureActive?.canvas&&p.get('worldArtAudit')==='1'){
      const c=document.createElement('canvas');c.width=c.height=96;
      const ctx=c.getContext('2d');ctx.drawImage(natureActive.canvas,0,0,96,96);
      auditPalette={width:96,rgba:Array.from(ctx.getImageData(0,0,96,96).data)};
    }
    makeLand(w,baseLayout);makeRidges(baseLayout);makeRiver(w.index===0);makeBattlegroundBridges(w.index);
    if(w.index===0&&w.duelPocket)makeDuelShrine(w.duelPocket,layout);
    const outletPlan=populate(layout,w.index,w,p);
    if(w.index===0&&p.get('livingShrinePilot')==='1'&&p.get('livingShrineVisual')==='1'&&p.get('ordinaryShrineGround')==='1'&&livingShrineResources){
      const source=livingShrineResources,owners=batches.filter(b=>source.module.shrineBatchIdentity(b));
      if(owners.length===1){livingShrineBatch=owners[0];
        window.canPrepareLivingShrineVisual=()=>!!livingShrineBatch?.shown.some(a=>a.x===724.1256185494964&&a.y===551.4446459656789);
        window.prepareLivingShrineVisual=async(initialSnapshot)=>{
          if(livingShrineVisual)return {ok:true,already:true};const epoch=livingShrineEpoch,b=livingShrineBatch;
          try{const terrain=createNativeTerrainHeight(B,scene,{x:724.1256185494964,z:551.4446459656789,radius:130});
            const visual=await source.module.bindLiveShrine({B,scene,batch:b,bytes:source.bytes,manifest:source.manifest,captureWitness:siteId=>captureOrdinaryShrineGround({B,scene,batches,siteId,createTerrain:createNativeTerrainHeight}),groundWorld:(x,z)=>terrain.height(x,z)??NaN,shadow:sun.getShadowGenerator?.(),initialSnapshot});
            if(epoch!==livingShrineEpoch||b!==livingShrineBatch||livingShrineVisual){visual.dispose();return {ok:false,reason:'match/source changed'};}livingShrineVisual=visual;lastX=NaN;return {ok:true,status:visual.status()};
          }catch(e){return {ok:false,reason:String(e.message||e)};}
        };
        window.consumeLivingShrineReceipt=(snapshot,origin)=>{if(!livingShrineVisual)return {ok:false,reason:'visual preflight unavailable'};const r=livingShrineVisual.consume(snapshot,origin);if(r.changed||r.restoreOriginal)lastX=NaN;return r;};
        window.livingShrineVisualStatus=()=>livingShrineVisual?.status()||{active:false,prepared:false};
      }
    }
    if(natureActive?.outletLipApply&&p.get('outletPoolLip')==='1')natureStatus.outletPoolLip=natureActive.outletLipApply(B,scene,outletPlan,{enabled:true});
    delete window.applyLairArtReview;
    if(p.get('localContact')==='1'&&w.index===0&&mobile&&window.classicHUD?.quality==='Ultra'){
      natureStatus.localContact=localContactModule?localContactModule.trySetupLocalContact({B,scene,world:w,terrain:valley,batches,mobile,quality:window.classicHUD?.quality,requested:true,lairArtReview:p.get('lairArtReview')==='1',lairArtModules,onLairArtReview:fn=>{window.applyLairArtReview=fn}}):{ok:false,reason:localContactLoadError||'preview module unavailable'};
    }
    if(natureActive?.terrainBoxCull){
      const source=natureActive.terrainBoxCull;
      natureStatus.terrainBoxCull=source.apply?source.apply({B,scene,objects,enabled:true,localContactOK:natureStatus.localContact?.ok===true}):{ok:false,applied:false,reason:source.reason||'terrain box cull unavailable'};
      if(source.capture&&typeof window!=='undefined')window.captureTerrainBoxCulling=()=>source.capture(B,scene,objects);
    }
    if(natureActive?.horizonCapSource){
      const source=natureActive.horizonCapSource;
      const result=source.apply?source.apply(B,scene,batches,baseLayout,source,{localContactRequested:p.get('localContact')==='1',localContactOK:natureStatus.localContact?.ok===true}):{ok:false,applied:false,reason:source.reason||'horizon source unavailable'};
      natureStatus.horizonCaps=result;if(result.ok&&result.applied)worldInstances-=3;
    }
    if(natureActive?.flowerRootAudit&&typeof window!=='undefined')window.captureFlowerRoots=()=>natureActive.flowerRootAudit.capture(B,scene,batches,natureActive.flowerRootAudit.raw);
    if(natureActive?.wetShoreNativeAudit&&wetShore?.applied&&typeof window!=='undefined')window.captureWetShoreNative=()=>natureActive.wetShoreNativeAudit(B,scene,batches,wetShore.report);
    if(p.get('lairArtReview')==='1'&&lairArtLoadError&&natureStatus.localContact?.ok) natureStatus.localContact.lairArtReview={ok:false,applied:false,reason:lairArtLoadError};
    if(p.get('architectureTerrainAudit')==='1')window.captureArchitectureTerrain=()=>captureArchitectureTerrain(B,scene,w,valley,layout,batches);
    if(p.get('mirrorRuinContactAudit')==='1'&&w.index===0)window.captureMirrorRuinContact=siteId=>captureMirrorRuinContact({B,scene,w,batches,createTerrain:createNativeTerrainHeight,siteId});
    else delete window.captureMirrorRuinContact;
    if(p.get('ordinaryShrineGround')==='1'&&p.get('ordinaryShrineNativeAudit')==='1'&&w.index===0)window.captureOrdinaryShrineGround=siteId=>captureOrdinaryShrineGround({B,scene,batches,siteId,createTerrain:createNativeTerrainHeight});
    else delete window.captureOrdinaryShrineGround;
    if(p.get('legacyRuinContact')==='1'&&p.get('legacyRuinNativeAudit')==='1'&&w.index===0)window.captureLegacyRuinContact=siteId=>captureLegacyRuin({B,scene,batches,createTerrain:createNativeTerrainHeight,siteId});
    else delete window.captureLegacyRuinContact;
    if(p.get('worldArtAudit')==='1'&&natureActive){
      window.thirdTreeFadeInspect=()=>({eye:lastThirdEye,player:{x:lastHX,y:lastHY},batches:batches.filter(b=>b.ghost&&isFadeTree(b.key)).map(b=>({key:b.key,opaque:b.shown.length,ghostEnabled:b.ghost.isEnabled(),ghostCount:b.ghost.isEnabled()?(b.engine2LandmarkDirect?1:b.ghost.thinInstanceCount):0,alpha:b.ghost.material.alpha,instances:b.ghost.isEnabled()?Array.from(b.faded.subarray(0,(b.engine2LandmarkDirect?1:b.ghost.thinInstanceCount)*16)).filter((_,i)=>i%16===12||i%16===14):[]}))});
      // One-shot test-only introspection of actual existing vegetation.
      window.__lcOcclusionSites=()=>batches.filter(b=>b.ghost&&isFadeTree(b.key)).flatMap(b=>b.items.map(a=>({key:b.key,x:a.x,y:a.y,height:a.height,renderHeight:a.renderHeight,renderRadius:a.renderRadius,r:a.r,renderGround:a.renderGround,matrix:Array.from(a.matrix||[])})));
      window.__lcOcclusionPredict=(hero,eye)=>{
        const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],o=[eye.x,eye.y,eye.z],ground=valley.land(hero.x,hero.y);
        return batches.filter(b=>b.ghost&&isFadeTree(b.key)).flatMap(b=>b.items.filter(a=>a.height>32&&thirdTreeOccludes(a,hero,eye,ground)&&thirdTreeCoverageStable(b.treeCoverage,b.level,a.matrix,hero,eye,ground).hit).flatMap(a=>{
          const p=b.mesh.getVerticesData(B.VertexBuffer.PositionKind),ix=b.mesh.getIndices(),M=a.matrix,pts=[];
          for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];pts.push([M[0]*x+M[4]*y+M[8]*z+M[12],M[2]*x+M[6]*y+M[10]*z+M[14],M[1]*x+M[5]*y+M[9]*z+M[13]])}
          const hits=[20,35].map(h=>{const d=sub([hero.x,hero.y,ground+h],o),where=[];for(let i=0;i<ix.length;i+=3){const q=pts[ix[i]],e1=sub(pts[ix[i+1]],q),e2=sub(pts[ix[i+2]],q),k=cross(d,e2),det=dot(e1,k);if(Math.abs(det)<1e-9)continue;const inv=1/det,ss=sub(o,q),u=inv*dot(ss,k);if(u<0||u>1)continue;const j=cross(ss,e1),v=inv*dot(d,j);if(v<0||u+v>1)continue;const t=inv*dot(e2,j);if(t>0&&t<1)where.push(t)}
            return {endpointHeight:h,trianglesHit:where.length,firstFraction:where.length?Math.min(...where):null};});
          if(!hits.some(h=>h.trianglesHit))return [];
          return [{key:b.key,x:a.x,y:a.y,height:a.height,renderGround:a.renderGround,renderRadius:a.renderRadius,renderHeight:a.renderHeight,mesh:b.mesh.name,activeTriangles:ix.length/3,hits}];
        }));
      };
      window.captureArtArch222Native=()=>batches.filter(b=>b.arch222).map(b=>{try{if(!b.engine2LandmarkDirect&&b.mesh.thinInstanceCount<1)return {key:b.key,valid:null,reason:'not visible'};return {key:b.key,...inspectBabylonModularArchitecture(B,b.mesh,b.arch222.expected,Array.from(Float32Array.from(b.arch222.matrix)),b.arch222.sourceMaterial,{instanceIndex:b.engine2LandmarkDirect?null:0})};}catch(e){return {key:b.key,valid:false,reason:String(e.message||e)}}});
      window.captureArtArch222Supports=()=>{
        const base=window.captureTurboPrecinctSupports();const byId=new Map();
        const names={shrine:'static:shrine:1090:743','ruin-smart':'static:ruin:1230:816','ruin-architect':'static:ruin:1322.2254839696195:914.641624241664'};
        for(const p of base.placements){const raw=p.raw,site=p.id===names.shrine?'shrine':p.id===names['ruin-smart']?'ruin-smart':'ruin-architect';const b=batches.find(q=>q.key===site&&q.arch222);if(!b)continue;const a=b.items[0],terrain=createNativeTerrainHeight(B,scene,{x:a.x,z:a.y,radius:130}),plan=planArchitectureGroundSite044({id:p.id,x:a.x,z:a.y,matrix:b.arch222.matrix},raw,p,(x,z)=>terrain.height(x,z));
          let native;try{native=b.engine2LandmarkDirect||b.mesh.thinInstanceCount>0?inspectBabylonModularArchitecture(B,b.mesh,b.arch222.expected,Array.from(Float32Array.from(b.arch222.matrix)),b.arch222.sourceMaterial,{instanceIndex:b.engine2LandmarkDirect?null:0}):{valid:null,reason:'not visible at pre-capture pose'};}catch(e){native={valid:false,reason:String(e.message||e)}}
          p.upperSourcePreserved=false;p.arch222=natureStatus.arch222[site];p.nativeMesh=native;p.fullGround={ok:plan.ok,supportReady:plan.supportReady,missing:plan.missing,supportMissing:plan.supportMissing,warnings:plan.warnings,reasons:plan.reasons,floorClearance:plan.floorClearance,maxExposedSupport:plan.maxExposedSupport,threshold:plan.threshold,toe:plan.toe?{minRise:plan.toe.minRise,maxRise:plan.toe.maxRise,withinNaturalStep:plan.toe.withinNaturalStep}:null};byId.set(p.id,p.fullGround);
        }
        return {...base,arch222:natureStatus.arch222||{},fullGround:Object.fromEntries(byId)};
      };
      window.captureTurboPrecinctSupports=()=>{
        const ids={shrine:'static:shrine:1090:743','ruin-smart':'static:ruin:1230:816','ruin-architect':'static:ruin:1322.2254839696195:914.641624241664'};
        const reports={shrine:natureStatus.westShrineReport,...natureStatus.westernPrecinct};
        const samples=x=>(x?.witnesses||[]).map(q=>({x:q.worldX,z:q.worldZ,surfaceY:q.supportY,terrainY:q.terrainY}));
        return {placements:Object.entries(reports).filter(([key,r])=>r&&r.floorSupport&&ids[key]).map(([key,r])=>{
          const roles=[];if(r.foundation?.support?.['masonry-bottom'])roles.push({role:'foundation-bottom',samples:samples(r.foundation.support['masonry-bottom'])});
          if(r.stairs?.support?.['stair-bottom'])roles.push({role:'step-bottom',samples:samples(r.stairs.support['stair-bottom'])});
          if(r.shoeSupport?.['torii-shoe-bottom'])roles.push({role:'shoe-bottom',samples:samples(r.shoeSupport['torii-shoe-bottom'])});
          const floor=samples(r.floorSupport);const missing=[...floor,...roles.flatMap(x=>x.samples)].filter(q=>!Object.values(q).every(Number.isFinite)).length;
          const upperSourcePreserved=r.upperSourcePreserved===true||(key==='shrine'?r.retainedUpper===6532:key==='ruin-smart'?r.retainedUpper===1262:r.retainedUpper===1489);
          return {id:ids[key],roles,floor,missing,upperSourcePreserved,raw:r};}),westGarden:natureStatus.westGarden,raw:reports,treeCoverage:batches.filter(b=>b.treeCoverage).map(b=>({key:b.key,...b.treeCoverage.report}))};
      };
      window.worldArtAuditSnapshot=async(label='scene')=>{
        const edge=await import('./nature-edge-band.mjs?v=1'),N=97,S=w.size,values=[];
        for(let y=0;y<N;y++)for(let x=0;x<N;x++)values.push(valley.bank(x*S/(N-1),y*S/(N-1)));
        const points=a=>(a||[]).map(q=>({x:q.x,y:q.y,r:q.r||0}));
        const groups={size:S,paths:(w.paths||[]).map(points),cross:(w.cross||[]).map(points),rocks:points(w.rocks),bush:points(w.bush),bases:points(w.bases),towers:points(w.towers),bosses:points(w.bosses),camps:points(w.camps)};
        const items=batches.flatMap(b=>b.items.map(a=>({key:b.key,x:a.x,y:a.y,r:a.renderRadius||a.r,h:a.renderHeight||a.height,angle:a.angle||0,decorative:Boolean(a.decorative),westShrinePrecinct:Boolean(a.westShrinePrecinct),westGarden:Boolean(a.westGarden),westGardenRecipe:a.westGardenRecipe??null,westGardenRole:a.westGardenRole??null,westGardenSourceX:a.westGardenSourceX??null,westGardenSourceY:a.westGardenSourceY??null,westGardenSourceR:a.westGardenSourceR??null,westGardenSourceKey:a.westGardenSourceKey??null,westGardenSourceHeightScale:a.westGardenSourceHeightScale??null,village:Boolean(a.village),villageGroup:a.villageGroup??null,integrated:a.integrated||null,integratedRole:a.integratedRole||null,integratedHeightScale:a.integratedHeightScale||1,gardenRole:a.gardenRole||null,gardenSourceX:a.gardenSourceX??null,gardenSourceY:a.gardenSourceY??null,gardenSourceR:a.gardenSourceR??null,gardenAnchorX:a.gardenAnchorX??null,gardenAnchorY:a.gardenAnchorY??null,gardenAnchorR:a.gardenAnchorR??null,gardenComplex:a.gardenComplex??null,gardenNarrowX:a.gardenNarrowX??null,gardenNarrowZ:a.gardenNarrowZ??null,gardenSink:a.gardenSink??null,gardenTerrainGround:a.gardenTerrainGround??null,gardenVisualGround:a.gardenVisualGround??null,smartShore:Boolean(a.smartShore),shoreMoved:Boolean(a.shoreMoved),shoreToken:a.shoreToken||null,shoreBlocked:a.smartShore?w.river.blocked(a.x,a.y):null,shoreRing:a.shoreMoved?Array.from({length:8},(_,i)=>i*Math.PI/4).every(t=>w.river.blocked(a.x+Math.cos(t)*a.r*.8,a.y+Math.sin(t)*a.r*.8)):null,shorePathClear:a.shoreMoved?!w.paths.some(l=>pathDist(a,l)<100+a.r*.35)&&!w.cross.some(l=>pathDist(a,l)<45+a.r*.35)&&!valley.bridges.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<116+a.r):null,authoredRadius:a.r,focalRole:a.focalRole||null,focalSafe:a.focalSafe||null,clear:a.decorative?edge.edgeBandClear(w,valley,{...a,r:Math.max(a.r,a.renderRadius||0)}):null,actualClear:a.decorative?edge.edgeBandClear(w,valley,{...a,r:a.renderRadius||a.r}):null})));
        const cam=scene.activeCamera,e=scene.getEngine(),perspective=cam.mode===B.Camera.PERSPECTIVE_CAMERA,focal=e.getRenderHeight()/(2*Math.tan(cam.fov*.5));
        const ortho=e.getRenderWidth()/Math.max(1,(cam.orthoRight-cam.orthoLeft)||1);
        const batchStats=batches.map(b=>({key:b.key,visible:b.shown.length,triangles:b.mesh.getTotalIndices()/3,level:b.level,small:b.shown.filter(a=>{
           const span=Math.max(a.renderHeight,a.renderRadius*2);
           return span*(perspective?focal/Math.max(10,Math.hypot(a.x-cam.position.x,(a.renderGround||0)+a.renderHeight*.5-cam.position.y,a.y-cam.position.z)):ortho)<28
        }).length}));
        return {w:groups,items,bank:{width:N,values},palette:auditPalette,frames:[{label,draws:e._drawCalls.current,triangles:scene.getActiveIndices()/3,batches:batchStats}],profile:natureStatus.worldArt?.profile||null};
      };
    }
    if(w.index===0&&p.get('environmentVisibilityAudit')==='1'&&typeof window!=='undefined')window.captureEnvironmentVisibility=async()=>{const mod=await import('./environment-visibility-probe.mjs?v=1');return mod.captureEnvironmentVisibility(B,scene,batches,objects);};
    w.nightLamps=layout.filter(a=>a.asset==='lantern'&&a.renderHeight>0).map(a=>({x:a.x,z:a.y,y:a.renderGround+a.renderHeight*.73,size:Math.max(7,Math.min(22,a.renderHeight*.85))}));
    if(w.index===0&&valley.battleground&&p.get('droneReadability')!=='off'){
      const leaves=batches.filter(b=>b.ghost&&DRONE_CANOPY_ASSETS.has(b.key)).flatMap(b=>b.items);
      for(const z of w.camps??[])if(z.species==='hunterdrone'&&z.kind==='camp'){
        const h=z.home||z;
        droneCanopies.set(z,leaves.filter(a=>(a.x-h.x)**2+(a.y-h.y)**2<225**2));
      }
    }
    if(w.rocks.some(o=>o.zone)){
      w.groves=layout.filter(a=>a.asset==='sakura'||a.asset==='bamboo')
        .map(a=>({x:a.x,z:a.y,y:valley.land(a.x,a.y),height:a.height,pink:a.asset==='sakura',seed:a.seed}));
    }
    if(w.index===0&&!outletPlan?.ok){const repaired=toggleNativeFallWall(B,scene,true);if(repaired.some(r=>!r.ok))console.warn('Sakura waterfall repair guard',repaired);}
    if(w.index===0&&outletPlan?.ok&&p.get('outletNativeAudit')==='1'){
      natureStatus.outletNativeAtCreation=auditOutletNative(B,scene,outletPlan,{stage:'creation',allowRepair:true});
      if(typeof window!=='undefined')window.captureOutletLifecycle=({repair=false}={})=>auditOutletNative(B,scene,outletPlan,{stage:'after-render',allowRepair:repair===true});
      if(!natureStatus.outletNativeAtCreation.ok)console.warn('Outlet native consistency HOLD',natureStatus.outletNativeAtCreation);
    }
    source=(valley.battleground?'Sakura Battleground · ':'Classic · ')+(valley.n+1)+'²';
  }
  function update(v,sky=null){
    if(!valley)return;syncBridgeVisuals();syncBridgeDebris(v);
    if(sky!==lastSky&&riverMat){
      naturePools?.update(sky);if(mineralGlow){mineralGlow.level=mineralGlow.enabled?(mineralGlow.living?livingMineralLevel(sky):mineralGlowLevel(sky)):0;mineralGlow.tex.level=mineralGlow.level;}if(natureRidgeMaterial){const n=sky?.moonStrength||0;natureRidgeMaterial.emissiveColor.set(.019+.013*n,.026+.019*n,.029+.029*n);}
      if(sky){riverMat.diffuseColor.set(...sky.waterTint);riverMat.emissiveColor.set(...sky.waterGlow)}
      else {riverMat.diffuseColor.set(1,1,1);riverMat.emissiveColor.set(.012,.045,.051)}
      if(nightGlowMat){
        const glow=sky?.lamp||0;
        nightGlowMat.alpha=.78*glow;
        for(const b of batches)if(b.light)b.light.setEnabled(glow>.018&&(b.extraLightPlans?b.lightCount:b.shown.length)>0);
      }
      lastSky=sky;
    }
    const t=v.time||0;
    if(livingShrineVisual?.step(t)?.restoreOriginal)lastX=NaN;
    if(livingNightCoverActive)naturePools?.tick?.(sky,t,performance.now());
    if(water)water.vOffset=-t*.086;
    if(foam)foam.vOffset=-t*.85;
    const width=v.cw/v.scale,height=v.ch/v.scale,cx=v.cam.x,cy=v.cam.y;
    const hx=v.player?.x||0,hy=v.player?.y||0;
    const focus=droneCanopies.size?chooseDroneFocus(v.camps||[],v.player,v.cameraFree,v.inspectedCamp):null;
    const fx=focus?.x??null,fy=focus?.y??null;
    const focusMoved=(fx===null)!==(lastDroneX===null)||fx!==null&&(Math.abs(fx-lastDroneX)>=5||Math.abs(fy-lastDroneY)>=5);
    const cp=scene.activeCamera?.position,thirdEye=turboTreeFade&&v.thirdPerson&&scene.activeCamera?.mode===B.Camera.PERSPECTIVE_CAMERA&&cp?{x:cp.x,y:cp.z,z:cp.y}:null,heroGround=thirdEye?valley.land(hx,hy):0;
    const farPose=farFlora&&(!farFloraAudit||window.farSceneryPreviewEnabled!==false)&&v.thirdPerson&&scene.activeCamera?.mode===B.Camera.PERSPECTIVE_CAMERA&&scene.activeCamera.maxZ>v.thirdPerson.far?v.thirdPerson:null;
    const farMoved=!!farPose!==!!lastFarPose||!!farPose&&(Math.hypot(farPose.eye.x-lastFarPose.eye.x,farPose.eye.y-lastFarPose.eye.y,farPose.eye.z-lastFarPose.eye.z)>12||Math.hypot(farPose.forward.x-lastFarPose.forward.x,farPose.forward.y-lastFarPose.forward.y,farPose.forward.z-lastFarPose.forward.z)>.025);
    const visible=farMoved||thirdEyeChanged(lastThirdEye,thirdEye)||focusMoved||!(Math.abs(hx-lastHX)<9&&Math.abs(hy-lastHY)<9&&Math.abs(cx-lastX)<18&&Math.abs(cy-lastY)<18&&Math.abs(width-lastWidth)<22&&Math.abs(height-lastHeight)<22&&v.ca===lastCa&&v.sa===lastSa&&v.sin===lastPitch);
    const tick=Math.floor(t*(mobile?12:18)),wind=tick!==lastWind&&!fast;
    if(!visible&&!wind)return;
    let shrineRestorePending=false;
    const s=v.sin||.65,c=v.cos||.74;
    const screened=visible&&focus&&width<valley.S?chooseDroneCanopy(droneCanopies.get(focus)||[],focus,v,valley.land(fx,fy)):null;
    if(visible)droneCanopyFaded=Number(Boolean(screened));
    for(const b of batches){
      if(!visible&&(!wind||!b.wind))continue;
      if(visible){
        b.shown.length=0;let ghosts=0,shrineMode='none';const shrineVisual=b===livingShrineBatch?livingShrineVisual:null;const ghostGeometryReady=!b.ghostLink||syncSeparatedThinGeometry(b.ghostLink,b.mesh,b.ghost);const near=b.far&&farPose?new Set():null;
        for(const a of b.items){
          const x=a.x-cx,y=a.y-cy,margin=Math.max(a.r*1.6,62)+58;
          if(Math.abs(x*v.ca+y*v.sa)>width*.5+margin)continue;
          if(Math.abs((x*v.sa-y*v.ca)*s)>height*.57+margin+a.height*c)continue;
          if(near)near.add(a);
          const shrineSite=shrineVisual?.site===a,shrineReplace=shrineSite&&shrineVisual.active();
          if(a===screened){if(shrineSite)shrineMode='ghost';if(!shrineReplace)b.faded.set(a.matrix,ghosts++*16);continue}
          if(b.ghost&&ghostGeometryReady&&a.height>32&&width<valley.S){
            const dx=a.x-hx,dy=a.y-hy;
            const front=dy*v.ca-dx*v.sa;
            if(thirdEye&&isFadeTree(b.key)?(thirdTreeOccludes(a,{x:hx,y:hy},thirdEye,heroGround)&&thirdTreeCoverageStable(b.treeCoverage,b.level,a.matrix,{x:hx,y:hy},thirdEye,heroGround).hit):(front>0&&front*s<(a.height-14)*c+8&&Math.abs(dx*v.ca+dy*v.sa)<a.r*.88+10)){
              if(shrineSite)shrineMode='ghost';if(!shrineReplace)b.faded.set(a.matrix,ghosts++*16);continue
            }
          }
          if(shrineSite)shrineMode='opaque';if(!shrineReplace)b.shown.push(a);
        }
        if(shrineVisual?.setMode(shrineMode)?.restoreOriginal){
          // Recompute compact matrices next frame; fail closed to original.
          shrineRestorePending=true;
        }
        if(b.far){
          const f=b.far,cam=scene.activeCamera,aspect=scene.getEngine().getRenderWidth()/Math.max(1,scene.getEngine().getRenderHeight());
          const chosen=farPose?selectDistantInstances(b.items,near,farPose,aspect,cam.maxZ,f.triangles,f.budget):[];
          for(let i=0;i<chosen.length;i++)f.matrices.set(chosen[i].matrix,i*16);
          f.count=chosen.length;f.mesh.thinInstanceCount=f.count;f.mesh.setEnabled(f.count>0);if(f.count)f.mesh.thinInstanceBufferUpdated('matrix');
        }
        if(b.ghost){
          b.ghost.setEnabled(ghosts>0);if(b.engine2LandmarkDirect){if(ghosts)b.ghost.freezeWorldMatrix(B.Matrix.FromArray(b.faded));}else{b.ghost.thinInstanceCount=ghosts;if(ghosts)b.ghost.thinInstanceBufferUpdated('matrix')}
        }
      }
      const count=b.shown.length;
      if(visible&&count&&b.lods){
        // Orthographic projection gives all instances in a batch the same pixel scale.
        let size=b.diameter*v.scale,threshold=[96,53,27];
        if(b.engine2Landmark||b.engine2RockActive){const cam=scene.activeCamera;threshold=b.engine2Landmark?[155,82,40]:[135,70,28];size=b.engine2Landmark?45:0;
          if(cam?.mode===B.Camera.PERSPECTIVE_CAMERA){const focal=scene.getEngine().getRenderHeight()/(2*Math.tan(cam.fov*.5));for(const a of b.shown){const height=Math.max(a.renderHeight,a.renderRadius*2),dist=Math.max(10,Math.hypot(a.x-cam.position.x,(a.renderGround||0)+a.renderHeight*.5-cam.position.y,a.y-cam.position.z));size=Math.max(size,height*focal/dist);}if(b.engine2RockActive&&b.shown.length>24)size=Math.min(size,120);}
        }
        if(b.engine2OrdinaryAiryActive){const cam=scene.activeCamera;if(cam?.mode===B.Camera.ORTHOGRAPHIC_CAMERA&&Number.isFinite(cam.orthoRight-cam.orthoLeft)&&cam.orthoRight>cam.orthoLeft)size=Math.min(94,b.diameter*scene.getEngine().getRenderWidth()/(cam.orthoRight-cam.orthoLeft));}
        let l=b.level;
        while(l<3&&size<threshold[l]*.93)l++;
        while(l>0&&size>threshold[l-1]*1.07)l--;
        if(l!==b.level){b.mesh.setIndices(b.lods[l],null,false);if(b.ghostLink)syncSeparatedThinGeometry(b.ghostLink,b.mesh,b.ghost);else if(b.ghost&&!b.engine2LandmarkDirect&&b.ghost.geometry!==b.mesh.geometry)b.ghost.setIndices(b.lods[l],null,false);b.level=l}
      }
      if(visible){b.mesh.setEnabled(count>0);if(!b.engine2LandmarkDirect)b.mesh.thinInstanceCount=count;
        if(b.light){const lights=b.extraLightPlans?(b.lightCount=appendVisibleLampMatrices(b.lightMatrices,b.shown,b.extraLightPlans,{cx,cy,width,height,ca:v.ca,sa:v.sa,s,c})):count;
          b.light.thinInstanceCount=lights;b.light.setEnabled(lights>0&&(sky?.lamp||0)>.018);}
      }
      if(!count){if(visible&&b.light?.thinInstanceCount)b.light.thinInstanceBufferUpdated('matrix');continue;}
      for(let i=0;i<count;i++){
        const a=b.shown[i],k=i*16;
        if(visible)b.matrices.set(a.matrix,k);
        if(b.wind&&!fast){
          b.matrices[k+4]=a.matrix[5]*(.022*Math.sin(1.48*t+a.seed)+.011*Math.sin(2.37*t+a.x*.05));
          b.matrices[k+6]=a.matrix[5]*.013*Math.sin(1.73*t+a.seed);
          if(Number.isFinite(a.wetReedPivotY))natureActive?.wetReedAnchor?.module?.anchorWetWind(b.matrices,k,a.matrix,a.wetReedPivotY);
        }
      }
      if(b.engine2LandmarkDirect)b.mesh.freezeWorldMatrix(B.Matrix.FromArray(b.matrices));else b.mesh.thinInstanceBufferUpdated('matrix');
      if(visible&&b.light?.thinInstanceCount)b.light.thinInstanceBufferUpdated('matrix');
    }
    if(visible){lastFarPose=farPose?{eye:{...farPose.eye},forward:{...farPose.forward}}:null;lastX=cx;lastY=cy;lastHX=hx;lastHY=hy;lastWidth=width;lastHeight=height;lastCa=v.ca;lastSa=v.sa;lastPitch=v.sin;lastDroneX=fx;lastDroneY=fy;lastThirdEye=thirdEye?{...thirdEye}:null}
    if(shrineRestorePending)lastX=NaN;
    lastWind=tick;
  }
  // The rendered Sakura crossing has a stone cap .55 above the navigation surface.
  function minionDeckOffset(x,y){
    for(const b of deckBridges){
      if(bridgeState&&!bridgeState.isPassable(bridgeState.bridges[valley.bridges.indexOf(b)]))continue;
      const dx=x-b.x,dy=y-b.y;
      if(Math.abs(dx)>122||Math.abs(dy)>122)continue;
      const l=Math.abs(dx*b.c+dy*b.s),r=Math.abs(dx*b.s-dy*b.c);
      if(l<84&&r<34)return .55;
    }
    return 0;
  }
  // A crossing fits inside an axis-aligned box of radius 142 (86 + 56).
  // Use the identical land sampler when the entire contact footprint misses it.
  function minionSurfaceAt(x,y,extent){
    if(!valley)return null;
    for(const b of valley.bridges)
      if(Math.abs(x-b.x)<142+extent&&Math.abs(y-b.y)<142+extent)return null;
    return valley.land;
  }
  if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('quarryLights')==='1')window.quarryLightsInspect=()=>{const b=batches.find(x=>x.key==='lantern-focal');return {plans:b?.extraLightPlans||[],pool:naturePools?.info(),baseVisible:b?.shown.length||0,lightCount:b?.lightCount||0,enabled:b?.light?.isEnabled()||false,sourceTriangles:b?.light?.getTotalIndices()/3,mat:b?.light?.material?.name,sceneLightCount:scene.lights.length};};
  if(typeof window!=='undefined')window.naturePreviewInspect=()=>({status:natureStatus,pools:naturePools?.info()||null,embeddedExteriorPeaks:natureEmbeddedPeaks,active:!!natureActive,batches:batches.filter(b=>b.engine2Landmark||b.engine2RockActive||b.engine2OrdinaryAiryActive||['pine','bamboo','grass','flower','bush','cedar','vermilion'].includes(b.key)).map(b=>({key:b.key,items:b.items.length,visible:b.shown.length,ghost:b.ghost?.isEnabled()||false,level:b.level,triangles:b.mesh.getTotalIndices()/3,alphaTest:b.mesh.material.needAlphaTesting()})),total:batches.reduce((n,b)=>n+b.items.length,0)});
  if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('natureVertexUploadQA')==='1')window.natureVertexUploadInspect=()=>({reedAnchor:natureStatus.wetReedAnchor??null,groups:batches.filter(b=>b.natureVertexUpload).map(b=>({key:b.key,witness:b.natureVertexUpload,vertices:b.mesh.getTotalVertices(),indices:b.mesh.getTotalIndices(),visible:b.shown.length,items:b.items.map(a=>({x:a.x,y:a.y,r:a.r,height:a.height,token:a.shoreToken,matrix:a.matrix}))}))});
  if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('premiumArchitectureQA')==='1'){
    window.setPremiumArchitecture=on=>premiumArchitecture?.toggle(on);
    window.premiumArchitectureInspect=()=>({surface:premiumArchitecture?.inspect()??null,groups:batches.filter(b=>b.premiumArchitecture).map(b=>({key:b.key,counts:b.premiumArchitecture.counts,vertices:b.mesh.getTotalVertices(),indices:b.mesh.getTotalIndices(),material:b.mesh.material.name,expectedUVLength:b.premiumArchitecture.uvLength,actualUVLength:b.mesh.getVerticesData(B.VertexBuffer.UVKind)?.length??0,ghostUVLength:b.ghost?.getVerticesData(B.VertexBuffer.UVKind)?.length??0,items:b.items.map(a=>({x:a.x,y:a.y,r:a.r,height:a.height,matrix:a.matrix})),visible:b.shown.length,ghost:!!b.ghost}))});
  }
  // Test-only reversible switch on the actual existing batches; no fake scene,
  // extra meshes/materials or change to gameplay/layout. Default is candidate.
  if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('mineralOutcropQA')==='1'){
    window.setMineralOutcropQA=on=>{
      if(mineralGlow)return 0;
      const rows=batches.filter(b=>b.mineral);
      for(const b of rows){const next=on?b.mineral.candidate:b.mineral.original;next.applyToMesh(b.mesh);b.mesh.thinInstanceRefreshBoundingInfo(true);b.mineral.active=!!on;}
      return rows.length;
    };
    window.mineralOutcropInspect=()=>batches.filter(b=>b.mineral).map(b=>({key:b.key,active:b.mineral.active,report:b.mineral.report,contact:b.mineral.contact,vertices:b.mesh.getTotalVertices(),indices:b.mesh.getTotalIndices(),material:b.mesh.material.name,meshId:b.mesh.uniqueId,instances:b.mesh.thinInstanceCount,items:b.items.map(a=>({x:a.x,y:a.y,r:a.r,height:a.height,matrix:a.matrix})),shown:b.shown.length}));
  }
  if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('mineralGlowQA')==='1'){
    window.mineralGlowInspect=()=>mineralGlow?{active:mineralGlow.enabled,level:mineralGlow.tex.level,texture: mineralGlow.tex.getSize(),material:mineralGlow.material.name,warmup:mineralGlow.warmup.slice(),pool:naturePools?.info(),groups:batches.filter(b=>b.mineralGlow).map(b=>({key:b.key,mat:b.mesh.material.name,vertices:b.mesh.getTotalVertices(),indices:b.mesh.getTotalIndices(),visible:b.mesh.thinInstanceCount,receiveShadows:b.mesh.receiveShadows,uvs:b.mesh.getVerticesData(B.VertexBuffer.UVKind)?.length??0,lit:!b.mesh.material.disableLighting})),borrowers:scene.meshes.filter(m=>m.material===mineralGlow.material).map(m=>m.name).sort(),lights:scene.lights.length}:null;
    window.setMineralGlowQA=on=>{if(!mineralGlow)return false;mineralGlow.enabled=!!on;mineralGlow.level=on?(mineralGlow.living?livingMineralLevel(lastSky):mineralGlowLevel(lastSky)):0;mineralGlow.tex.level=mineralGlow.level;naturePools?.setMineralGlow?.(!!on);return true;};
  }
  async function preflightMineralGlow(){
    if(!mineralGlow)return;
    const cam=scene.activeCamera,old=cam.mode,engine=scene.getEngine(),oldPass=engine.currentRenderPassId,owned=batches.filter(b=>b.mineralGlow);
    try{for(const mode of [B.Camera.ORTHOGRAPHIC_CAMERA,B.Camera.PERSPECTIVE_CAMERA]){cam.mode=mode;cam.getProjectionMatrix(true);engine.currentRenderPassId=cam.renderPassId;for(const b of owned){const n=b.mesh.thinInstanceCount;try{if(!n)b.mesh.thinInstanceCount=1;await b.mesh.material.forceCompilationAsync(b.mesh,{useInstances:true});mineralGlow.warmup.push({key:b.key,mode});}finally{b.mesh.thinInstanceCount=n;}}}}finally{engine.currentRenderPassId=oldPass;cam.mode=old;cam.getProjectionMatrix(true);}
  }
  async function preflightPremiumArchitecture(){if(!premiumArchitecture)return;for(const b of batches)if(b.premiumArchitecture)for(const mesh of [b.mesh,b.ghost].filter(Boolean)){await mesh.material.forceCompilationAsync(mesh,{useInstances:true});}}
  return {prepare,setup,update,clear,preflightBridgeFragments,preflightPremiumArchitecture,preflightMineralGlow,mineralGlowTexture:()=>mineralGlow?.tex??null,westBridgeLampAnchor:()=>valley&&natureActive?selectWestBridgeLamp(valley.bridges[0],batches,B.VertexBuffer.PositionKind):null,bindVillageRuinTrim:tex=>{if(villageRuinMat&&tex){villageRuinMat.diffuseTexture=tex;for(const b of batches)if(b.precinctRuin&&b.ghost)b.ghost.material.diffuseTexture=tex;}},shadowCasters:()=>batches.filter(b=>/^(sakura|maple|sakura-rich|maple-rich|sakura-landmark|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|ruin-smart|ruin-architect|lantern)$/.test(b.key)).map(b=>b.mesh).concat(bridgeCasters,nightLairCasters),minionDeckOffset,minionSurfaceAt,get terrainActive(){return !!valley},height:(x,y)=>duelGround&&(x-duelGround.x)**2+(y-duelGround.y)**2<=(duelGround.radius+8)**2?.65:bridgeState?.bridges.some(b=>!bridgeState.isPassable(b)&&bridgeState.onDeck(b,{x,y}))?valley.land(x,y):valley?.height(x,y)||0,
    info:()=>({naturePreview:{...natureStatus,active:!!natureActive},bridgeVisuals:bridgeVisuals.map(q=>({id:q.id,variant:q.variant,wear:q.wear||0,triangles:q.triangles,assemblyRequested:!!q.assemblyRequested,assemblyActive:!!q.assembly,assemblyPieces:q.assembly?.cache?.shownPieces??null,water:q.variant==='closed'||q.variant==='repairing',debris:q.rubble.isEnabled()})),terrainSource:source,waterCount:water?3:0,worldInstances,worldBatches:batches.length,farScenery:batches.filter(b=>b.far).map(b=>({key:b.key,count:b.far.count,triangles:b.far.count*b.far.triangles,active:b.far.mesh.isEnabled()})),droneCanopyFocus:lastDroneX,droneCanopyFaded,
      sceneryGLB:Object.keys(KIT).filter(key=>library.has(key)).length,sceneryPlaced:worldInstances,sceneryErrors:failures.size,
      nightPanels:batches.reduce((n,b)=>n+(b.light?.isEnabled()?b.light.thinInstanceCount:0),0),foliageLevels:batches.filter(b=>b.lods).map(b=>b.level),sceneryVisible:batches.reduce((n,b)=>n+b.shown.length,0)}),
    dispose(){disposed=true;clear();library.clear();failures.clear()}
  };
}
