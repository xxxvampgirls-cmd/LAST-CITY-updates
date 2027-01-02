import {captureClassic} from './capture-classic.mjs';
import {captureWestCheckpoints} from './capture-west-checkpoints.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>a.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<1e-5);
const read=p=>p.evaluate(()=>{
 const debris=window.jungleDebrisPoolQA.inspect(),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
 const contacts=debris.rows.map(row=>{
  const mesh=scene.meshes.find(m=>m.uniqueId===row.id);if(!mesh)throw Error('missing actual fragment mesh');
  mesh.computeWorldMatrix(true);const matrix=mesh.getWorldMatrix(),positions=mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);if(!positions?.length)throw Error('actual box vertices unavailable');
  const clearances=[];
  for(let i=0;i<positions.length;i+=3){const v=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(positions[i],positions[i+1],positions[i+2]),matrix);clearances.push(v.y-modernRenderer.height(v.x,v.z))}
  return {id:row.id,minClearance:Math.min(...clearances),maxClearance:Math.max(...clearances),centreClearance:row.position[1]-modernRenderer.height(row.position[0],row.position[2]),size:row.size,life:row.life,rotation:row.rotation,velocity:row.velocity};
 });
 return {debris,contacts,authority:{time,player:[player.x,player.y,player.hp,player.gold],camps:camps.map(z=>[z.x,z.y,z.hp]),score:[...score]}};
});
export async function captureJungleDebrisLate(p,dir,report,save){
 const r=report.debris={scope:'Late native decorative fragment motion at 60,72,90 existing stock ticks; actual transformed vertices versus renderer ground height. Controlled A/B visual parity, not natural match or FPS proof. Existing motion has no stationary rest stage.',frames:[],errors:[]};
 try{
  const site=await p.evaluate(()=>{const z=camps.find(z=>z.name==='Энергоголем'&&z.hp>0);if(!z)throw Error('actual energy golem missing');for(const d of [90,120,150])for(let i=0;i<16;i++){const a=i*Math.PI/8,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y}))return {id:'jungle-fragment-late',x,y,yaw:Math.atan2(z.y-y,z.x-x),zoom:.95,origin:{x:z.x,y:z.y}}}throw Error('free actual camera site missing')});
  const lanes=steps=>steps.flatMap(step=>['A','B'].map(lane=>({id:lane+step,apply:async p=>{const ok=await p.evaluate(({site,lane,step})=>window.jungleDebrisPoolQA.sample({lane,x:site.origin.x,y:site.origin.y,type:'energygolem',seed:1900,steps:step}),{site,lane,step});if(!ok)throw Error('late fragment fixture failed')}})));
  const capture=async(...args)=>{const f=await captureClassic(...args);Object.assign(f,await read(p));r.frames.push(f);save();return f};
  await captureWestCheckpoints(p,dir,report.integratedHead,capture,{sites:[site],phases:[['day',150]],modes:[false],lanes:lanes([60,72,90])});
  await captureWestCheckpoints(p,dir,report.integratedHead,capture,{sites:[site],phases:[['day',150]],modes:[true],lanes:lanes([72])});
  const exp=await p.evaluate(site=>{window.jungleDebrisPoolQA.sample({lane:'B',x:site.origin.x,y:site.origin.y,type:'energygolem',seed:1900,steps:100});return window.jungleDebrisPoolQA.inspect()},site);
  const pairs=[];for(let i=0;i<r.frames.length;i+=2){const a=r.frames[i],b=r.frames[i+1]; const flatten=f=>f.contacts.flatMap(x=>[x.minClearance,x.maxClearance,x.centreClearance,...x.size,...x.rotation,...x.velocity,x.life]);
   pairs.push({age:Number(a.checkpoint.lane.slice(1))/60,camera:a.camera.mode,parity:near(flatten(a),flatten(b)),authority:same(a.authority,b.authority),aDraws:a.draws,bDraws:b.draws,aIndices:a.indices,bIndices:b.indices,aMaterials:new Set(a.debris.rows.map(v=>v.material)).size,bMaterials:new Set(b.debris.rows.map(v=>v.material)).size,penetration:a.contacts.filter(x=>x.minClearance<-.25).length,hover:a.contacts.filter(x=>x.minClearance>.5).length,minClearance:Math.min(...a.contacts.map(x=>x.minClearance)),maxClearance:Math.max(...a.contacts.map(x=>x.minClearance)),negativeVy:a.contacts.filter(x=>x.velocity[1]<0).length});
  }r.pairs=pairs;r.cleanup=exp;
  r.gates={eightActual:r.frames.length===8&&r.frames.every(f=>f.native&&f.contacts.length===10&&f.contacts.every(x=>Number.isFinite(x.minClearance)&&Number.isFinite(x.maxClearance))),contactParity:pairs.length===4&&pairs.every(x=>x.parity),authority:pairs.every(x=>x.authority),resourceParity:pairs.every(x=>x.aMaterials===10&&x.bMaterials===1&&x.bDraws<=x.aDraws&&x.aIndices===x.bIndices),cleanup:exp.rows.length===0&&exp.pool.active===0&&exp.pool.free===10,noError:true};
  r.settledContact={passed:pairs.filter(x=>x.age>=1).every(x=>x.penetration===0&&x.hover===0),note:'Existing decorative fragments do not stop rotation/slide; error counts show transformed-vertex clearance at fixed sample times, not a rigid-body physics solver.'};save();
 }catch(e){r.errors.push(String(e.stack||e));r.gates={...(r.gates||{}),noError:false}}
 finally{try{await p.evaluate(()=>window.jungleDebrisPoolQA.reset())}catch(e){r.errors.push(String(e.stack||e));r.gates.noError=false}}
 r.status=r.gates&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'NATIVE_LATE_CONTACT_DIAGNOSTIC_COMPLETE':'HOLD';save();return r;
}

