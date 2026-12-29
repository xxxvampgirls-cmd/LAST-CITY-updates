// Reuse existing native third-person RawTexture, preserve layer mask, no draw or texture added.
export async function prepareNatureHorizon(scene,url,{raise=.018}={}){
 const layer=scene.layers.find(l=>l.name==='camera-distant-mountains'),tex=layer?.texture;
 if(!tex||typeof tex.update!=='function')return {applied:false,reason:'third-person layer disabled'};
 try{const {width,height}=tex.getSize(),canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const c=canvas.getContext('2d',{willReadFrequently:true}),im=new Image();im.src=url;await im.decode();c.drawImage(im,0,0,width,height);const src=c.getImageData(0,0,width,height).data,out=new Uint8Array(src.length),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fade=32;
 for(let y=0;y<height;y++){const v=y/(height-1),r=clamp((1-v+raise)*(height-1),0,height-1),r0=Math.floor(r),r1=Math.min(height-1,r0+1),t=r-r0;
  for(let x=0;x<width;x++){const edge=Math.min(x,width-1-x),g=clamp(1-edge/fade,0,1),blend=.5*g*g*(3-2*g),opposite=width-1-x;
   for(let k=0;k<3;k++){const a=src[(r0*width+x)*4+k]*(1-t)+src[(r1*width+x)*4+k]*t,b=src[(r0*width+opposite)*4+k]*(1-t)+src[(r1*width+opposite)*4+k]*t;out[(y*width+x)*4+k]=Math.round(a*(1-blend)+b*blend);}out[(y*width+x)*4+3]=255;
  }
 }
 let seam=0;for(let y=0;y<height;y++)for(let k=0;k<4;k++)seam=Math.max(seam,Math.abs(out[y*width*4+k]-out[(y*width+width-1)*4+k]));if(seam!==0)throw Error('horizon seam');
 tex.update(out);return {applied:true,size:[width,height],seamMax:seam,extraTexture:0,extraDraws:0};
 }catch(e){return {applied:false,reason:String(e.message||e)}}
}
