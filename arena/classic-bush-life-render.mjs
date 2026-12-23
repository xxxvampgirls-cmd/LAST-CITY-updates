// Tiny local-only environmental actors; allocated lazily, no lights or shadows.
export function makeBushLifeVisual(B,scene){
 const root=new B.TransformNode('Bush curiosity insect',scene);
 const butterfly=new B.TransformNode('Bush butterfly',scene);butterfly.parent=root;
 const firefly=new B.TransformNode('Bush firefly',scene);firefly.parent=root;
 const material=(name,color,emissive,alpha=1)=>{
  const m=new B.StandardMaterial(name,scene);m.diffuseColor=new B.Color3(...color);m.emissiveColor=new B.Color3(...emissive);m.specularColor=B.Color3.Black();m.backFaceCulling=false;m.alpha=alpha;return m
 };
 const wingMat=material('Butterfly peach silk',[.95,.43,.20],[.39,.14,.06]);
 const bodyMat=material('Butterfly body',[.25,.12,.09],[.12,.045,.018]);
 const coreMat=material('Firefly luminous core',[.85,1,.45],[.85,1,.25]);
 const haloMat=material('Firefly soft glimmer',[.60,1,.32],[.43,.85,.12],.15);haloMat.disableLighting=true;haloMat.disableDepthWrite=true;haloMat.alphaMode=B.Engine.ALPHA_ADD;
 const wing=(sign)=>{
  const w=new B.Mesh('Butterfly wing '+sign,scene),d=new B.VertexData();
  d.positions=[0,0,0,sign*2.0,.08,1.55,sign*4.5,.05,1.0,sign*4.0,0,-.85,sign*1.8,0,-1.65,0,0,-.75];
  d.indices=sign>0?[0,1,2,0,2,3,0,3,4,0,4,5]:[0,2,1,0,3,2,0,4,3,0,5,4];d.normals=[];B.VertexData.ComputeNormals(d.positions,d.indices,d.normals);
  d.colors=[1,.9,.65,1,1,.72,.28,1,.98,.3,.16,1,.8,.2,.24,1,1,.54,.28,1,.6,.24,.14,1];d.applyToMesh(w);w.material=wingMat;w.parent=butterfly;w.isPickable=false;return w
 };
 const left=wing(-1),right=wing(1);
 const body=B.MeshBuilder.CreateSphere('Butterfly body',{diameter:1.0,segments:5},scene);body.parent=butterfly;body.scaling.z=2.0;body.material=bodyMat;body.isPickable=false;
 const core=B.MeshBuilder.CreateSphere('Firefly pin',{diameter:1.75,segments:6},scene);core.parent=firefly;core.material=coreMat;core.isPickable=false;
 const halo=B.MeshBuilder.CreateSphere('Firefly halo',{diameter:4.1,segments:6},scene);halo.parent=firefly;halo.material=haloMat;halo.isPickable=false;
 root.setEnabled(false);
 return {update(s,time,height){
  if(!s||!(s.alpha>0)){root.setEnabled(false);return}
  root.setEnabled(true);root.position.set(s.x,height(s.x,s.y)+s.lift,s.y);root.rotation.y=time*2.1;
  const night=s.kind==='firefly';firefly.setEnabled(night);butterfly.setEnabled(!night);
  if(night){coreMat.alpha=s.alpha;haloMat.alpha=s.alpha*(.10+.07*(1+Math.sin(time*11)));core.scaling.setAll(.82+.17*Math.sin(time*11));}
  else{wingMat.alpha=s.alpha;bodyMat.alpha=s.alpha;const flap=.25+.85*Math.sin(time*28);left.rotation.z=flap;right.rotation.z=-flap;}
 },hide(){root.setEnabled(false)},dispose(){root.dispose(false,true)}}
}
