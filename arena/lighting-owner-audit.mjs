// On-demand, read-only actual active shader/material/light ownership. No probes or draws.
const rgb=c=>c&&[c.r,c.g,c.b].every(Number.isFinite)?[c.r,c.g,c.b]:null;
function category(m){
 const names=[];for(let n=m;n&&names.length<8;n=n.parent)names.push(n.name||'');const s=names.join(' / ');
 if(/^cached-m[01]:/.test(m.name))return 'minion';
 if(/custom-hero-|cached-h\d+:|hero-rig|ronin/i.test(s))return 'hero';
 if(/Buran|Oreshek|Kitsune|fox|companion|cached-p\d+:/i.test(s))return 'pet';
 if(/jungle-|night hunt.*wolf|scarab|plasma|golem|cached-monster/i.test(s))return 'monster';
 if(/classic \/ (sakura|maple|pine|bamboo|grass|bush|flower|cedar|vermilion|crag|limestone|basalt|peak)|distant flora/i.test(s))return 'vegetation';
 if(/classic \/ (house|castle|shrine|ruin|gate|lantern|forge|merchant|inn|villa)|vermilion stone crossing|tower|citadel/i.test(s))return 'architecture';
 if(/night.*pool|moon|area-energy|contact|night panels|effect|fragment/i.test(s))return 'intentional-effect-or-overlay';
 return 'unclassified';
}
export function inspectLightingOwners(scene,{limit=48,perCategory=6}={}){
 const c=scene?.activeCamera,e=scene?.getEngine?.(),active=scene?.getActiveMeshes?.();if(!c||!e||!active?.data)return{ok:false,reason:'no rendered active scene'};
 const pass=c.renderPassId,rows=[],seen=new Set(),counts=new Map();
 for(let i=0;i<active.length&&rows.length<limit;i++){
  const mesh=active.data[i];if(!mesh?.material||!mesh.isEnabled?.())continue;
  const type=category(mesh),material=mesh.material,k=type+':'+material.uniqueId;if(seen.has(k)||(counts.get(type)||0)>=perCategory)continue;
  seen.add(k);counts.set(type,(counts.get(type)||0)+1);
  const fx=mesh.subMeshes?.map(s=>s._drawWrappers?.[pass]?.effect).filter(Boolean)||[];
  rows.push({category:type,mesh:mesh.name,material:material.name,class:material.getClassName?.()||null,unlit:material.unlit??null,disableLighting:material.disableLighting??null,emissive:rgb(material.emissiveColor),emissiveTexture:material.emissiveTexture?.name||null,emissiveIntensity:material.emissiveIntensity??null,albedo:rgb(material.albedoColor||material.diffuseColor),maxLights:material.maxSimultaneousLights??null,receiveShadows:!!mesh.receiveShadows,vertexColors:!!mesh.useVertexColors,lightSources:(mesh.lightSources||mesh._lightSources||[]).map(l=>l.name),effects:fx.map(f=>({key:f.key??null,defines:f.defines??null,ready:f._isReady===true}))});
 }
 return{ok:true,camera:{mode:c.mode,pass},lights:scene.lights.map(l=>({name:l.name,class:l.getClassName?.(),enabled:l.isEnabled?.(),intensity:l.intensity,diffuse:rgb(l.diffuse),range:Number.isFinite(l.range)?l.range:null,position:l.position?.asArray?.()||null,direction:l.direction?.asArray?.()||null,shadows:!!l.getShadowGenerator?.()})),rows,note:'active material owners only, names heuristic except exact cached minion; not a measured pixel response or physical light attenuation proof'};
}
