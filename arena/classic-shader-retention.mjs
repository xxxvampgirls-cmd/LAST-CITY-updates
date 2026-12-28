/* Match-local bounded ownership of compiled PBR programs. Babylon 9.39 returns
 * the same cached Effect and acquires one reference on repeated createEffect.
 * Keep that reference while the match is active, then release it normally.
 * No shader defines, materials, render quality or engine-global PersistentMode
 * change. The ordinary scene/material references remain Babylon's. */
const isPbr=name=>name==='pbr'||name?.vertex==='pbr'&&name?.fragment==='pbr';
export function retainPbrEffects(engine,maxEntries=64){
 const original=engine.createEffect,holds=new Map();let active=true,acquired=0,evicted=0,standardWarm=0;
 const limit=Math.max(0,Math.floor(maxEntries));
 function wrapped(...args){
  const effect=original.apply(this,args);
  if(!active||this!==engine||!limit||!effect||!(isPbr(args[0])||standardWarm&&(args[0]==='default'||args[0]?.vertex==='default'&&args[0]?.fragment==='default')))return effect;
  if(holds.has(effect)){holds.delete(effect);holds.set(effect,true);return effect;}
  // A cache hit acquires ownership through the engine's ordinary public API.
  // Suppress duplicate callbacks; the caller's original invocation is untouched.
  const pinArgs=args.slice();
  if(pinArgs[1]&&typeof pinArgs[1]==='object'&&!Array.isArray(pinArgs[1]))pinArgs[1]={...pinArgs[1],onCompiled:undefined,onError:undefined};
  pinArgs[6]=undefined;pinArgs[7]=undefined;
  const pin=original.apply(this,pinArgs);
  if(pin!==effect){pin?.dispose();return effect;} // never substitute a shader
  holds.set(effect,true);acquired++;
  if(holds.size>limit){const oldest=holds.keys().next().value;holds.delete(oldest);oldest.dispose();evicted++}
  return effect;
 }
 engine.createEffect=wrapped;
 return {
  async withStandard(fn){standardWarm++;try{return await fn()}finally{standardWarm--}},
  info(){return{retained:holds.size,limit,acquired,evicted}},
  dispose(){if(!active)return;active=false;if(engine.createEffect===wrapped)engine.createEffect=original;for(const effect of holds.keys())effect.dispose();holds.clear()}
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
