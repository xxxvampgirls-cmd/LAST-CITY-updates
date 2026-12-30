// Three exact previously camera-active but wholly offscreen Sakura sectors.
// Use Babylon's own STANDARD (sphere then box) per-camera culling, never
// setEnabled/visibility/indices or change frustum / terrain geometry.
export const TARGETS=Object.freeze({
 'garden sector 0:32':{triangles:3136,vertices:1643},
 'garden sector 32:64':{triangles:2048,vertices:1089},
 'garden sector 64:64':{triangles:2048,vertices:1089}
});
const identity=m=>m?.length===16&&Array.from(m).every((v,i)=>Math.abs(v-(i%5===0?1:0))<1e-8);
export function applyScopedTerrainBoxCulling({B,scene,objects,enabled=false,localContactOK=false}){
 const hold=reason=>({ok:false,applied:false,reason,rows:[]});
 if(!enabled)return {ok:true,applied:false,reason:'default-off',rows:[]};
 if(!localContactOK||B.Engine.Version!=='9.39.0'||B.AbstractMesh.CULLINGSTRATEGY_STANDARD!==0||B.AbstractMesh.CULLINGSTRATEGY_BOUNDINGSPHERE_ONLY!==1||scene.activeCameras?.length>1)return hold('scope/version drift');
 try{
 const plans=[],targets=Object.keys(TARGETS);
 for(const name of targets){
 const found=objects.filter(m=>m.name===name);if(found.length!==1)return hold('missing/ambiguous terrain owner '+name);
 const m=found[0],expect=TARGETS[name],P=m.getVerticesData(B.VertexBuffer.PositionKind),I=m.getIndices(),box=m.getBoundingInfo?.()?.boundingBox;
 if(!scene.meshes.includes(m)||m.material?.name!=='moss / limestone'||m.alwaysSelectAsActiveMesh||m.cullingStrategy!==1||m.isWorldMatrixFrozen!==true||!identity(m.getWorldMatrix().m)||m._thinInstanceDataStorage?.matrixBuffer||m.parent||!box||P?.length!==expect.vertices*3||I?.length!==expect.triangles*3)return hold('terrain owner geometry/state drift '+name);
 // Verify existing Babylon world bounds contain every referenced vertex, including R6 extension.
 const lo=[box.minimumWorld.x,box.minimumWorld.y,box.minimumWorld.z],hi=[box.maximumWorld.x,box.maximumWorld.y,box.maximumWorld.z];
 if(!lo.concat(hi).every(Number.isFinite)||I.some(i=>!Number.isInteger(i)||i<0||i>=expect.vertices||[0,1,2].some(k=>!Number.isFinite(P[i*3+k])||P[i*3+k]<lo[k]-.00001||P[i*3+k]>hi[k]+.00001)))return hold('native bounding box not conservative '+name);
 plans.push({mesh:m,name,triangles:expect.triangles,vertices:expect.vertices,lo,hi});
 }
 // Existing terrain only receives shadows. Guard registered lists/RTTs, no false
 // assumption that an unknown/null render list excludes the owners.
 const passes=new Set(scene.customRenderTargets||[]);
 for(const light of scene.lights||[]){const sm=light.getShadowGenerator?.()?.getShadowMap?.();if(sm)passes.add(sm);}
 for(const tex of scene.textures||[])if(tex.isRenderTarget===true)passes.add(tex);
 for(const target of passes){if(!Array.isArray(target.renderList)||plans.some(p=>target.renderList.includes(p.mesh)))return hold('other/unknown render-target owner '+(target.name||''));}
 for(const p of plans)p.mesh.cullingStrategy=B.AbstractMesh.CULLINGSTRATEGY_STANDARD;
 return {ok:true,applied:true,rows:plans.map(({mesh,...p})=>({...p,oldStrategy:1,newStrategy:mesh.cullingStrategy})),explicitPassesChecked:passes.size,geometryChanged:false,scope:'Babylon standard camera frustum; exact three existing sectors; no disabling / pass changes'};
 }catch(e){return hold(String(e.message||e));}
}
// Separate read-only after-render witness. Compare actual scene/active-evaluation
// frustum with camera matrix and report both strategies without mesh mutation.
export function captureTerrainBoxCulling(B,scene,objects){
 try{
 const cam=scene.activeCamera,cm=cam.getTransformationMatrix().m,sm=scene.getTransformMatrix().m,used=scene._frustumPlanes,expected=B.Frustum.GetPlanes(cam.getTransformationMatrix());
 if(!used?.length||used.length!==6||cm.length!==16||sm.length!==16)return {ok:false,reason:'actual active-evaluation frustum unavailable'};
 const matrixDelta=Math.max(...Array.from(cm,(v,i)=>Math.abs(v-sm[i]))),planeDelta=Math.max(...expected.flatMap((q,i)=>[Math.abs(q.normal.x-used[i].normal.x),Math.abs(q.normal.y-used[i].normal.y),Math.abs(q.normal.z-used[i].normal.z),Math.abs(q.d-used[i].d)]));
 const active=scene.getActiveMeshes(),ca=cam._activeMeshes,as=new Set(Array.from(active.data).slice(0,active.length)),cs=ca?new Set(Array.from(ca.data).slice(0,ca.length)):null;
 const rows=Object.keys(TARGETS).map(name=>{const m=objects.find(x=>x.name===name),b=m?.getBoundingInfo();return m&&b?{name,strategy:m.cullingStrategy,activeScene:as.has(m),activeCamera:cs?.has(m)??null,sphereWouldInclude:b.isInFrustum(used,1),standardWouldInclude:b.isInFrustum(used,0),triangles:m.getTotalIndices()/3,enabled:m.isEnabled()}:null});
 return {ok:matrixDelta<=1e-6&&planeDelta<=1e-4&&rows.every(q=>q&&q.activeScene===q.activeCamera)&&!scene._skipFrustumClipping&&!scene._activeMeshesFrozen,matrixDelta,planeDelta,frameId:scene.getFrameId(),skipFrustum:!!scene._skipFrustumClipping,frozenActive:!!scene._activeMeshesFrozen,rows,scope:'read-only scene active list and actual active-evaluation frustum; no render loop or material mutation'};
 }catch(e){return {ok:false,reason:String(e.message||e)};}
}
