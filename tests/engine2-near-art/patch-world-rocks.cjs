const fs=require('node:fs'),path=require('node:path');
const base=fs.readFileSync(process.env.BASE_WORLD||path.resolve(__dirname,'../public-1810/classic-world.mjs'),'utf8');
const hooks=['runtime-toggle.txt','rock-toggle.txt'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n');
const needle='  return {prepare,setup,update,clear,preflightBridgeFragments,';
if(base.split(needle).length!==2)throw Error('unexpected source seam');const lod='const size=b.diameter*v.scale,threshold=[96,53,27];';if(base.split(lod).length!==2)throw Error('LOD seam absent');
module.exports=base.replace(needle,hooks+'\n'+needle).replace(lod,`let size=b.diameter*v.scale,threshold=[96,53,27];
        if(b.engine2RockActive){const cam=scene.activeCamera;threshold=[135,70,28];size=0;
          if(cam?.mode===B.Camera.PERSPECTIVE_CAMERA){const focal=scene.getEngine().getRenderHeight()/(2*Math.tan(cam.fov*.5));
            for(const a of b.shown){const height=Math.max(a.renderHeight,a.renderRadius*2),dist=Math.max(10,Math.hypot(a.x-cam.position.x,(a.renderGround||0)+a.renderHeight*.5-cam.position.y,a.y-cam.position.z));size=Math.max(size,height*focal/dist);}
            // Dense batches must not spend high LOD on dozens of distant rocks.
            if(b.shown.length>24)size=Math.min(size,120);
          }
        }`);
