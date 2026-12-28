const fs=require('node:fs'),path=require('node:path');
const base=require('./patch-world-fringe.cjs'),needle='  return {prepare,setup,update,clear,preflightBridgeFragments,';
const lod='if(b.engine2RockActive){const cam=scene.activeCamera;threshold=[135,70,28];size=0;';
if(base.split(needle).length!==2||base.split(lod).length!==2)throw Error('unexpected landmark hook seam');
let out=base.replace(needle,fs.readFileSync(path.join(__dirname,'landmark-toggle.txt'),'utf8').replace('.filter(q=>q.margin>35&&q.h>43&&q.dp>=q.r+6&&q.dp<250).sort((a,b)=>a.score-b.score).slice(0,25)', '.sort((a,b)=>a.score-b.score)')+'\n'+needle).replace(lod,`if(b.engine2Landmark){const cam=scene.activeCamera;threshold=[155,82,40];size=45;
          if(cam?.mode===B.Camera.PERSPECTIVE_CAMERA){const focal=scene.getEngine().getRenderHeight()/(2*Math.tan(cam.fov*.5));for(const a of b.shown){const h=Math.max(a.renderHeight,a.renderRadius*2),d=Math.max(10,Math.hypot(a.x-cam.position.x,(a.renderGround||0)+a.renderHeight*.5-cam.position.y,a.y-cam.position.z));size=Math.max(size,h*focal/d);}}
        }else if(b.engine2RockActive){const cam=scene.activeCamera;threshold=[135,70,28];size=0;`);

// Keep one native landmark in the existing visibility/LOD/ghost loop, but use
// exact direct world matrices rather than a thin instance (invisible artifact).
const pairs=[
 ["mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();", "mesh.freezeWorldMatrix(B.Matrix.FromArray(matrices));mesh.refreshBoundingInfo(true);"],
 ["ghost.thinInstanceSetBuffer('matrix',faded,16,false);ghost.setEnabled(false);", "ghost.freezeWorldMatrix(B.Matrix.FromArray(matrices));ghost.refreshBoundingInfo(true);ghost.setEnabled(false);"],
 ["engine2Landmark:true};", "engine2Landmark:true,engine2LandmarkDirect:true};"],
 ["b.ghost.setEnabled(ghosts>0);b.ghost.thinInstanceCount=ghosts;", "b.ghost.setEnabled(ghosts>0);if(b.engine2LandmarkDirect){if(ghosts)b.ghost.freezeWorldMatrix(B.Matrix.FromArray(b.faded));}else b.ghost.thinInstanceCount=ghosts;"],
 ["if(ghosts)b.ghost.thinInstanceBufferUpdated('matrix')", "if(ghosts&&!b.engine2LandmarkDirect)b.ghost.thinInstanceBufferUpdated('matrix')"],
 ["b.mesh.setEnabled(count>0);b.mesh.thinInstanceCount=count;", "b.mesh.setEnabled(count>0);if(!b.engine2LandmarkDirect)b.mesh.thinInstanceCount=count;"],
 ["b.mesh.thinInstanceBufferUpdated('matrix');", "if(b.engine2LandmarkDirect)b.mesh.freezeWorldMatrix(B.Matrix.FromArray(b.matrices));else b.mesh.thinInstanceBufferUpdated('matrix');"]
];
for(const [a,b] of pairs){if(out.split(a).length!==2)throw Error('direct seam '+a);out=out.replace(a,b)}
module.exports=out;
