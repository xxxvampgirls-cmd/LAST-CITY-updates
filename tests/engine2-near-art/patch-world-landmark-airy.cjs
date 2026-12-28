const fs=require('node:fs'),path=require('node:path');
const base=require('./patch-world-fringe.cjs'),needle='  return {prepare,setup,update,clear,preflightBridgeFragments,';
const lod='if(b.engine2RockActive){const cam=scene.activeCamera;threshold=[135,70,28];size=0;';
if(base.split(needle).length!==2||base.split(lod).length!==2)throw Error('unexpected landmark hook seam');
module.exports=base.replace(needle,fs.readFileSync(path.join(__dirname,'landmark-toggle.txt'),'utf8').replace('.filter(q=>q.margin>35&&q.h>43&&q.dp>=q.r+6&&q.dp<250).sort((a,b)=>a.score-b.score).slice(0,25)', '.sort((a,b)=>a.score-b.score)')+'\n'+needle).replace(lod,`if(b.engine2Landmark){const cam=scene.activeCamera;threshold=[155,82,40];size=45;
          if(cam?.mode===B.Camera.PERSPECTIVE_CAMERA){const focal=scene.getEngine().getRenderHeight()/(2*Math.tan(cam.fov*.5));for(const a of b.shown){const h=Math.max(a.renderHeight,a.renderRadius*2),d=Math.max(10,Math.hypot(a.x-cam.position.x,(a.renderGround||0)+a.renderHeight*.5-cam.position.y,a.y-cam.position.z));size=Math.max(size,h*focal/d);}}
        }else if(b.engine2RockActive){const cam=scene.activeCamera;threshold=[135,70,28];size=0;`);
