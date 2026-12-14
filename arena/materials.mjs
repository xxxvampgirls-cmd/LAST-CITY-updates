import * as T from './vendor/three.module.js';
export function createSurfaceKit(){
 const maps=new Map();
 function make(kind){
  if(maps.has(kind))return maps.get(kind);
  const N=256,canvas=()=>{let c=document.createElement('canvas');c.width=c.height=N;return c},height=canvas(),g=height.getContext('2d'),color=canvas(),cg=color.getContext('2d'),rough=canvas(),rg=rough.getContext('2d');
  let h=g.createImageData(N,N),a=cg.createImageData(N,N),r=rg.createImageData(N,N),values=new Float32Array(N*N);
  const fract=x=>x-Math.floor(x),hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=y*N+x,u=x/N*6.2831853,v=y/N*6.2831853,n=hash(x,y),wave=Math.sin(u*9+Math.sin(v*5)*1.7)*Math.cos(v*7+Math.sin(u*3)),f=kind==='metal'? .52+.055*wave+.04*n-(Math.sin(u*83+v*3)>.98?.18:0):kind==='wood'?.50+.15*Math.sin(u*19+Math.sin(v*3)*2)+.07*n:.48+.13*wave+.09*n;values[i]=f;let b=Math.round(235+f*20),rr=kind==='metal'?110+f*50:kind==='wood'?185+f*40:190+f*55;for(let j=0;j<3;j++){h.data[4*i+j]=f*255;a.data[4*i+j]=b;r.data[4*i+j]=rr}h.data[4*i+3]=a.data[4*i+3]=r.data[4*i+3]=255}
  g.putImageData(h,0,0);cg.putImageData(a,0,0);rg.putImageData(r,0,0);
  let normal=canvas(),ng=normal.getContext('2d'),im=ng.createImageData(N,N);const sample=(x,y)=>values[((y+N)%N)*N+(x+N)%N];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let dx=(sample(x-1,y)-sample(x+1,y))*2,dy=(sample(x,y-1)-sample(x,y+1))*2,L=Math.hypot(dx,dy,1),i=(y*N+x)*4;im.data[i]=(dx/L*.5+.5)*255;im.data[i+1]=(dy/L*.5+.5)*255;im.data[i+2]=(1/L*.5+.5)*255;im.data[i+3]=255}ng.putImageData(im,0,0);
  const tex=(c,srgb=false)=>{let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
  const result={map:tex(color,true),normalMap:tex(normal),roughnessMap:tex(rough),bumpMap:tex(height)};maps.set(kind,result);return result
 }
 function material(kind,opts={}){let m=make(kind);return new T.MeshStandardMaterial({map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,normalScale:new T.Vector2(.48,.48),roughness:kind==='metal'?.65:.95,metalness:kind==='metal'?.45:0,...opts})}
 return {make,material,dispose(){for(let m of maps.values())for(let t of Object.values(m))t.dispose();maps.clear()}}
}
