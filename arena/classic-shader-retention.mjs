/* Match-local bounded ownership of compiled PBR programs. Babylon 9.39 returns
 * the same cached Effect and acquires one reference on repeated createEffect.
 * Keep that reference while the match is active, then release it normally.
 * No shader defines, materials, render quality or engine-global PersistentMode
 * change. The ordinary scene/material references remain Babylon's. */
const isPbr=name=>name==='pbr'||name?.vertex==='pbr'&&name?.fragment==='pbr';
const isStandard=name=>name==='default'||name?.vertex==='default'&&name?.fragment==='default';
export function isPerspectiveFoliageEffect(name,opts,legacyDefines){
 if(!isStandard(name))return false;
 const d=String(typeof opts==='object'&&!Array.isArray(opts)?opts?.defines??'':legacyDefines??'');
 const flags=new Set(d.split('\n').map(x=>x.trim().replace(/^#define\s+/,'')));
 const required=['MAINUV1','UV1','DIFFUSE','DIFFUSEDIRECTUV 1','NORMAL','VERTEXCOLOR','NUM_BONE_INFLUENCERS 0','INSTANCES','THIN_INSTANCES','SHADOWS','CAMERA_PERSPECTIVE','MAXLIGHTCOUNT 3'];
 return required.every(f=>flags.has(f))&&(flags.has('ALPHABLEND')||flags.has('ALPHATEST'))&&!flags.has('DETAIL')&&!flags.has('EMISSIVE')&&!flags.has('LC_SMART_GROUND');
}
export function retainPbrEffects(engine,maxEntries=64,{retainPerspectiveFoliage=false,maxWorldStandardEntries=0,exactPerspectivePins=false}={}){
 const original=engine.createEffect,holds=new Map(),worldHolds=new Map(),exactHolds=new Map();let exactAttempt=0,exactAcquired=0,exactTransferred=0;let worldWarm=0,worldHits=0,worldAcquired=0,worldEvicted=0;let active=true,acquired=0,evicted=0,standardWarm=0,perspectiveAcquired=0,perspectiveEvicted=0;
 const limit=Math.max(0,Math.floor(maxEntries)),worldLimit=Math.max(0,Math.min(32,Math.floor(maxWorldStandardEntries)||0));
 function wrapped(...args){
  const effect=original.apply(this,args);
  const perspective=retainPerspectiveFoliage&&isPerspectiveFoliageEffect(args[0],args[1],args[4]);
  if(!active||this!==engine||!effect||exactAttempt||exactHolds.has(effect))return effect;
  const ordinary=limit>0&&(isPbr(args[0])||standardWarm&&isStandard(args[0])||perspective);
  const world=worldLimit>0&&worldWarm>0&&isStandard(args[0]);
  if(!ordinary&&!world)return effect;
  if(holds.has(effect)){const classification=holds.get(effect);holds.delete(effect);holds.set(effect,classification);return effect;}
  if(worldHolds.has(effect)){worldHolds.delete(effect);worldHolds.set(effect,true);if(world)worldHits++;return effect;}
  // A cache hit acquires ownership through the engine's ordinary public API.
  // Suppress duplicate callbacks; the caller's original invocation is untouched.
  const pinArgs=args.slice();
  if(pinArgs[1]&&typeof pinArgs[1]==='object'&&!Array.isArray(pinArgs[1]))pinArgs[1]={...pinArgs[1],onCompiled:undefined,onError:undefined};
  pinArgs[6]=undefined;pinArgs[7]=undefined;
  const pin=original.apply(this,pinArgs);
  if(pin!==effect){pin?.dispose();return effect;} // never substitute a shader
  if(world&&!ordinary){
   worldHolds.set(effect,true);worldAcquired++;
   if(worldHolds.size>worldLimit){const oldest=worldHolds.keys().next().value;worldHolds.delete(oldest);oldest.dispose();worldEvicted++}
   return effect;
  }
  holds.set(effect,perspective?'perspective':'other');acquired++;if(perspective)perspectiveAcquired++;
  if(holds.size>limit){const oldest=holds.keys().next().value;if(holds.get(oldest)==='perspective')perspectiveEvicted++;holds.delete(oldest);oldest.dispose();evicted++}
  return effect;
 }
 engine.createEffect=wrapped;
 return {
  // The exact private manifest uses a separate bounded pool. No ordinary
  // LRU eviction from attempts; normal future use of an exact-pinned effect
  // also bypasses ordinary retention. One held reference per effect.
  // A validated actor binding owns its detached submesh references locally;
  // ownerLocal suppresses ordinary retention only, never enables the global pool.
  withExactAttempt(fn,{ownerLocal=false}={}){if(!active||(!exactPerspectivePins&&ownerLocal!==true))throw Error('exact pin pool disabled');exactAttempt++;try{return fn()}finally{exactAttempt--}},
  canPinExact(key,family){if(!active||!exactPerspectivePins||!['pbr','default'].includes(family))return false;return [...exactHolds].some(([e])=>e.key===key)||[...exactHolds.values()].filter(v=>v===family).length<(family==='pbr'?3:5)},
  pinExact(effect,args,family,key){
   if(!effect||effect.key!==key||!this.canPinExact(key,family)||engine._compiledEffects?.[key]!==effect)return false;
   if(exactHolds.has(effect))return true;
   if(holds.has(effect)){holds.delete(effect);exactHolds.set(effect,family);exactTransferred++;return true;}
   if(worldHolds.has(effect)){worldHolds.delete(effect);exactHolds.set(effect,family);exactTransferred++;return true;}
   const pinArgs=args.slice();if(pinArgs[1]&&typeof pinArgs[1]==='object'&&!Array.isArray(pinArgs[1]))pinArgs[1]={...pinArgs[1],onCompiled:undefined,onError:undefined};pinArgs[6]=undefined;pinArgs[7]=undefined;
   const pin=original.apply(engine,pinArgs);if(pin!==effect){pin?.dispose();return false;}
   exactHolds.set(effect,family);exactAcquired++;return true;
  },
  dropExact(effect){if(exactHolds.delete(effect))effect.dispose()},
  clearExact(){for(const e of exactHolds.keys())e.dispose();exactHolds.clear()},
  async withStandard(fn){standardWarm++;try{return await fn()}finally{standardWarm--}},
  async withWorldStandard(fn){worldWarm++;try{return await fn()}finally{worldWarm--}},
  info(){return{retained:holds.size,limit,acquired,evicted,...(exactPerspectivePins?{exactRetained:exactHolds.size,exactPbr:[...exactHolds.values()].filter(v=>v==='pbr').length,exactStandard:[...exactHolds.values()].filter(v=>v==='default').length,exactAcquired,exactTransferred}:{}),...(worldLimit?{worldRetained:worldHolds.size,worldLimit,worldHits,worldAcquired,worldEvicted}:{}),...(retainPerspectiveFoliage?{perspectiveAcquired,perspectiveEvicted,currentPerspective:[...holds.values()].filter(x=>x==='perspective').length}:{})}},
  dispose(){if(!active)return;active=false;if(engine.createEffect===wrapped)engine.createEffect=original;for(const effect of holds.keys())effect.dispose();holds.clear();for(const effect of worldHolds.keys())effect.dispose();worldHolds.clear();for(const effect of exactHolds.keys())effect.dispose();exactHolds.clear()}
 };
}

/* The actual sweep found the same untextured, unskinned PBR family with
 * vertex colors absent and regular instances, with/without alpha blend.
 * Compile those four forms using a disabled proxy (no scene draw).
 * Babylon generates the correct device-specific defines itself. */
export async function warmPbrVariants(B,scene){
 const mesh=B.MeshBuilder.CreateBox('shader preflight only',{size:1},scene);
 const material=new B.PBRMaterial('shader preflight only',scene);
 mesh.setEnabled(false);mesh.isPickable=false;mesh.useVertexColors=false;mesh.receiveShadows=false;mesh.material=material;
 material.metallic=0;material.roughness=.75;material.backFaceCulling=false;material.twoSidedLighting=true;
 material.usePhysicalLightFalloff=true;material.enableSpecularAntiAliasing=true;material.transparencyMode=B.Material.MATERIAL_OPAQUE;
 try{
  await material.forceCompilationAsync(mesh,{useInstances:false});
  await material.forceCompilationAsync(mesh,{useInstances:true});
  material.alpha=.5;material.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
  await material.forceCompilationAsync(mesh,{useInstances:true});
  // Full 5x5 trace observed an uninstanced vertex-colored alpha PBR variant.
  mesh.setVerticesData(B.VertexBuffer.ColorKind,new Float32Array(mesh.getTotalVertices()*4).fill(1));
  mesh.useVertexColors=true;mesh.hasVertexAlpha=false;material.twoSidedLighting=false;material.enableSpecularAntiAliasing=false;
  await material.forceCompilationAsync(mesh,{useInstances:false});
 }finally{mesh.dispose();material.dispose();}
 // Mayk's actual weapon fades with the hero. Preflight its precise alpha variant.
 // Keep the shared material untouched; restore the original mesh visibility even on failure.
 const weapon=scene.getMeshByName('classic-weapon-mayak');
 if(weapon?.material&&weapon.getTotalVertices()>0){const visibility=weapon.visibility;
  try{weapon.visibility=.5;await weapon.material.forceCompilationAsync(weapon,{useInstances:false});}
  finally{weapon.visibility=visibility;}
 }
}


// Actual tower shard trace has a textured StandardMaterial UV/normal alpha
// variant, with and without shadow reception. Use the already loaded garden
// atlas as a texture-bearing proxy; shader defines are identical, no art drawn.
export async function warmTowerShardVariants(B,scene){
 const texture=scene.getTextureByName('garden atlas');if(!texture)return;
 const mesh=B.MeshBuilder.CreateBox('tower shader preflight only',{size:1},scene);
 const mat=new B.StandardMaterial('tower shader preflight only',scene);
 mesh.setEnabled(false);mesh.isPickable=false;mesh.useVertexColors=false;mesh.material=mat;
 mat.diffuseTexture=texture;mat.specularColor=new B.Color3(.22,.22,.22);mat.specularPower=48;
 try{
  mesh.visibility=.5;
  for(const receive of [false,true]){mesh.receiveShadows=receive;await mat.forceCompilationAsync(mesh,{useInstances:false});}
 }finally{mesh.dispose();mat.diffuseTexture=null;mat.dispose();}
}
