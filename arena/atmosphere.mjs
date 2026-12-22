import {treasury,combat} from './classic-combat.mjs?v=3';
// Original reusable GPU batches for combat and atmosphere. No mesh creation during combat.
export function createAtmosphere(B,scene,mobile,fast){
 const limit=mobile?120:240,groups=[],matrix=B.Matrix.Identity(),sc=new B.Vector3(),pos=new B.Vector3(),rot=new B.Quaternion();
 function batch(name,geometry,hex,count,alpha=1){const mat=new B.StandardMaterial(name,scene);mat.disableLighting=true;mat.emissiveColor=B.Color3.FromHexString(hex);mat.diffuseColor=B.Color3.Black();mat.alpha=alpha;mat.backFaceCulling=false;mat.disableDepthWrite=alpha<1;geometry.material=mat;geometry.isPickable=false;geometry.alwaysSelectAsActiveMesh=true;const data=new Float32Array(count*16);geometry.thinInstanceSetBuffer('matrix',data,16,false);geometry.thinInstanceCount=0;geometry.setEnabled(false);let b={mesh:geometry,mat,data,n:0,max:count};groups.push(b);return b}
 const sparks=batch('impact-sparks',B.MeshBuilder.CreatePolyhedron('sparks',{type:1,size:1},scene),'#ffcb7d',160,.88);
 const blue=batch('blue-bolts',B.MeshBuilder.CreateSphere('bolt',{diameter:2,segments:5},scene),'#8fe6ff',64,.9);
 const red=batch('red-bolts',B.MeshBuilder.CreateSphere('red-bolt',{diameter:2,segments:5},scene),'#ff8676',64,.9);
 const debris=batch('destruction-fragments',B.MeshBuilder.CreateBox('fragments',{size:1},scene),'#a79b86',96,1);
 const petals=batch('sakura drift',B.MeshBuilder.CreatePlane('sakura flakes',{size:1},scene),'#ffc0d9',mobile?18:42,.83);
 // One shared soft smoke texture and one bounded, depth-tested billboard batch.
 // Texture creation is deterministic, once per renderer; all motion follows actual simulation life.
 let dust=null,dustTexture=null,dustColors=null,towerDustCount=0,mistCount=0;
 function makeDust(){if(dust)return dust;dust=batch('tower stone dust',B.MeshBuilder.CreatePlane('tower dust sprites',{size:1},scene),'#b59d80',mobile?32:64,.86);
 dustTexture=new B.DynamicTexture('tower-dust-alpha',128,scene,false);
 const dc=dustTexture.getContext();dc.clearRect(0,0,128,128);
 for(let i=0;i<9;i++){const a=i*2.39996,r=i===0?0:12+(i%3)*7,x=64+r*Math.cos(a),y=64+r*Math.sin(a),size=25+(i%4)*5;
  const cloud=dc.createRadialGradient(x,y,2,x,y,size);cloud.addColorStop(0,'rgba(210,192,164,.6)');cloud.addColorStop(.48,'rgba(183,165,142,.26)');cloud.addColorStop(1,'rgba(150,134,119,0)');dc.fillStyle=cloud;dc.fillRect(x-size,y-size,size*2,size*2);
 }
 dustTexture.hasAlpha=true;dustTexture.update(false);
 dust.mat.diffuseTexture=dustTexture;dust.mat.useAlphaFromDiffuseTexture=true;dust.mat.emissiveTexture=dustTexture;dust.mat.emissiveColor=B.Color3.White();
 dust.mesh.hasVertexAlpha=true;dustColors=new Float32Array(dust.max*4);dust.mesh.thinInstanceSetBuffer('color',dustColors,4,false);return dust}
 function releaseDust(){if(!dust)return;const i=groups.indexOf(dust);if(i>=0)groups.splice(i,1);dust.mesh.dispose();dust.mat.dispose();dustTexture.dispose();dust=dustTexture=dustColors=null}

 function put(b,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){if(b.n>=b.max)return;sc.set(sx,sy,sz);pos.set(x,y,z);B.Quaternion.RotationYawPitchRollToRef(ry,rx,rz,rot);B.Matrix.ComposeToRef(sc,rot,pos,matrix);matrix.copyToArray(b.data,b.n++*16)}
 const battle=combat(B,scene,batch,put,sparks,debris,mobile);
 const money=treasury(B,scene,batch,put,mobile);
 function update(v,w,height,sky=null){towerDustCount=0;mistCount=0;if(w.index!==0)releaseDust();else if(v.towerDust?.length&&!dust)makeDust();for(let b of groups)b.n=0;let t=v.time||0,cam=v.cam;
 money(v,height);battle(v,height);
 if(dust&&w.index===0&&v.cw/v.scale<1550){
  const pitch=-Math.atan2(v.sin||.65,v.cos||.76),yaw=Math.atan2(-(v.sa||0),v.ca??1);
  for(const f of v.towerDust||[]){
   const elapsed=1-f.life/f.max,number=fast?6:mobile?10:16,scale=f.large?1.55:1;
   for(let j=0;j<number&&dust.n<dust.max;j++){
    const q=elapsed*1.25-(j%4)*.075;if(q<=0||q>=1)continue;
    const a=j*2.39996+f.a.x*.013,d=(6+q*(14+j%5*4))*scale;
    const x=f.a.x+Math.cos(a)*d+q*q*5,z=f.a.y+Math.sin(a)*d;
    const y=height(x,z)+scale*(8+q*(j%2?42:20)),size=scale*(16+q*38+(j%3)*4);
    const alpha=Math.min(1,q*9)*Math.pow(1-q,1.65)*.81,k=dust.n*4;
    dustColors[k]=dustColors[k+1]=dustColors[k+2]=1;dustColors[k+3]=alpha;
    put(dust,x,y,z,size,size,1,pitch,yaw,(j%3-1)*.24+q*.2);
   }
  }
  towerDustCount=dust.n;
  // A few quiet ground-hugging billows along the actual river: same bounded
  // billboard pool, tower effects always get capacity first, no extra draw call.
  if(sky?.mist>.05&&w.river?.stream&&!fast){
   const base=(cam.x+cam.y)*.5,limit=mobile?4:8;
   for(let j=0;j<limit&&dust.n<dust.max;j++){
    const q=base+(j-(limit-1)*.5)*78,point=w.river.stream(q+14*Math.sin(t*.07+j));
    const k=dust.n*4;dustColors[k]=.72;dustColors[k+1]=.90;dustColors[k+2]=1;dustColors[k+3]=sky.mist*.115;
    put(dust,point.x,height(point.x,point.y)+4,point.y,88,23,1,pitch,yaw,0);
    mistCount++;
   }
  }
  if(sky?.lamp>.05&&w.nightLamps){
   const radius=Math.min(540,v.cw/v.scale*.62);let halos=0;
   for(const lamp of w.nightLamps){
    if(halos>=(mobile?9:16)||dust.n>=dust.max)break;
    if(Math.abs(lamp.x-cam.x)>radius||Math.abs(lamp.z-cam.y)>radius)continue;
    const k=dust.n*4;dustColors[k]=1;dustColors[k+1]=.72;dustColors[k+2]=.30;dustColors[k+3]=sky.lamp*.21;
    put(dust,lamp.x,lamp.y,lamp.z,lamp.size*1.4,lamp.size*1.4,1,pitch,yaw,0);halos++;
   }
  }
  if(dust.n)dust.mesh.thinInstanceBufferUpdated('color');
 }
 for(let f of v.combatFx||[]){let life=Math.max(0,Math.min(1,f.life)),p=1-life,a=f.a,b=f.b;
 if(f.projectile&&b){let k=Math.min(1,f.windup?p*f.max/f.windup:p*1.7),pool=f.team===1?red:blue,dx=b.x-a.x,dz=b.y-a.y;for(let j=0;j<5&&pool.n<pool.max;j++){let u=Math.max(0,k-j*.035);put(pool,a.x+dx*u,height(a.x+dx*u,a.y+dz*u)+22+Math.sin(u*Math.PI)*8,a.y+dz*u,3.1-j*.48,3.1-j*.48,3.1-j*.48)}}
 if(f.radius&&sparks.n<sparks.max){let r=f.radius,number=fast?5:10,lift=3+Math.sin(p*Math.PI)*16;for(let j=0;j<number&&sparks.n<sparks.max;j++){let angle=j*Math.PI*2/number+r*.01,dist=r*p*.73;put(sparks,a.x+Math.cos(angle)*dist,lift,a.y+Math.sin(angle)*dist,1.2+life*1.8,3+life*4,1.2+life*1.8,p*3,angle,p*4)}}
 if(f.destruction&&debris.n<debris.max){let lift=Math.max(1,Math.sin(p*Math.PI)*35);for(let j=0;j<14&&debris.n<debris.max;j++){let angle=j*2.39996,dist=p*(15+j*3);put(debris,a.x+Math.cos(angle)*dist,lift,a.y+Math.sin(angle)*dist,3+j%3,4+j%4,3+j%2,p*7,angle,p*4)}}
 }
 // Keep room for combat effects. No world particles on the tactical overview.
 if(!fast&&w.groves&&v.cw/v.scale<1250){
  const radius=Math.min(560,v.cw/v.scale*.64);
  let lights=0;
  for(const a of w.groves){
   if(Math.abs(a.x-cam.x)>radius||Math.abs(a.z-cam.y)>radius)continue;
   if(a.pink){
    for(let k=0;k<4&&petals.n<petals.max;k++){
     const phase=t*.23+a.seed+k*.25,u=phase-Math.floor(phase);
     const x=a.x+u*26+12*Math.cos(phase*5+k),z=a.z+18*Math.sin(a.seed+k+u*3);
     put(petals,x,a.y+2+a.height*.73*(1-u),z,2.4,1.4,1,phase*4,k+u*5,phase*2);
    }
    if(sky?.firefly>.25&&lights<20&&sparks.n<sparks.max){
     const g=t*.75+a.seed,size=(.65+.30*Math.sin(g*2))*sky.firefly;
     put(sparks,a.x+17*Math.cos(g*.7),a.y+8+4*Math.sin(g),a.z+15*Math.sin(g*.58),size,size,size);lights++;
    }
   }else if(lights<12+Math.round((sky?.firefly||0)*10)&&sparks.n<sparks.max){
    const g=t+a.seed,size=(.49+.27*Math.sin(g*2))*(1+(sky?.firefly||0)*.8);
    put(sparks,a.x+13*Math.cos(g*.7),a.y+11+4*Math.sin(g),a.z+11*Math.sin(g*.58),size,size,size);
    lights++;
   }
  }
 }
 for(let b of groups){b.mesh.setEnabled(b.n>0);b.mesh.thinInstanceCount=b.n;if(b.n)b.mesh.thinInstanceBufferUpdated('matrix')}}
 return {update,dustCount:()=>towerDustCount,mistCount:()=>mistCount,count:()=>groups.reduce((n,b)=>n+b.n,0),async prepare(sakura=false){if(sakura)makeDust();else releaseDust();for(let b of groups){b.mesh.setEnabled(true);b.mesh.thinInstanceCount=1;await b.mat.forceCompilationAsync(b.mesh,{useInstances:true});if(b===sparks||b===blue||b===red||b===debris||b===petals||b===dust)b.mat.freeze();b.mesh.thinInstanceCount=0;b.mesh.setEnabled(false)}},dispose(){releaseDust();for(let b of groups){b.mesh.dispose();b.mat.dispose()}}}
}
