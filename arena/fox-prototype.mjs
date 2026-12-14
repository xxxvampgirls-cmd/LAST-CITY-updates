// Original animated fox prototype; native Babylon geometry, no borrowed character asset.
export function makeFoxPrototype(B,scene){
 const root=new B.TransformNode('kitsune',scene),parts=[],legs=[],tails=[];
 function mat(n,hex){let m=new B.StandardMaterial(n,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.07,.07,.07);return m}
 const white=mat('fur','#f5e1ca'),red=mat('red markings','#b52f49'),dark=mat('dark paws','#343244'),gold=mat('gold ornament','#d6a354'),pink=mat('inner ear','#e899a1');
 const V=(x,y,z)=>new B.Vector3(x,y,z);
 function ell(name,x,y,z,sx,sy,sz,m,parent=root){let o=B.MeshBuilder.CreateSphere(name,{diameter:2,segments:12},scene);o.parent=parent;o.position.set(x,y,z);o.scaling.set(sx,sy,sz);o.material=m;o.isPickable=false;parts.push(o);return o}
 function tube(name,path,radii,m,parent=root){let o=B.MeshBuilder.CreateTube(name,{path:path.map(a=>V(...a)),radiusFunction:i=>radii[i],tessellation:10,cap:B.Mesh.CAP_ALL},scene);o.parent=parent;o.material=m;o.isPickable=false;parts.push(o);return o}
 ell('body',-1,10,0,9,5.1,4.7,white);ell('chest',5.5,11,0,4.6,5.5,4.2,white);ell('head',10,16,0,5.1,5.3,4.6,white);ell('muzzle',14,13.8,0,3.6,2.6,2.6,white);ell('nose',16.9,14.6,0,1.25,.9,1.25,dark);
 for(let s of [-1,1]){tube('ear',[[8,18,s*3],[7.5,21,s*3.6],[6.8,25,s*4.5]],[2.4,1.7,.03],white);tube('ear accent',[[9.3,19,s*3],[8.8,22,s*3.7],[7.3,24,s*4.4]],[1.1,.7,.03],pink);ell('eye',12.0,17,s*3.75,.9,1.1,.4,dark);ell('eye glint',12.2,17.25,s*4,.28,.30,.15,gold);tube('cheek stripe',[[11.5,14.7,s*4.05],[9.4,13.9,s*4.1],[8.3,14.8,s*3.9]],[.33,.49,.05],red);
 for(let f of [-1,1]){let leg=new B.TransformNode('leg',scene);leg.parent=root;leg.position.set(f===1?5:-6,8,s*3.15);tube('leg shape',[[0,0,0],[f===1?-.3:-1.7,-3,0],[.8,-6,0]],[1.8,1.25,.95],white,leg);ell('paw',1,-6,0,1.9,1.3,1.25,dark,leg);legs.push({leg,phase:s*f*Math.PI*.5})}}
 let collar=B.MeshBuilder.CreateTorus('collar',{diameter:7.4,thickness:.8,tessellation:24},scene);collar.parent=root;collar.rotation.z=Math.PI/2;collar.position.set(6.5,12.2,0);collar.material=red;parts.push(collar);ell('bell',6.8,7.6,0,1.6,1.6,1.6,gold);
 for(let i=-1;i<=1;i++){let t=new B.TransformNode('tail',scene);t.parent=root;t.position.set(-8,11,i*1.4);let z=i*7;let p=[[0,0,0],[-4,2,z*.23],[-9,6,z*.62],[-13,11,z],[-13,15,z*1.16],[-11,17,z*1.22]];tube('tail fur',p,[1.7,3.1,4,3.7,2.3,.07],white,t);tube('tail tip',[p[3],p[4],p[5]],[3.73,2.33,.08],red,t);tails.push({t,i})}
 root.setEnabled(false);
 return {root,update(p,t){root.setEnabled(true);root.position.set(p.x,p.walk?Math.abs(Math.sin(p.gait||0))*.9:0,p.y);root.rotation.y=-(p.angle||0);let k=p.scale||1;root.scaling.setAll(k);for(let a of legs)a.leg.rotation.z=p.walk?Math.sin((p.gait||0)+a.phase)*.56:.025*Math.sin(t*2+a.phase);for(let a of tails){a.t.rotation.y=Math.sin(t*3+a.i*.85)*.16;a.t.rotation.z=Math.sin(t*2.4+a.i*.5)*.09}},hide(){root.setEnabled(false)},dispose(){root.dispose(false,true)}}
}
