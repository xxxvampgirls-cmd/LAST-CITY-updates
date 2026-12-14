// Noncommercial FTM comparison. Original asset: luyssport, CC BY-NC-SA 4.0.
// Imported unmodified from Babylon's public demo CDN; detached hero is an experimental adaptation.
export const FTM_URL='https://babylonjsassetslib.z01.azurefd.net/DEMOS/demos/ftm.glb';
let loader;
export function ensureGLTF(){if(loader)return loader;loader=new Promise((resolve,reject)=>{if(window.BABYLON?.SceneLoader?.IsPluginForExtensionAvailable('.glb'))return resolve();let s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js';s.onload=resolve;s.onerror=()=>reject(Error('GLB loader unavailable'));document.head.appendChild(s)});return loader}
export async function loadReferenceHero(B,scene){
 await ensureGLTF();
 const container=await B.SceneLoader.LoadAssetContainerAsync(FTM_URL.slice(0,FTM_URL.lastIndexOf('/')+1),'ftm.glb',scene);
 try{const source=container.meshes.find(m=>m.name==='character_0'&&m.getTotalVertices()>0);if(!source)throw Error('FTM character not found');
 container.addAllToScene();source.computeWorldMatrix(true);let world=source.getWorldMatrix().clone(),mesh=source.clone('FTM experimental character',null,true);mesh.parent=null;mesh.makeGeometryUnique();mesh.position.set(0,0,0);mesh.rotationQuaternion=null;mesh.rotation.set(0,0,0);mesh.scaling.setAll(1);mesh.bakeTransformIntoVertices(world);mesh.refreshBoundingInfo();let box=mesh.getBoundingInfo().boundingBox,min=box.minimum,max=box.maximum,center=min.add(max).scale(.5),height=max.y-min.y;if(!Number.isFinite(height)||height<.01)throw Error('Invalid FTM height');mesh.bakeTransformIntoVertices(B.Matrix.Translation(-center.x,-min.y,-center.z));mesh.refreshBoundingInfo();let scale=58/height;mesh.scaling.setAll(scale);mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;
 for(let m of container.meshes)m.setEnabled(false);mesh.setEnabled(false);
 return {mesh,update(h,t){mesh.setEnabled(true);mesh.position.set(h.x,h.walk?Math.abs(Math.sin(h.gait||0))*1.4:0,h.y);mesh.rotation.y=-(h.angle||0)+Math.PI/2;mesh.rotation.z=h.dash?-.12:Math.sin(t*3)*.015},hide(){mesh.setEnabled(false)},dispose(){mesh.dispose(false,false);container.dispose()}}
 }catch(e){container.dispose();throw e}
}
