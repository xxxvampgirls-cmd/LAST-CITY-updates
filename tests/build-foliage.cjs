// npm install --no-save meshoptimizer@0.24.0
// Rebuild the three distant index sets from the checked-in painted foliage.
const fs=require('fs'),path=require('path'),{MeshoptSimplifier:s}=require('meshoptimizer');
const root=path.resolve(__dirname,'../arena');
(async()=>{
 await s.ready;
 const out=[137,7];
 for(const name of ['Sakura','Maple','Pine','Bamboo','Bush','Grass','Flower']){
  const kind=['Bush','Grass','Flower'].includes(name)?'Flora':'Trees';
  const data=fs.readFileSync(path.join(root,'assets/world',kind,name+'1.glb'));
  const length=data.readUInt32LE(12),json=JSON.parse(data.subarray(20,20+length));
  const view=(i,T,width)=>new T(data.buffer,data.byteOffset+28+length+json.bufferViews[i].byteOffset,json.accessors[i].count*width);
  const pos=view(0,Float32Array,3),color=view(2,Float32Array,3),src=view(3,Uint16Array,1);
  const welded=new Map(),indices=Uint32Array.from(src,j=>{
   const key=pos.slice(j*3,j*3+3).map(v=>Math.round(v*10000)).join(',');
   if(!welded.has(key))welded.set(key,welded.size);
   return welded.get(key)
  });
  const reverse=Array(welded.size);src.forEach((v,i)=>reverse[indices[i]]=v); const compact=a=>Float32Array.from(reverse.flatMap(v=>[a[3*v],a[3*v+1],a[3*v+2]]));const P=compact(pos),C=compact(color); const sizes=[src.length/3];out.push(pos.length/3,src.length);
  for(const [fraction,error] of [[.74,.009],[.45,.02],[.23,.04]]){
   const [ids]=s.simplifyWithAttributes(indices,P,3,C,3,[.18,.18,.18],null,3*Math.floor(src.length*fraction/3),error);
   if(!ids.length||ids.length%3||ids.some(x=>x>=pos.length/3))throw Error(name);
   out.push(ids.length,...ids.map(j=>reverse[j]));sizes.push(ids.length/3);
  }
  console.log(name,sizes)
 }
 fs.writeFileSync(path.join(root,'classic','foliage-137.bin'),Buffer.from(new Uint16Array(out).buffer));
})()


