// Original House2 authored pigments. No new mesh, texture, material or glow.
function fingerprint(a){let h=2166136261;const view=new DataView(new ArrayBuffer(4));
 for(const x of a){view.setFloat32(0,x,true);for(let j=0;j<4;j++)h=Math.imul(h^view.getUint8(j),16777619)>>>0;}
 return h.toString(16).padStart(8,'0');
}
export function merchantFinish(data){
 const {positions:P,normals:N,indices:I,colors:C}=data||{},n=P?.length/3,channels=C?.length/n;
 if(n!==13720||N?.length!==P.length||I?.length!==20100||![3,4].includes(channels))return {ok:false,reason:'layout'};
 const old=Float32Array.from({length:n*3},(_,i)=>C[Math.floor(i/3)*channels+i%3]);
 const fingerprints=[fingerprint(P),fingerprint(N),fingerprint(I),fingerprint(old)];
 if(fingerprints.join('/')!==EXPECTED)return {ok:false,reason:'source fingerprint',fingerprints};
 const next=new Float32Array(C),count={roof:0,timber:0,stone:0,untouched:0};
 for(let i=0;i<n;i++){
  const [x,y,z]=P.slice(i*3,i*3+3),[nx,ny,nz]=N.slice(i*3,i*3+3),[r,g,b]=old.slice(i*3,i*3+3);
  let rgb;
  if(b>g*1.38&&g>r*1.30&&y>2.7){
   const edge=Math.min(1,Math.max(0,Math.abs(x)/3.217)),slope=Math.min(1,Math.abs(ny)),seam=.5+.5*Math.sin(15*z+2*Math.sin(4*x)),f=.86+.18*edge+.10*slope+.075*seam;
   rgb=[r*f*.83+.007*edge,g*f*.94+.014*edge,b*f*.91+.022*edge];count.roof++;
  }else if(r<.035&&g>.10&&b/g>.72&&b/g<.88&&y>2.3&&Math.abs(ny)>.30){
   // Broad teal roof faces: replace flat enamel with weathered copper-green
   // tiles, use ridge-to-eave color and directional seam variation.
   const edge=Math.min(1,Math.abs(x)/3.217),grain=.5+.5*Math.sin(z*12.5+Math.sin(x*2)*1.3),warm=Math.max(0,Math.min(1,(y-2.3)/5));
   const f=.70+.22*edge+.13*grain;
   rgb=[r+.020*edge+.006*grain,g*f+.016*edge,b*f+.025*warm];count.roof++;
  }else if(r>g*2.9&&g>b*1.65&&r<.53){
   const grain=.5+.5*Math.sin((Math.abs(nx)>Math.abs(nz)?z:x)*14.5+1.8*Math.sin(y*2.7)),wear=.5+.5*Math.sin(y*1.25+x*.34+z*.17),f=.78+.18*grain+.15*wear;
   rgb=[r*f,g*f+.006*wear,b*f+.005*wear];count.timber++;
  }else if(y<=.441&&Math.max(r,g,b)-Math.min(r,g,b)<.065&&r<.36&&g<.36&&b<.36){
   const shade=.80+.20*Math.min(1,y/.44),patina=(.5+.5*Math.sin(x*3.1+z*2.4))*(1-y/.441);
   rgb=[r*shade,g*shade+.016*patina,b*shade*.96];count.stone++;
  }else{count.untouched++;continue}
  for(let j=0;j<3;j++)next[i*channels+j]=Math.max(0,Math.min(1,rgb[j]));
 }
 if(count.roof!==4124||count.timber!==3504||count.stone!==0||count.untouched!==6092)return {ok:false,reason:'family count',count};
 return {ok:true,colors:next,count,fingerprints};
}
const EXPECTED='8f23f8de/271c69f3/8438b6bc/7350137c';
// Convert the verified raw linear candidate using the exact classic-world
// pigment ramp, leaving the source info data and panel classifier unchanged.
export function merchantDisplay(raw,finish,minY,h){
 if(!finish?.ok||!(h>0))return null;
 const n=raw.positions.length/3,ch=finish.colors.length/n,out=new Float32Array(n*4);
 for(let i=0;i<n;i++){const y=(raw.positions[i*3+1]-minY)/h,ao=.74+.27*Math.min(1,y*1.8);for(let j=0;j<3;j++)out[i*4+j]=Math.pow(Math.max(0,finish.colors[i*ch+j]),.46)*ao;out[i*4+3]=1;}
 return out;
}
export function bindMerchantFinish(B,mesh,info,items){
 const a=info?.data?.colors,b=info?.merchantFinish;
 if(!a||!b||a.length!==13720*4||b.length!==a.length||mesh.getTotalVertices()!==13720||mesh.getTotalIndices()!==20100)return null;
 const before=new Float32Array(a),after=new Float32Array(b),kind=B.VertexBuffer.ColorKind;
 mesh.setVerticesData(kind,before,true);
 const buffer=mesh.getVertexBuffer(kind),material=mesh.material,geometry=mesh.geometry;
 let active=false;
 return {set(on){if(mesh.isDisposed()||mesh.geometry!==geometry||mesh.material!==material||mesh.getTotalVertices()!==13720||mesh.getVertexBuffer(kind)!==buffer)return false;
  mesh.updateVerticesData(kind,on?after:before,false,false);if(mesh.getVertexBuffer(kind)!==buffer)return false;
  active=!!on;return true;},
  report(){return {active,mesh:mesh.name,vertices:mesh.getTotalVertices(),currentIndices:mesh.getTotalIndices(),material:mesh.material.name,bufferSame:mesh.getVertexBuffer(kind)===buffer,geometrySame:mesh.geometry===geometry,sites:items.map(a=>({x:a.x,z:a.y,r:a.r,angle:a.angle,matrix:Array.from(a.matrix||[])}))}}}
}
