// Original authored panorama applied to the real existing third-person sky
// RawTexture; no scene replacement, generated gameplay image, or new draw pass.
module.exports=async function paintedHorizon({url,raise=.07}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(modernWorld?.index!==0)throw Error('Sakura only');
 const layer=s.layers.find(l=>l.name==='camera-distant-mountains'),texture=layer?.texture;
 if(!texture||typeof texture.update!=='function')throw Error('original horizon texture missing');
 const {width,height}=texture.getSize();const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const c=canvas.getContext('2d',{willReadFrequently:true}),img=new Image();img.src=url;await img.decode();c.drawImage(img,0,0,width,height);
 const src=c.getImageData(0,0,width,height).data,out=new Uint8Array(src.length),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fade=32;
 // Existing texture uses bottom-up v. Raise the authored distant skyline a
 // little so the far peaks remain visible behind actual out-of-bounds hills.
 for(let y=0;y<height;y++){
  const v=y/(height-1),r=clamp((1-v+raise)*(height-1),0,height-1),r0=Math.floor(r),r1=Math.min(height-1,r0+1),t=r-r0;
  for(let x=0;x<width;x++){
   const edge=Math.min(x,width-1-x),g=clamp(1-edge/fade,0,1),blend=.5*g*g*(3-2*g),opposite=width-1-x;
   for(let k=0;k<3;k++){
    const a=src[(r0*width+x)*4+k]*(1-t)+src[(r1*width+x)*4+k]*t,b=src[(r0*width+opposite)*4+k]*(1-t)+src[(r1*width+opposite)*4+k]*t;
    out[(y*width+x)*4+k]=Math.round(a*(1-blend)+b*blend);
   }
   out[(y*width+x)*4+3]=255;
  }
 }
 let seam=0;for(let y=0;y<height;y++)for(let k=0;k<4;k++)seam=Math.max(seam,Math.abs(out[y*width*4+k]-out[(y*width+width-1)*4+k]));
 texture.update(out);
 return {image:[img.naturalWidth,img.naturalHeight],texture:[width,height],seamMax:seam,raise,extraDrawPasses:0,extraTextures:0,existingWrap:texture.wrapU,activeLayer:layer.layerMask!==0};
}
