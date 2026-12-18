// Original mesh silhouettes and coat patterns for the Classic CC0 fox rig.
// [name, coat, ears, muzzle, tailLength, tailFan, shoulder, tailMark, browMark]
export const FOX_VARIANTS=Object.freeze([
 ['Amber','fff2df',1,1,1,1,1,'ffcf8e','fff8dc'],
 ['Snow','dceaff',.72,.76,.88,1.35,1.15,'e4f5ff','e9ecff'],
 ['Fennec','ffcd98',1.55,.65,.78,.69,.88,'ffebb5','fff5e1'],
 ['Ember','ff8763',1.17,1.27,1.22,.72,.93,'ffb577','fff398'],
 ['Pine','a5c391',.91,1.18,.88,1.14,1.2,'c4e6b3','ffd599'],
 ['Cloud','c5b8ff',1.24,.9,1.3,1.35,.85,'efdbff','fff6ce'],
 ['Dusk','968ebc',.72,1.33,1.19,.9,1.12,'d3c2fb','eee3ae'],
 ['Mochi','ffd3de',.8,.65,.65,1.22,1.22,'ffe6ee','fff6c9'],
 ['Tide','8fcad7',1.32,1.13,1.37,1.04,.87,'d8ffff','ffffbe'],
 ['Maple','e6ad70',.91,1.22,.95,1.4,1.16,'ffe0aa','fff8da']
].map(Object.freeze));
const smooth=(a,b,t)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q);};
const color=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export function foxVariantIndex(id,variant) {
  if(Number.isInteger(variant))return (variant%10+10)%10;
  const n=Number(id);
  if(Number.isInteger(n))return (n%10+10)%10;
  let hash=0;
  for(const c of String(id))hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;
  return (hash%10+10)%10;
}
export function morphFoxVertices(original,index) {
  const [,coat,ear,muzzle,length,fan,body,tail,brow]=FOX_VARIANTS[foxVariantIndex(null,index)];
  const pos=new Float32Array(original.length),tints=new Float32Array(original.length/3*4);
  const fur=color(coat),tailColor=color(tail),mask=color(brow);
  for(let i=0,t=0;i<original.length;i+=3,t+=4){
    const x=original[i],y=original[i+1],z=original[i+2];
    const ears=smooth(.43,.62,y)*smooth(.07,.13,Math.abs(x))*smooth(.01,.16,z);
    const snout=smooth(.23,.38,z)*(1-smooth(.42,.53,y))*smooth(.2,.31,y);
    const tailRoot=smooth(.24,.54,-z), tailTip=smooth(.42,.54,-z);
    const chest=(1-smooth(.19,.32,Math.abs(z)))*smooth(.095,.20,y);
    const band=tailTip*(index%3===0?.35:.75);
    const maskWeight=smooth(.27,.35,z)*smooth(.34,.42,y)*(1-smooth(.46,.49,y))*.65;
    pos[i]=x*(1+(ear-1)*ears*.34+(fan-1)*tailRoot+(body-1)*chest);
    pos[i+1]=y+Math.max(0,y-.43)*(ear-1)*ears+
      Math.max(0,y-.2)*(body-1)*chest*.30+(fan-1)*tailRoot*.075;
    pos[i+2]=z+Math.max(0,z-.22)*(muzzle-1)*snout-
      Math.max(0,-z-.22)*(length-1)*tailRoot;
    for(let k=0;k<3;k++)tints[t+k]=(fur[k]*(1-band)+tailColor[k]*band)*(1-maskWeight)+mask[k]*maskWeight;
    tints[t+3]=1;
  }
  return {pos,tints};
}
const coatTextures=new WeakMap();
function coatAtlas(B,scene,index){
 let variants=coatTextures.get(scene);
 if(!variants){variants=new Map();coatTextures.set(scene,variants);}
 if(variants.has(index))return variants.get(index);
 const url=new URL('./classic-fox-coats.webp?v=1',import.meta.url).href;
 const tex=new B.Texture(url,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 tex.uScale=tex.vScale=248/1024;
 tex.uOffset=((index%4)*256+4)/1024;tex.vOffset=(Math.floor(index/4)*256+4)/1024;
 variants.set(index,tex);return tex;
}
export function bindFoxVariants(B,meshes) {
  const entries=[];
  for(const mesh of meshes){
    if(!mesh.isEnabled(false)||!mesh.getTotalVertices())continue;
    const data=mesh.getVerticesData(B.VertexBuffer.PositionKind),indices=mesh.getIndices();
    if(!data||!indices)continue;
    mesh.makeGeometryUnique();
    entries.push({mesh,original:Float32Array.from(data),indices,originalTexture:mesh.material?.albedoTexture});
  }
  let last=-1;
  return function setVariant(index){
    if(index===last)return;
    last=index;
    for(const {mesh,original,indices,originalTexture} of entries){
      const {pos,tints}=morphFoxVertices(original,index),normals=new Float32Array(pos.length);
      B.VertexData.ComputeNormals(pos,indices,normals);
      mesh.setVerticesData(B.VertexBuffer.PositionKind,pos,false,3);
      mesh.setVerticesData(B.VertexBuffer.NormalKind,normals,false,3);
      mesh.setVerticesData(B.VertexBuffer.ColorKind,tints,false,4);
      mesh.useVertexColors=true;
      mesh.refreshBoundingInfo();
      if(mesh.material&&originalTexture){
        // Only apply once loaded. Original glTF texture remains a safe fallback.
        const coat=coatAtlas(B,mesh.getScene(),index);
        const set=()=>{if(last===index&&!mesh.isDisposed()){mesh.material.albedoTexture=coat;mesh.useVertexColors=false;}};
        if(coat.isReady())set();else coat.onLoadObservable.addOnce(set);
      }
    }
  };
}
