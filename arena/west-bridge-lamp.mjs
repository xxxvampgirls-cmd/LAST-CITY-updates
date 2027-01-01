import {isCachedMinionKey} from './minion-lit.mjs';
const WEST={x:525.8349609375,y:455.33203125},APPROACH={x:641.3199025014109,y:503.1674602956362};
const RANGE=112,MAX_INTENSITY=180;
export const lampFalloff=(distance,night=1)=>{const t=Math.max(0,Math.min(1,night)),d2=Math.max(1e-6,distance*distance),a=Math.max(0,1-(d2/(RANGE*RANGE))**2);return MAX_INTENSITY*t*a*a/d2;};
// Actual existing lantern panel geometry centroid, transformed by authored matrix.
export function selectWestBridgeLamp(bridge,batches,positionKind){
 if(!bridge||Math.hypot(bridge.x-WEST.x,bridge.y-WEST.y)>.01||!Number.isFinite(bridge.c+bridge.s))return null;
 const lamps=batches.filter(b=>b.key==='lantern'&&b.light?.name==='night panels / lantern'&&b.light.material?.name==='sakura warm lamp and window panels');if(lamps.length!==1)return null;
 const b=lamps[0],p=b.light.getVerticesData(positionKind);if(!p?.length||p.length%3||!Array.prototype.every.call(p,Number.isFinite))return null;
 const local=[0,0,0];for(let i=0;i<p.length;i++)local[i%3]+=p[i];for(let i=0;i<3;i++)local[i]/=p.length/3;
 const sites=[];for(const s of [-1,1])for(const v of [-1,1])sites.push([bridge.x+s*bridge.c*88+v*bridge.s*48,bridge.y+s*bridge.s*88-v*bridge.c*48]);
 const matches=b.items.filter(a=>sites.some(([x,y])=>Math.hypot(a.x-x,a.y-y)<.001)&&a.matrix?.length===16&&a.matrix.every(Number.isFinite));
 matches.sort((a,b)=>Math.hypot(a.x-APPROACH.x,a.y-APPROACH.y)-Math.hypot(b.x-APPROACH.x,b.y-APPROACH.y)||a.x-b.x||a.y-b.y);const a=matches[0];if(!a)return null;
 const m=a.matrix,[x,y,z]=local,position=[x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]];
 if(Math.hypot(position[0]-a.x,position[2]-a.y)>8||position[1]<a.renderGround+8||position[1]>a.renderGround+35)return null;
 return {anchor:[a.x,a.y],position,ground:a.renderGround,source:b.light.name};
}
export function createWestBridgeLampPilot(B,scene,poses,anchor,{heroBody=null}={}){
 if(!anchor||anchor.source!=='night panels / lantern'||!anchor.position?.every(Number.isFinite)||scene.isDisposed||B.Engine.Version!=='9.39.0'||scene.getEngine().isWebGPU||scene.lights.length!==3||!['sky','sun','ability-light'].every(n=>scene.lights.some(l=>l.name===n&&l.isEnabled())))return null;
 const minions=[...poses].filter(([k,v])=>isCachedMinionKey(k)&&v.mesh?.name==='cached-'+k).map(([,v])=>v.mesh),uniqueMinions=new Set(minions);
 if(!minions.length||uniqueMinions.size!==minions.length||minions.some(m=>!scene.meshes.includes(m)||m.isDisposed?.())||[...poses].filter(([k])=>isCachedMinionKey(k)).length!==minions.length)return null;
 // Caller supplies only the existing controller's exact validated body; never
 // infer from all heroes, descendants or current camera visibility.
 let body=heroBody?.mesh||null,open=true;
 if(body&&(body.name!=='Mesh_0'||body.material!==heroBody.mat||body.material?.name!=='Material_0'||!scene.meshes.includes(body)||body.isDisposed?.()||uniqueMinions.has(body)))body=null;
 let selected=body?[...minions,body]:minions.slice();const unique=new Set(selected);
 let light;try{
  light=new B.PointLight('West bridge lantern — minion pilot',new B.Vector3(...anchor.position),scene);
  light.includedOnlyMeshes=selected.slice();light.diffuse=new B.Color3(1,.63,.28);light.specular=new B.Color3(.32,.20,.09);light.range=RANGE;light.falloffType=B.Light.FALLOFF_GLTF;light.intensity=0;
  const sources=m=>m.lightSources||m._lightSources||[];
  if(selected.some(m=>!sources(m).includes(light))||scene.meshes.some(m=>!unique.has(m)&&sources(m).includes(light))||light.getShadowGenerator?.())throw Error('pilot light ownership mismatch');
 }catch(e){light?.dispose();return null;}
 const includesHero=m=>!!body&&m===body&&(body.lightSources||body._lightSources||[]).includes(light)&&light.includedOnlyMeshes.includes(body);
 return {heroBodyIncluded:()=>includesHero(body),includesHero,seal(){open=false;},dropHeroBeforeReady(){if(!open)return false;if(!body)return true;try{light.includedOnlyMeshes=minions.slice();if((body.lightSources||body._lightSources||[]).includes(light)||minions.some(m=>!(m.lightSources||m._lightSources||[]).includes(light))||scene.meshes.some(m=>!uniqueMinions.has(m)&&(m.lightSources||m._lightSources||[]).includes(light)))return false;body=null;selected=minions.slice();return true;}catch{return false;}},update(sky){const t=Math.max(0,Math.min(1,Number(sky?.lamp)||0)),intensity=t*MAX_INTENSITY;if(light.intensity!==intensity)light.intensity=intensity;},info:()=>({anchor,range:RANGE,intensity:light.intensity,falloff:'Babylon glTF inverse-square smooth cutoff',includedMeshes:selected.length,shadow:false,lightName:light.name,...(heroBody?{includedMinionMeshes:minions.length,heroBodyIncluded:includesHero(body)}:{})}),dispose(){open=false;light.dispose()}};
}
