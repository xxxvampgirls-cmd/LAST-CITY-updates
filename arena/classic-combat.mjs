// Original double-sided LC mint. One mesh per batch, shared across drops.
function mint(B,scene){
 const parts=[];
 function add(mesh,y,shade){
  mesh.position.y=y;
  const c=B.Color3.FromHexString(shade),rgba=[];
  for(let i=0;i<mesh.getTotalVertices();i++)rgba.push(c.r,c.g,c.b,1);
  mesh.setVerticesData(B.VertexBuffer.ColorKind,rgba);
  parts.push(mesh);return mesh;
 }
 add(B.MeshBuilder.CreateCylinder('blank',{diameter:2,height:.25,tessellation:24},scene),0,'#d78b21');
 for(const sign of [-1,1]){
  add(B.MeshBuilder.CreateTorus('rim',{diameter:1.76,thickness:.14,tessellation:24},scene),.135*sign,'#ffdf68');
  for(const [x,z,w,d] of [[-.47,0,.14,.83],[-.32,.35,.42,.14],[.10,0,.14,.83],[.31,-.35,.54,.14],[.31,.35,.54,.14]]){
   const m=add(B.MeshBuilder.CreateBox('stamp',{width:w,height:.075,depth:d},scene),sign*.16,'#fff2a1');
   m.position.x=x*sign;m.position.z=z;
  }
 }
 return B.Mesh.MergeMeshes(parts,true,false);
}
export function treasury(B,scene,batch,put,mobile){
 const coins=batch('LC ducats',mint(B,scene),'#382104',256);
 coins.mat.disableLighting=false;coins.mat.diffuseColor=B.Color3.White();
 coins.mat.specularColor=new B.Color3(1,.92,.52);coins.mat.specularPower=22;
 const gem=batch('amber shards',B.MeshBuilder.CreatePolyhedron('amber',{type:1,size:1},scene),'#ff9d38',80);
 gem.mat.disableLighting=false;gem.mat.diffuseColor=new B.Color3(.8,.61,.12);
 const star=batch('mint glint',B.MeshBuilder.CreatePolyhedron('ray',{type:1,size:1},scene),'#fff4c1',mobile?100:220,.85);
 star.mat.alphaMode=B.Engine.ALPHA_ADD;
 return (v,height)=>{
  if(!v.treasure)return;
  const {drops,flights,now}=v.treasure;
  function draw(c,f){
   const age=now-c.born,u=Math.min(1,age/.55),t=Math.max(0,age-.55);
   const large=c.tier==='lord',crystal=c.tier==='guardian';
   const size=large?7.4:crystal?6.2:4.9;
   const k=f?Math.min(1,(now-f.start)/.29):0,e=k*k*(3-2*k);
   let x=c.x,z=c.y;
   if(f){x+=(f.hero.x-x)*e;z+=(f.hero.y-z)*e}
   if(Math.abs(x-v.cam.x)>v.cw/v.scale+120||Math.abs(z-v.cam.y)>v.ch/v.scale*2+120)return;
   const bounce=t<.18?9*4*t/.18*(1-t/.18):t<.30?3*4*(t-.18)/.12*(1-(t-.18)/.12):0;
   const y=height(x,z)+size+4*u*(1-u)*(large?68:37+c.seed%13)+bounce*(1-e)+23*4*k*(1-k)+e*17;
   const s=size*(1-.6*k),spin=c.seed+u*8+Math.min(t,.34)*3+Math.sin(t*2+c.seed)*.22;
   if(k<1){
    if(crystal)put(gem,x,y,z,s*.8,s*1.6,s*.8,.1,spin,.1);
    else put(coins,x,y,z,s,s,s,.9+u*Math.PI*2+.26*Math.cos(c.seed),spin,0);
   }
   const sparkle=Math.max(0,Math.cos(age*4+c.seed))**10;
   if(sparkle>.15||k>.72){
    const r=k>.72?Math.max(0,1-(now-f.start-.21)/.21)*10:sparkle*s;
    put(star,x,y+s*.52,z,r,.45,.45);put(star,x,y+s*.52,z,.45,r*1.45,.45);
   }
  }
  for(const c of drops)draw(c,null);
  for(const f of flights)draw(f.coin,f);
 };
}
