// Visual-only omamori for the existing companion showcase. No game entities.
const styles=Object.freeze({
 common:Object.freeze({paper:'#f3d9b1',ink:'#933a47',gold:'#d9a954',motif:'blossom'}),
 rare:Object.freeze({paper:'#d0e6e2',ink:'#236d86',gold:'#ccece4',motif:'moon'}),
 legendary:Object.freeze({paper:'#682932',ink:'#fcedbc',gold:'#f8c165',motif:'enso'})
});
export function sealStyle(id){return Object.hasOwn(styles,id)?styles[id]:null}
export function sealPose(t,reduced){return reduced?{bob:0,tilt:0}:{bob:.065*Math.sin(t*1.65),tilt:.095*Math.sin(t*1.15)}}
function draw(ctx,s){
 ctx.clearRect(0,0,256,256);ctx.lineJoin='round';ctx.lineCap='round';
 // The braided loop and tassel frame a brocade paper bag.
 ctx.strokeStyle=s.gold;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(128,33);ctx.bezierCurveTo(91,-1,86,48,128,36);ctx.bezierCurveTo(170,48,165,-1,128,33);ctx.stroke();
 ctx.beginPath();ctx.moveTo(79,39);ctx.lineTo(177,39);ctx.lineTo(193,58);ctx.lineTo(193,196);ctx.lineTo(178,209);ctx.lineTo(78,209);ctx.lineTo(63,196);ctx.lineTo(63,58);ctx.closePath();
 const paper=ctx.createLinearGradient(63,40,193,209);paper.addColorStop(0,s.paper);paper.addColorStop(.6,s.paper);paper.addColorStop(1,s.ink);
 ctx.fillStyle=paper;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=s.gold;ctx.stroke();
 ctx.save();ctx.clip();ctx.globalAlpha=.17;ctx.strokeStyle=s.gold;ctx.lineWidth=1;
 for(let j=-200;j<260;j+=11){ctx.beginPath();ctx.moveTo(j,40);ctx.lineTo(j+166,209);ctx.stroke();ctx.beginPath();ctx.moveTo(j+166,40);ctx.lineTo(j,209);ctx.stroke()}ctx.restore();
 ctx.strokeStyle=s.gold;ctx.lineWidth=2;ctx.strokeRect(73,57,110,140);
 ctx.strokeStyle=s.ink;ctx.lineWidth=2;ctx.strokeRect(80,64,96,126);
 ctx.save();ctx.translate(128,124);
 ctx.strokeStyle=s.ink;ctx.fillStyle=s.ink;ctx.lineWidth=4;
 if(s.motif==='blossom'){
  for(let k=0;k<5;k++){ctx.save();ctx.rotate(k*Math.PI*2/5);ctx.beginPath();ctx.moveTo(0,2);ctx.bezierCurveTo(-28,-20,-17,-43,-3,-33);ctx.lineTo(0,-28);ctx.lineTo(3,-33);ctx.bezierCurveTo(17,-43,28,-20,0,2);ctx.fill();ctx.restore()}
  ctx.fillStyle=s.gold;ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();
 }else if(s.motif==='moon'){
  ctx.beginPath();ctx.arc(0,0,32,.15,Math.PI*1.95);ctx.bezierCurveTo(-11,-11,-9,14,30,5);ctx.fill();
  for(const [x,y] of [[17,-25],[27,-12],[-16,24]]){ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+3,y);ctx.lineTo(x,y+5);ctx.lineTo(x-3,y);ctx.closePath();ctx.fill()}
 }else{
  ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,30,.18,Math.PI*2+.18);ctx.stroke();
  ctx.strokeStyle=s.gold;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,36,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=s.gold;ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 ctx.strokeStyle=s.gold;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(102,217);ctx.lineTo(154,217);ctx.stroke();
 for(let x=103;x<=153;x+=5){ctx.beginPath();ctx.moveTo(x,217);ctx.quadraticCurveTo(x-3,233,x,244-Math.abs(x-128)*.18);ctx.stroke()}
}
export function createTalismanShowcase(B,scene,rarity,{size=1}={}){
 const s=sealStyle(rarity);if(!s)return null;
 const tex=new B.DynamicTexture('earned-talisman-'+rarity,{width:256,height:256},scene,false);
 tex.hasAlpha=true;draw(tex.getContext(),s);tex.update();
 const mat=new B.StandardMaterial('earned-talisman-material',scene);
 mat.diffuseTexture=tex;mat.emissiveTexture=tex;mat.emissiveColor=new B.Color3(.62,.62,.62);
 mat.diffuseColor=new B.Color3(.68,.68,.68);mat.specularColor=B.Color3.Black();
 mat.disableLighting=true;mat.useAlphaFromDiffuseTexture=true;mat.backFaceCulling=false;
 mat.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
 const mesh=B.MeshBuilder.CreatePlane('earned-talisman-'+rarity,{size},scene);
 mesh.material=mat;mesh.isPickable=false;mesh.billboardMode=B.Mesh.BILLBOARDMODE_ALL;mesh.setEnabled(false);
 return {mesh,update(x,y,z,t,reduced=false){const p=sealPose(t,reduced);mesh.position.set(x,y+p.bob*size,z);mesh.rotation.z=p.tilt;mesh.setEnabled(true)},hide(){mesh.setEnabled(false)}};
}
