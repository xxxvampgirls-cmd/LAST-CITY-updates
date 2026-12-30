import {Destruction} from './destruction-core.mjs';
import {loadHouseSegments} from './house-segment-loader.mjs';
import {splitHouseWalls} from './house-wall-fracture.mjs';
const B=globalThis.BABYLON,canvas=document.querySelector('#scene'),status=document.querySelector('#status');
const data=splitHouseWalls(await loadHouseSegments('../assets/world/Buildings/House3.glb','./house-segment-manifest.json')), defs=data.parts;
const engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true});const scene=new B.Scene(engine);scene.useRightHandedSystem=true;scene.clearColor=new B.Color4(.74,.79,.83,1);
const V=(x,y,z)=>new B.Vector3(x,y,z);
const cam=new B.ArcRotateCamera('Inspect',-.72,1.05,12.7,V(0,2,0),scene);cam.lowerRadiusLimit=5;cam.upperRadiusLimit=19;cam.wheelDeltaPercentage=.02;cam.attachControl(canvas,true);
const hemi=new B.HemisphericLight('sky',V(.2,1,.2),scene);hemi.intensity=1.2;hemi.groundColor=new B.Color3(.43,.40,.35);
const sun=new B.DirectionalLight('sun',V(-.45,-1,-.35),scene);sun.position=V(5,9,5);sun.intensity=1.55;
const shadow=new B.ShadowGenerator(1024,sun);shadow.useBlurExponentialShadowMap=true;shadow.blurKernel=12;
const ground=B.MeshBuilder.CreateGround('ground',{width:26,height:26},scene);const gm=new B.StandardMaterial('earth',scene);gm.diffuseColor=new B.Color3(.20,.23,.17);gm.specularColor=new B.Color3(.02,.02,.02);ground.material=gm;ground.receiveShadows=true;
const mat=new B.PBRMaterial('LC • pigment',scene);mat.albedoColor=B.Color3.White();mat.metallic=0;mat.roughness=.85;mat.backFaceCulling=false;mat.twoSidedLighting=true;
const map=new Map(defs.map(p=>[p.id,p]));let sim, fixed, moving, rubble, fixedFaces=[],lastSignature='',lastRubble='',mode='adaptive',night=false;
function merge(name,parts,old,withFaces=false) {
  if(old){shadow.removeShadowCaster(old);old.dispose()}
  if(!parts.length)return null;
  const pos=[],norm=[],col=[],ind=[],faceMap=[];let base=0;
  for(const st of parts){const p=map.get(st.id),m=B.Matrix.RotationYawPitchRoll(st.rotation[1],st.rotation[0],st.rotation[2]),arr=m.m;
    for(let j=0;j<p.positions.length;j+=3){let x=p.positions[j],y=p.positions[j+1],z=p.positions[j+2];pos.push(arr[0]*x+arr[4]*y+arr[8]*z+st.position[0],arr[1]*x+arr[5]*y+arr[9]*z+st.position[1],arr[2]*x+arr[6]*y+arr[10]*z+st.position[2]);x=p.normals[j];y=p.normals[j+1];z=p.normals[j+2];norm.push(arr[0]*x+arr[4]*y+arr[8]*z,arr[1]*x+arr[5]*y+arr[9]*z,arr[2]*x+arr[6]*y+arr[10]*z)}
    col.push(...p.colors);for(const ix of p.indices)ind.push(base+ix);base+=p.positions.length/3;if(withFaces)for(let j=0;j<p.indices.length;j+=3)faceMap.push(p.id);
  }
  const mesh=new B.Mesh(name,scene),vd=new B.VertexData();vd.positions=pos;vd.normals=norm;vd.colors=col;vd.indices=ind;vd.applyToMesh(mesh,true);mesh.material=mat;mesh.useVertexColors=true;mesh.receiveShadows=true;mesh.isPickable=withFaces;shadow.addShadowCaster(mesh);if(withFaces)fixedFaces=faceMap;return mesh;
}
function updateVisual(s){const f=s.parts.filter(p=>p.status==='fixed'),d=s.parts.filter(p=>p.status==='dynamic'),r=s.parts.filter(p=>p.status==='settled'||p.status==='culled'),sig=f.map(p=>p.id).join(),rsig=r.map(p=>p.id).join(),dsig=d.map(p=>p.id).join();
 if(sig!==lastSignature){fixed=merge('structure',f,fixed,true);lastSignature=sig}
 if(rsig!==lastRubble){rubble=merge('rubble',r,rubble);lastRubble=rsig}
 // Dynamic pool shares one draw; update existing GPU buffers, not new meshes per frame.
 if(!d.length){if(moving){shadow.removeShadowCaster(moving);moving.dispose();moving=null}moveSignature='';}
 else if(dsig!==moveSignature){moving=merge('moving',d,moving);moveSignature=dsig}
 else if(moving){const pos=moving.getVerticesData(B.VertexBuffer.PositionKind),norm=moving.getVerticesData(B.VertexBuffer.NormalKind);let o=0;for(const st of d){const p=map.get(st.id),a=B.Matrix.RotationYawPitchRoll(st.rotation[1],st.rotation[0],st.rotation[2]).m;for(let j=0;j<p.positions.length;j+=3,o+=3){let x=p.positions[j],y=p.positions[j+1],z=p.positions[j+2];pos[o]=a[0]*x+a[4]*y+a[8]*z+st.position[0];pos[o+1]=a[1]*x+a[5]*y+a[9]*z+st.position[1];pos[o+2]=a[2]*x+a[6]*y+a[10]*z+st.position[2];x=p.normals[j];y=p.normals[j+1];z=p.normals[j+2];norm[o]=a[0]*x+a[4]*y+a[8]*z;norm[o+1]=a[1]*x+a[5]*y+a[9]*z;norm[o+2]=a[2]*x+a[6]*y+a[10]*z;}}moving.updateVerticesData(B.VertexBuffer.PositionKind,pos,true,false);moving.updateVerticesData(B.VertexBuffer.NormalKind,norm,false,false);}
}
let moveSignature='',particles=[];const dustMat=new B.StandardMaterial('dust',scene);dustMat.diffuseColor=new B.Color3(.56,.47,.36);dustMat.alpha=.43;dustMat.disableLighting=true;
const dust=B.MeshBuilder.CreateSphere('dust-base',{diameter:.13,segments:3},scene);dust.material=dustMat;dust.isPickable=false;dust.isVisible=false;
for(let i=0;i<32;i++){let m=dust.createInstance('dust'+i);m.isPickable=false;m.isVisible=false;particles.push({m,t:0})}
function puff(point){for(let i=0;i<8;i++){let z=particles.find(p=>p.t<=0);if(!z)break;z.t=1.2;z.m.position=V(...point);z.m.scaling.setAll(.7);z.m.isVisible=true;z.vel=V(Math.cos(i*2.4)*.6,.18+(i%3)*.13,Math.sin(i*2.4)*.6)}}
function tickDust(dt){for(const p of particles)if(p.t>0){p.t-=dt;p.m.position.addInPlace(p.vel.scale(dt));p.m.scaling.setAll(.7+(1.2-p.t)*2.1);if(p.t<=0)p.m.isVisible=false}}
function hit(id){const p=map.get(id);if(!p)return;const dir={north:[0,0,-1],east:[1,0,0],south:[0,0,1],west:[-1,0,0]}[p.side];const point=dir?p.center.map((x,i)=>x-dir[i]*.4):p.center;const out=sim.hit(id,1.05,point);if(out.detached.length)puff(p.center);return out}
function reset(){for(const m of [fixed,moving,rubble])if(m){shadow.removeShadowCaster(m);m.dispose()}fixed=moving=rubble=null;lastSignature=lastRubble=moveSignature='';for(const p of particles){p.t=0;p.m.isVisible=false}sim=new Destruction({parts:defs,mode,maxBodies:48,ground:()=>0});updateVisual(sim.snapshot())}
function select(kind,subkind){return sim.snapshot().parts.filter(p=>p.status==='fixed'&&p.kind===kind&&(!subkind||map.get(p.id).subkind===subkind))}
function action(kind){if(kind==='wall'){const panels=select('wall','wall-panel');const target=panels.find(p=>p.id==='wall-panel-east-1-0')||panels.find(p=>p.id.startsWith('wall-panel-east'))||panels[0];return target&&hit(target.id)}const choices=select(kind).sort((a,b)=>map.get(b.id).indices.length-map.get(a.id).indices.length);if(kind==='beam'){const p=select('beam','post')[0]||choices[0];return p&&hit(p.id)}return choices[0]&&hit(choices[0].id)}
function collapse(){const posts=select('beam','post');let n=0;for(const p of posts)n+=(hit(p.id)?.detached.length||0);for(const p of select('beam','lintel'))n+=(hit(p.id)?.detached.length||0);for(const p of select('wall','wall-panel'))n+=(hit(p.id)?.detached.length||0);return n}
document.querySelector('#roof').onclick=()=>action('roof');document.querySelector('#wall').onclick=()=>action('wall');document.querySelector('#beam').onclick=()=>action('beam');document.querySelector('#collapse').onclick=collapse;document.querySelector('#reset').onclick=reset;
document.querySelector('#mode').onchange=e=>{mode=e.target.value;reset()};document.querySelector('#night').onclick=()=>{night=!night;scene.clearColor=night?new B.Color4(.055,.09,.18,1):new B.Color4(.74,.79,.83,1);hemi.intensity=night?.48:1.2;sun.intensity=night?.45:1.55;sun.diffuse=night?new B.Color3(.62,.75,1):B.Color3.White()};
let down=null;canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const pick=scene.pick(scene.pointerX,scene.pointerY,m=>m===fixed);if(pick?.hit&&fixedFaces[pick.faceId])hit(fixedFaces[pick.faceId]);down=null});
reset();let frame=0,measure=[],timings=[],last=performance.now();engine.runRenderLoop(()=>{const t=performance.now(),dt=Math.min(.10,(t-last)/1000);last=t;const t0=performance.now();sim.step(dt);const s=sim.snapshot();const ts=performance.now();updateVisual(s);tickDust(dt);const tv=performance.now();scene.render();const te=performance.now();if(window.DestructionLab?.record){measure.push(te-t);timings.push([ts-t0,tv-ts,te-tv]);}if(frame++%10===0)status.textContent='Частей всего: '+defs.length+' | активных: '+s.stats.active+' / 48\nОбрушилось: '+s.stats.detached+' | осело: '+(s.stats.settled+s.stats.culled)+'\n'+Math.round(engine.getFps())+' FPS (этот браузер) | пар: '+s.stats.lastPairs;});
window.addEventListener('resize',()=>engine.resize());window.DestructionLab={ready:true,action,collapse,hit,reset,snapshot:()=>sim.snapshot(),setMode:x=>{mode=x;document.querySelector('#mode').value=x;reset()},record:false,start(){measure=[];timings=[];this.record=true},stop(){this.record=false;return {frameWorkMs:measure,timingStages:timings,stats:sim.snapshot().stats,renderer:engine.getGlInfo()}}};
