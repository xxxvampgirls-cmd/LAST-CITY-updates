const fs=require('fs'),Module=require('module'),B=require(process.env.LC_BABYLON_JS||'/tmp/lab-babylon.js');
const old=Module._load;Module._load=function(request,...rest){if(request==='babylonjs')return B;return old.call(this,request,...rest)};require(process.env.LC_BABYLON_LOADERS_JS||'/tmp/lab-loaders.js');Module._load=old;
(async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),camera=new B.ArcRotateCamera('cam',1,1,6,new B.Vector3(0,1,0),scene);scene.activeCamera=camera;new B.HemisphericLight('light',new B.Vector3(0,1,0),scene);
 const results=[];
 for(const [file,names] of [['Volchok-Curious-Lab.glb',['curious_paw_31']],['Volchok-True-Sit-Spaced-Lab.glb',['sit_supported_volume_spaced']],['actual-pet-studies/Hohotala-Reduced-half-Lab.glb',['walk_lab_fit','run_lab_volume','jump_lab_volume','land_lab_volume']]]){
  const bytes=new Uint8Array(fs.readFileSync(file));const asset=await B.SceneLoader.LoadAssetContainerAsync('',bytes,scene,undefined,'.glb');
  asset.addAllToScene();const meshes=asset.meshes.filter(m=>m.getTotalVertices()>0);if(meshes.length!==2)throw Error('Missing LOD meshes');
  for(const name of names){
   const group=asset.animationGroups.find(a=>a.name===name);if(!group)throw Error('Missing animation '+name);
   asset.animationGroups.forEach(g=>g.stop());group.start(true);group.pause();let active=0,maxWeight=0;
   for(let k=0;k<=12;k++){group.goToFrame(group.from+(group.to-group.from)*k/12);scene.render();for(const m of meshes){const mm=m.morphTargetManager;for(let j=8;j<(mm?.numTargets||0);j++){const w=mm.getTarget(j).influence;if(w>1e-3){active++;maxWeight=Math.max(maxWeight,w)}}}}
   const row={file,animation:name,bones:asset.skeletons[0].bones.length,clips:asset.animationGroups.length,morphs:meshes.map(m=>m.morphTargetManager?.numTargets),activeCorrectiveSamples:active,maxCorrectiveWeight:maxWeight};
   if((name.endsWith('_volume')||name==='sit_supported_volume_spaced')&&(!active||maxWeight<.5))throw Error('Corrective weights not animated '+name);
   if((name==='walk_lab_fit'||name==='curious_paw_31')&&active)throw Error('Unexpected corrective weights');
   results.push(row);console.log(row);
  }asset.removeAllFromScene();asset.dispose()
 }
 fs.writeFileSync('lab-v14-babylon-null.json',JSON.stringify({engine:B.Engine.Version,renderer:'NullEngine only, no GPU or browser visual/speed assertion',results},null,2));scene.dispose();engine.dispose()
})().catch(e=>{console.error(String(e.stack||e));process.exit(1)})
