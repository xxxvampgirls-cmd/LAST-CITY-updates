const base=require('./patch-world-ordinary-airy-dense.cjs');
const active='b.lods=enable?b.engine2Levels:b.engine2Old;';
const size='let l=b.level;';
if(base.split(active).length!==2||base.split(size).length!==2)throw Error('ordinary LOD seams changed');
module.exports=base.replace(active,active+'b.engine2OrdinaryAiryActive=enable&&assets[b.key]?.fringeCards==="ordinary-airy";')
.replace(size,`if(b.engine2OrdinaryAiryActive){
 const cam=scene.activeCamera;
 if(cam?.mode===B.Camera.ORTHOGRAPHIC_CAMERA&&Number.isFinite(cam.orthoRight-cam.orthoLeft)&&cam.orthoRight>cam.orthoLeft){
   // Actual projected world diameter, not global map zoom. Keep at least LOD1
   // in overhead; LOD0 exists for close third-person capture.
   size=Math.min(94,b.diameter*scene.getEngine().getRenderWidth()/(cam.orthoRight-cam.orthoLeft));
 }
} `+size);
