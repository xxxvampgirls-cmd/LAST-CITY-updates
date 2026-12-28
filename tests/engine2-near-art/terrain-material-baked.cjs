module.exports=async function bakeTerrain({url,strength=.88,meanLuma}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(modernWorld?.index!==0)throw Error('Sakura only');
 const meshes=s.meshes.filter(m=>/^garden (paths|sector )/.test(m.name));
 if(!meshes.length)throw Error('native terrain mesh missing');
 const mat=meshes[0].material,tex=mat.diffuseTexture;
 if(!meshes.every(m=>m.material===mat)||typeof tex.getContext!=='function')throw Error('original native dynamic atlas missing');
 const start=performance.now(),ctx=tex.getContext(),{width:W,height:H}=tex.getSize(),S=modernWorld.size;
 const original=ctx.getImageData(0,0,W,H),output=new ImageData(new Uint8ClampedArray(original.data),W,H);
 const src=new Image();src.src=url;await src.decode();
 const periods=[43,57,51,51,51,51].map(q=>Math.max(12,Math.round(q*W/S)));
 const tiles=periods.map((step,i)=>{
   const c=document.createElement('canvas');c.width=c.height=step;const g=c.getContext('2d');
   g.imageSmoothingQuality='high';g.drawImage(src,i%4*256+8,Math.floor(i/4)*256+8,240,240,0,0,step,step);
   const rgba=g.getImageData(0,0,step,step).data,t=new Float32Array(step*step*3);
   for(let j=0,k=0;j<rgba.length;j+=4)for(let c=0;c<3;c++)t[k++]=rgba[j+c]/(255*meanLuma[i]);
   return t;
 });
 const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
 const xx=periods.map(step=>Int32Array.from({length:W},(_,i)=>Math.floor(i/step)%2?step-1-i%step:i%step));
 const yy=periods.map(step=>Int32Array.from({length:H},(_,i)=>(Math.floor(i/step)%2?step-1-i%step:i%step)*step));
 const wavesX=Float32Array.from({length:W},(_,i)=>Math.sin(i*S/W*.037)),wavesY=Float32Array.from({length:H},(_,i)=>Math.sin(i*S/H*.031));
 const rgb=output.data;
 for(let y=0;y<H;y++){
  for(let x=0;x<W;x++){
   const j=(y*W+x)*4,r=rgb[j]/255,g=rgb[j+1]/255,b=rgb[j+2]/255,l=.2126*r+.7152*g+.0722*b;
   const grass=smooth(-.025,.075,g-r),wet=smooth(.005,.085,b-r),stone=1-smooth(.045,.18,Math.max(r,g,b)-Math.min(r,g,b));
   const pattern=.5+.5*wavesX[x]*wavesY[y],moss=smooth(.27,.77,pattern)*.80,gravel=smooth(.63,.94,pattern)*.25*(1-stone);
   const weight=strength*(1-.83*wet),off0=(yy[0][y]+xx[0][x])*3,off1=(yy[1][y]+xx[1][x])*3,off2=(yy[2][y]+xx[2][x])*3,off3=(yy[3][y]+xx[3][x])*3,off4=(yy[4][y]+xx[4][x])*3,off5=(yy[5][y]+xx[5][x])*3;
   for(let c=0;c<3;c++){
    const plant=tiles[0][off0+c]*(1-moss)+tiles[1][off1+c]*moss;
    let land=tiles[2][off2+c]*(1-stone)+tiles[3][off3+c]*stone;
    if(wet>.10){const blend=smooth(.10,.8,wet);land=land*(1-blend)+tiles[4][off4+c]*blend}
    else land=land*(1-gravel)+tiles[5][off5+c]*gravel;
    const lit=l*(land*(1-grass)+plant*grass);
    rgb[j+c]=Math.round(rgb[j+c]*(1-weight)+255*lit*weight);
   }
  }
 }
 ctx.putImageData(output,0,0);tex.update(false);
 const elapsedMs=performance.now()-start;
 window.engine2Terrain={restore(){ctx.putImageData(original,0,0);tex.update(false)},info:()=>({ready:true,meshCount:meshes.length,texture:tex.getSize(),elapsedMs,periods,strength,extraTextures:0,extraDraws:0})};
 return window.engine2Terrain.info();
};
