// Private preview preflight. Runs before creating any outlet geometry,
// with the immutable authored two-instance group (not compact live slots).
import {buildOutletFlow} from './outlet-flow.mjs';
import {removeFallWaterWall} from './fall-wall-repair.mjs';
import {buildCascadePixels} from './cascade-material.mjs';
const KEYS=['fall','Falls_flow0','Falls_flow1'];
const fail=reason=>({ok:false,reason});
const req={nature2:'1',natureComposition:'1',worldArt:'B',riverArt:'C',integratedNature:'F',premiumPrecinct:'1',turboPrecinct044:'1',focalBridge:'B',naturalRiverbank:'B',farview:'1',farflora:'1',stableFog:'1',resetCampLifecycle:'1'};
export function outletPreviewScope({w,valley,query,quality,mobile,fast,high,natureActive,webgpu}){
 return query?.get('outletFlowPreview')==='1'&&w?.index===0&&w.size===3000&&valley?.S===3000&&valley.n===128&&!!valley.battleground&&natureActive===true&&quality==='Ultra'&&mobile===true&&fast===false&&high===false&&webgpu===false&&!query.has('legacyWorld')&&[null,'full'].includes(query.get('battleground'))&&Object.entries(req).every(([k,v])=>query.get(k)===v);
}
function matricesFor(items,info){
 const out=[];
 for(const a of items){
  const scale=Math.min(a.height/info.h,a.r*2.08/info.span),sx=(a.sx||scale)*(a.gardenNarrowX||1),sy=(a.sy||Math.min(a.height/info.h,scale*1.34))*(a.integratedHeightScale||1),sz=(a.sz||scale)*(a.gardenNarrowZ||1);
  const angle=a.angle,co=Math.cos(angle),si=Math.sin(angle),centerX=info.cx*sx,centerZ=info.cz*sz,ground=a.base-(a.gardenSink||0);
  out.push([sx*co,0,-sx*si,0,0,sy,0,0,sz*si,0,sz*co,0,a.x-centerX*co-centerZ*si,ground-info.minY*sy,a.y+centerX*si-centerZ*co,1]);
 }return out;
}
export function sameAuthoredMatrices(flat,expected){
 return flat?.length===32&&expected?.length===2&&expected.every((m,j)=>m?.length===16&&m.every((x,i)=>Number.isFinite(x)&&Number.isFinite(flat[j*16+i])&&Math.abs(x-flat[j*16+i])<.0005));
}
function applyOwnedCascade(scene,material,texture){
 const size=texture?.getSize?.();
 if(material?.name!=='cascade foam'||material.diffuseTexture!==texture||material.alpha!==.9||texture?.name!=='cascade'||size?.width!==128||size?.height!==128||typeof texture.getContext!=='function'||typeof texture.update!=='function'||scene.meshes.some(m=>m.material===material)||scene.materials.some(m=>m!==material&&m.diffuseTexture===texture))return fail('unowned or mismatched cascade source');
 const ctx=texture.getContext(),before={pixels:ctx.getImageData(0,0,128,128),hasAlpha:texture.hasAlpha,useAlpha:material.useAlphaFromDiffuseTexture,alpha:material.alpha},image=ctx.createImageData(128,128);
 image.data.set(buildCascadePixels()); // identical accepted private material fixture
 try{ctx.putImageData(image,0,0);texture.update(false);texture.hasAlpha=true;material.useAlphaFromDiffuseTexture=true;material.alpha=.74;}
 catch(e){
  // Never silently continue with partially changed material.
  try{ctx.putImageData(before.pixels,0,0);texture.update(false);texture.hasAlpha=before.hasAlpha;material.useAlphaFromDiffuseTexture=before.useAlpha;material.alpha=before.alpha;}
  catch(rollback){throw Error('cascade rollback failed: '+String(rollback.message||rollback));}
  return fail('cascade material apply failed: '+String(e.message||e));
 }
 return {ok:true,material:material.name,texture:texture.name,alpha:material.alpha};
}
export function prepareOutletAtCreation(args){
 if(!outletPreviewScope(args))return fail('preview disabled or unvalidated world/profile');
 const {library,grouped,scene,material,texture}=args;
 const items=grouped.get('fall');
 if(!items||items.length!==2||grouped.get(KEYS[1])!==items||grouped.get(KEYS[2])!==items)return fail('complete authored outlet groups missing');
 for(let i=0;i<2;i++){const a=items[i],p=i?3088:-88,angle=i?Math.PI*.25:-Math.PI*.75;if(a.asset!=='fall'||a.x!==p||a.y!==p||a.r!==113||a.height!==127||a.base!==-10||a.angle!==angle)return fail('authored outlet site drift');}
 const [bodyInfo,f0,f1]=KEYS.map(k=>library.get(k));if(!bodyInfo?.data||!f0?.data||!f1?.data)return fail('source assets missing');
 const removed=removeFallWaterWall(bodyInfo.data);if(!removed.ok)return fail('baseline wall guard: '+removed.reason);
 const body={...bodyInfo.data,indices:removed.indices};
 const matrices={body:matricesFor(items,bodyInfo),flow0:matricesFor(items,f0),flow1:matricesFor(items,f1)};
 const r=buildOutletFlow({body,flow0:f0.data,flow1:f1.data,matrices});if(!r.ok)return r;
 // All exact geometry, source, and authored matrix checks have passed;
 // apply the existing owned material BEFORE allocating any replacement mesh.
 let m;try{m=applyOwnedCascade(scene,material,texture)}catch(e){if(String(e.message||e).startsWith('cascade rollback failed'))throw e;return fail('cascade preparation failed: '+String(e.message||e));}
 if(!m.ok)return m;
 return {ok:true,data:{fall:{...body,...r.body},Falls_flow0:{...r.flow0,colors:null},Falls_flow1:{...r.flow1,colors:null}},matrices:{fall:matrices.body,Falls_flow0:matrices.flow0,Falls_flow1:matrices.flow1},report:{...r.report,material:m,wallRemoved:removed.removed.length,fullAuthoredBoundsAtCreation:true}};
}
