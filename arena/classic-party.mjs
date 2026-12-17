import {bindCast,loadLibrary} from './classic-motion.mjs?v=172b';
import {loadAnimatedFox} from './fox-prototype.mjs?v=172';

// Use the same GLB, skin weights and robot triangle stream as a live match.
export async function showParty(B,canvas,register,robot){
 const engine=new B.Engine(canvas,true,{stencil:false,adaptToDeviceRatio:false});
 const scene=new B.Scene(engine),V=B.Vector3;
 register({engine,scene});
 scene.useRightHandedSystem=true;
 scene.clearColor=new B.Color4(0,0,0,0);
 const camera=new B.ArcRotateCamera('courtyard',Math.PI/2,1.42,118,new V(0,22,0),scene);
 camera.fov=.62;
 const sky=new B.HemisphericLight('sky',new V(.15,1,.35),scene);
 sky.intensity=1.15;sky.groundColor=new B.Color3(.55,.49,.65);
 const sun=new B.DirectionalLight('morning',new V(.6,-1,-.85),scene);
 sun.intensity=1.4;sun.diffuse=new B.Color3(1,.86,.74);
 const resize=new ResizeObserver(()=>{engine.resize();camera.radius=Math.max(115,151*canvas.clientHeight/Math.max(1,canvas.clientWidth))});
 resize.observe(canvas);
 scene.onDisposeObservable.addOnce(()=>resize.disconnect());
 const [asset,library]=await Promise.all([B.SceneLoader.LoadAssetContainerAsync('./','mayk.glb',scene),loadLibrary()]);
 if(scene.isDisposed){asset.dispose();return}
 asset.addAllToScene();
 let lo=new V(Infinity,Infinity,Infinity),hi=lo.negate();
 for(const m of asset.meshes)if(m.getTotalVertices()){
  m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;
  lo=V.Minimize(lo,b.minimumWorld);hi=V.Maximize(hi,b.maximumWorld);
 }
 bindCast(B,scene,asset,lo,hi,library,'mayk');
 const scale=49/(hi.y-lo.y);
 const root=new B.TransformNode('ninja',scene);
 for(const n of asset.rootNodes)n.parent=root;
 root.scaling.setAll(scale);root.position.set(-(hi.x+lo.x)*scale/2,-lo.y*scale,-(hi.z+lo.z)*scale/2);
 root.rotation.y=.18;
 asset.animationGroups.find(g=>g.name==='Sword_Idle').start(true,.75);
 const bot=new B.Mesh('Classic robot',scene),data=new B.VertexData();
 const src=robot(),positions=[],colors=[],indices=[];
 for(let i=0;i<src.length;i+=6){
  positions.push(src[i],src[i+2],src[i+1]);colors.push(...src.slice(i+3,i+6).map(c=>Math.min(1,c*1.34)),1);indices.push(i/6)
 }
 data.positions=positions;data.indices=indices;data.colors=colors;data.applyToMesh(bot);
 bot.material=new B.StandardMaterial('robot',scene);bot.material.disableLighting=true;
 bot.material.emissiveColor=B.Color3.White();bot.material.backFaceCulling=false;
 bot.position.set(29,0,4);bot.scaling.setAll(1.10);
 const shadow=new B.DynamicTexture('shadow',128,scene,false),ctx=shadow.getContext();
 const grad=ctx.createRadialGradient(64,64,0,64,64,63);
 grad.addColorStop(0,'rgba(29,18,47,.65)');grad.addColorStop(1,'rgba(29,18,47,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);shadow.hasAlpha=true;shadow.update();
 const mat=new B.StandardMaterial('contact',scene);mat.diffuseTexture=shadow;mat.useAlphaFromDiffuseTexture=true;
 for(const [x,z,size] of [[0,0,48],[29,4,32],[-28,7,38]]){
  const m=B.MeshBuilder.CreateGround('shade',{width:size,height:size},scene);m.material=mat;m.position.set(x,-.2,z)
 }
 let fox,last=0;
 loadAnimatedFox(B,scene).then(f=>{if(scene.isDisposed)f.dispose();else fox=f}).catch(e=>{if(!scene.isDisposed)console.warn('Lobby fox',e)});
 engine.runRenderLoop(()=>{
  const now=performance.now();if(now-last<31||document.hidden)return;last=now;
  const t=now/1000;
  fox?.update({x:-28,y:7,angle:1.12,speed:0,state:['look','sit','sniff','guard'][Math.floor(t/5)%4],scale:1.12},t);
  scene.render();
  if(canvas.style.visibility!=='visible'){canvas.style.visibility='visible';canvas.parentNode?.querySelector('.preview-status')?.remove()}
 });
}
