import {planTerrainFoundation} from './architecture-terrain-placement.mjs';
import {buildTerrainFoundation,mergeRetainedFoundation} from './architect-terrain-foundation.mjs';
export const RUIN_REFERENCE={x:1322.2254839696195,y:914.641624241664,footprint:[[-2.225,-1.975],[2.225,-1.975],[2.225,1.975],[-2.225,1.975]],floor:[[-1.57,-1.37],[1.60,-1.37],[1.60,1.44],[-1.57,1.44]],terrace:[[-1.56,-1.37],[1.55,-1.37],[1.55,-.45],[.10,1.37],[-1.56,1.37]]};
export function ruinReferencePlan(v,a,info){
 const scale=Math.min(a.height/info.h,a.r*2.08/info.span),sx=scale,sy=Math.min(a.height/info.h,scale*1.34),sz=scale,c=Math.cos(a.angle),s=Math.sin(a.angle),ground=a.base??v.land(a.x,a.y),m=[sx*c,0,-sx*s,0,0,sy,0,0,sz*s,0,sz*c,0,a.x-info.cx*sx*c-info.cz*sz*s,ground-info.minY*sy-(a.base==null?.45:0),a.y+info.cx*sx*s-info.cz*sz*c,1];
 return planTerrainFoundation(v,{id:'ruin-reference',kind:'ruin',matrix:m,footprint:RUIN_REFERENCE.footprint,floorFootprint:RUIN_REFERENCE.floor,floorY:.42,bottomY:0},{maxDatumDrop:10,maxExposedSupport:18,floorClearance:.35});
}
export function createRuinReference(v,plan,source){
 if(!['placement-candidate','support-plan-required','support-redesign'].includes(plan.status)||plan.minFloorClearance<.349)return {ok:false,reason:plan.status};
 const opts={footprint:RUIN_REFERENCE.terrace,floorY:.339,matrix:plan.matrix,maxTriangles:83,maxExposed:18,rubbleCount:3,
 braces:[{a:[.72,.17,.22],b:[1.32,.335,1.05],width:.075},{a:[.29,.17,.63],b:[.81,.335,1.26],width:.07}]};
 const f=buildTerrainFoundation(v,plan,opts);if(!f.ok)return f;
 // Source stone quadrant is isolated source piers only; keep F's timber sill and entire superstructure.
 const remove=(abc,d)=>abc.every(i=>d.uvs[i*2]<.5&&d.uvs[i*2+1]<.5&&d.positions[i*3+1]<.421);
 const merged=mergeRetainedFoundation(source,f.data,remove,1572);
 if(merged.retainedTriangles!==1489)throw Error('Unexpected F source foundation classifier '+merged.retainedTriangles);
 return {ok:true,data:merged.data,matrix:f.matrix,report:{...f.report,retainedTriangles:merged.retainedTriangles,totalTriangles:merged.data.indices.length/3,datumDrop:plan.datumDrop,floorClearance:plan.minFloorClearance,oldMaxGap:plan.maxGapBefore,sourceMatrix:plan.originalMatrix,matrix:plan.matrix,worldPolygon:plan.worldPolygon}};
}
