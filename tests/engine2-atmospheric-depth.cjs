// ENGINE 2.0 laboratory: preserve original map geometry/playable bounds and lighting.
// The ridge strip is purely out-of-bounds scenery; no added shadow/fullscreen pass.
module.exports=async function atmosphericDepth(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(modernWorld?.index!==0)throw Error('Sakura only');
 const m=s.getMeshByName('cedar ridges'),layer=s.layers.find(l=>l.name==='camera-distant-mountains');
 if(!m||!layer||!layer.texture)throw Error('original ridge and horizon not found');
 const d=B.VertexData.ExtractFromMesh(m,true,true),old={positions:Array.from(d.positions),normals:Array.from(d.normals),colors:Array.from(d.colors),material:m.material,receive:m.receiveShadows};
 const P=old.positions.slice(),C=old.colors.slice(),idx=Array.from(d.indices),rows=12,steps=91,stride=rows*steps;
 if(P.length!==4*stride*3)throw Error('unexpected ridge layout');
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const curve=(t,side)=>.50*Math.sin(t*14.8+side*1.6)+.28*Math.sin(t*26.1-side*2.2)+.13*Math.sin(t*43.2+side*.9)+.07*Math.cos(t*66.4+side*2);
 // Far mountains use long organic slopes and coherent vegetation shade, not random triangles.
 for(let side=0;side<4;side++)for(let i=0;i<steps;i++)for(let j=0;j<rows;j++){
  const k=side*stride+i*rows+j,t=i/(steps-1),u=j/(rows-1),x=P[k*3],z=P[k*3+2];
  const rise=Math.sin(Math.PI*u),profile=126+104*curve(t,side)+27*Math.sin(t*6.8+side*.73);
  const folds=8*Math.sin(t*45+u*5.7+side)+5*Math.sin(t*81-u*9.7+side*1.4);
  P[k*3+1]=j===0||j===rows-1?old.positions[k*3+1]:-7+rise*(profile+u*26+folds);
  // Local shape shading; hazy distant colors baked into the same vertex buffer.
  const crease=.5+.23*Math.sin(x*.011+z*.007)+.16*Math.cos(x*.006-z*.013)+.11*Math.sin(x*.021+z*.016);
  const haze=smooth(.05,.92,u),crest=smooth(65,180,P[k*3+1]);
  const near=[.18,.35,.33],far=[.49,.65,.66],lit=[.53,.69,.68];
  for(let c=0;c<3;c++)C[k*4+c]=clamp(mix(mix(near[c],far[c],haze*.78+crest*.08),lit[c],.10+crease*.16),0,1);
  C[k*4+3]=1;
 }
 const N=[];B.VertexData.ComputeNormals(P,idx,N,{useRightHandedSystem:true});if(N[4]<0)for(let i=0;i<N.length;i++)N[i]*=-1;
 const mat=old.material.clone('E2 atmospheric mountain strata');mat.disableLighting=false;mat.backFaceCulling=false;mat.specularColor=B.Color3.Black();mat.diffuseColor=B.Color3.White();mat.emissiveColor=new B.Color3(.10,.13,.14);
 m.setVerticesData(B.VertexBuffer.PositionKind,P,false,3);m.setVerticesData(B.VertexBuffer.NormalKind,N,false,3);m.setVerticesData(B.VertexBuffer.ColorKind,C,false,4);m.refreshBoundingInfo();m.material=mat;m.receiveShadows=false;
 const original=await import(location.origin+'/classic-third-horizon.mjs?v=2'),originalData=original.panoramaPixels().data;
 const tex=layer.texture,{width,height}=tex.getSize(),data=new Uint8Array(width*height*4);
 const TAU=2*Math.PI;
 const bands=[{base:.645,a:.038,phase:.5,col:[169,191,199],soft:.005},{base:.592,a:.027,phase:2.4,col:[145,175,184],soft:.0035},{base:.55,a:.018,phase:4.6,col:[119,157,167],soft:.0025}];
 const cols=Array.from({length:width},(_,i)=>{let a=i/(width-1)*TAU;return {a,cloud:.49+.26*Math.sin(a*3+.3)+.16*Math.cos(a*7-1.5)+.09*Math.sin(a*13),rid:bands.map(b=>b.base+b.a*(.53*Math.sin(a*3+b.phase)+.27*Math.cos(a*5-b.phase*1.7)+.13*Math.sin(11*a+b.phase*2)+.07*Math.sin(a*23+b.phase)))}})
 for(let y=0;y<height;y++){let v=y/(height-1);for(let x=0;x<width;x++){let q=cols[x],a=q.a;const h=smooth(.52,.92,v);const col=[mix(221,100,h),mix(229,163,h),mix(225,198,h)];
   // Soft, broken veil of clouds, periodic within the same existing sky texture.
   const cv=v-(.739+.018*Math.sin(a*4+.4)+.008*Math.cos(a*9)),cloud=Math.exp(-cv*cv/.00075)*clamp(q.cloud)*(.65+.35*Math.cos(a*2-.8));
   for(let k=0;k<3;k++)col[k]=mix(col[k],248,cloud*.23);
   for(let l=0;l<bands.length;l++){let b=bands[l],w=(1-smooth(q.rid[l]-b.soft,q.rid[l]+b.soft,v))*smooth(.37+l*.012,.46+l*.005,v);for(let k=0;k<3;k++)col[k]=mix(col[k],b.col[k],w*.92);}
   let p=(y*width+x)*4;for(let k=0;k<3;k++)data[p+k]=Math.round(clamp(col[k],0,255));data[p+3]=255;
 }}
 tex.update(data);
 const updateSky=()=>{let sky=window.ClassicDayNight.sample(time,classicHUD.dayNight||'dynamic'),n=sky.audioNight||0,w=clamp(sky.lamp*.28+(sky.sunColor[0]-sky.sunColor[2])*.2,0,.20);
  mat.diffuseColor.set(1-.22*n,1-.20*n-w*.11,1-.07*n-w*.18);mat.emissiveColor.set(.10-.075*n,.13-.10*n,.14-.09*n)};
 updateSky();
 const observer=s.onBeforeRenderObservable.add(updateSky);
 await mat.forceCompilationAsync(m);
 window.engine2Atmosphere={restore(){s.onBeforeRenderObservable.remove(observer);tex.update(originalData);m.material=old.material;m.receiveShadows=old.receive;m.setVerticesData(B.VertexBuffer.PositionKind,old.positions,false,3);m.setVerticesData(B.VertexBuffer.NormalKind,old.normals,false,3);m.setVerticesData(B.VertexBuffer.ColorKind,old.colors,false,4);m.refreshBoundingInfo();mat.dispose()},updateSky};
 return {vertices:P.length/3,triangles:idx.length/3,positionsInsideMapChanged:P.filter((v,i)=>i%3!==1&&v!==old.positions[i]).length,newTextures:0,additionalPasses:0,skySize:[width,height],height:[Math.min(...P.filter((v,i)=>i%3===1)),Math.max(...P.filter((v,i)=>i%3===1))],ridgeMaterial:mat.name};
}
