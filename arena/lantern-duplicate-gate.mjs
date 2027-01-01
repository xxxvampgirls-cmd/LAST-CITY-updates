// Exact duplicate legacy Sakura lantern render instances only. No mutation of
// source layout, world.lamps, gameplay obstacles, light-pool input, or positions.
export const VERSION='lantern-duplicate-gate-v1';
const TARGETS=[[201.06244584051365,2687.2146827320116,752.2286490192084],[312.7853172679887,2798.937554159486,824.848515447067]];
const fingerprint=rows=>{let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(rows);for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
export const nativeSignature=items=>fingerprint(items.map(q=>[q.x,q.y,q.r,q.height,Math.fround(q.renderGround??q.ground),Array.from(q.matrix||[],Math.fround)]));
export const lampsSignature=rows=>fingerprint(rows.map(q=>[q.x,q.y,q.r,q.kind]));
const EXPECTED_NATIVE='15914:16251d55:a196bd27',EXPECTED_LAMPS='2254:1a254ca5:6f69daf7';
export function planOrdinaryLanternDedup({items,world,groupKey,enabled=false}){
 const hold=reason=>({ok:false,applied:false,items,reason});
 if(!enabled)return {ok:true,applied:false,items,reason:'default-off'};
 if(groupKey!=='lantern'||world?.index!==0||world?.size!==3000||!Array.isArray(items)||items.length!==88||!Array.isArray(world.lamps)||world.lamps.length!==54)return hold('wrong scope');
 if(nativeSignature(items)!==EXPECTED_NATIVE||lampsSignature(world.lamps)!==EXPECTED_LAMPS)return hold('exact source mismatch');
 const removed=new Set(),groups=[];
 for(const [x,y,seed] of TARGETS){
  const all=items.map((q,i)=>({q,i})).filter(({q})=>q.x===x&&q.y===y);
  const colliders=world.lamps.filter(q=>q.x===x&&q.y===y);
  if(all.length!==3||colliders.length!==3||colliders.some(q=>q.kind!=='lamp'||q.r!==7))return hold('source multiplicity mismatch');
  if(all.some(({q})=>q.asset!=='lantern'||q.angle!==0||q.seed!==seed||q.r!==7||q.height!==23||q.matrix?.length!==16||q.base!=null||q.decorative||q.focalRole||q.gardenRole||q.integrated||q.westGarden||q.sx||q.sy||q.sz||q.gardenSink||q.gardenNarrowX||q.gardenNarrowZ||q.integratedHeightScale))return hold('unexpected role or transform');
  const keep=all[0].q;if(all.some(({q})=>q.renderGround!==keep.renderGround||q.renderHeight!==keep.renderHeight||q.renderRadius!==keep.renderRadius||q.matrix.some((v,j)=>!Object.is(v,keep.matrix[j]))))return hold('nonidentical actual matrices or bounds');
  for(const {i} of all.slice(1))removed.add(i);
  groups.push({x,y,keepIndex:all[0].i,removedIndices:all.slice(1).map(a=>a.i)});
 }
 if(removed.size!==4)return hold('expected four exact duplicates');
 return {ok:true,applied:true,items:items.filter((_,i)=>!removed.has(i)),report:{groups,before:88,after:84,removed:4,worldLampsUnchanged:54,geometryChanged:false,newDraws:0,source:EXPECTED_NATIVE,nightPanelVisualChangeNeedsNativeReview:true}};
}
