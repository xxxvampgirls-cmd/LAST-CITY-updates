/* Camera-only atmospheric matte. No world geometry, collision, fog shader or
 * post-process blur is changed. One 1024x512 texture and one background quad. */
const TAU=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const palette=[
 {base:.590,amplitude:.043,seed:11,color:[154,181,188],soft:.016,opacity:.65},
 {base:.555,amplitude:.037,seed:32,color:[126,160,170],soft:.019,opacity:.67},
 {base:.524,amplitude:.030,seed:62,color:[106,145,158],soft:.023,opacity:.64},
];
// Periodic value noise makes a natural irregular skyline without sine-wave stripes.
function hash(i,seed){let n=Math.imul(i+seed*37,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295}
function noise(u,n,seed){const x=((u%1+1)%1)*n,i=Math.floor(x),t=x-i;return mix(hash(i,seed),hash((i+1)%n,seed),smooth(0,1,t));}
export function ridgeAt(u,l){
 const p=palette[l],n=(f,s)=>noise(u,f,p.seed+s);
 const terrain=.70*(n(7,0)-.5)+.38*(n(17,17)-.5)+.14*(n(31,33)-.5);
 return clamp(p.base+2*p.amplitude*terrain,.501,.633);
}
function colorAt(v,ridges,cloud,out,offset=0){
 const skyT=smooth(.55,.94,v),lowT=smooth(.19,.55,v);
 const top=[115,164,187],horizon=[214,228,225],bottom=[172,199,200];
 const base=v>=.55?horizon.map((c,i)=>mix(c,top[i],skyT)):bottom.map((c,i)=>mix(c,horizon[i],lowT));
 for(let l=0;l<3;l++){
  const shape=palette[l],edge=ridges[l],silhouette=1-smooth(edge-shape.soft,edge+shape.soft,v);
  // Each ridge dissolves at its foot into a broad low cloud bank; mist is not a second hard outline.
  const rise=smooth(.32+l*.020,.49+l*.014,v),depth=smooth(.02,.12,edge-v);
  const weight=silhouette*rise*shape.opacity*(1-.28*depth);
  for(let k=0;k<3;k++)base[k]=mix(base[k],shape.color[k],weight);
 }
 const fog=.32*(.55+.45*cloud)*(1-smooth(.50,.63,v))*smooth(.29,.47,v);
 const cloudHigh=.10*cloud*smooth(.59,.67,v)*(1-smooth(.73,.88,v));
 for(let k=0;k<3;k++)out[offset+k]=Math.round(clamp(mix(mix(base[k],horizon[k],fog),238,cloudHigh),0,255));
 out[offset+3]=255;return out;
}
const column=u=>({r:palette.map((_,i)=>ridgeAt(u,i)),cloud:clamp(.2+.55*noise(u,9,31)+.25*noise(u,21,59),0,1)});
export function panoramaPixel(u,v){const q=column(u);return Array.from(colorAt(v,q.r,q.cloud,new Uint8Array(4)))}
export function panoramaPixels(){
 const width=1024,height=512,data=new Uint8Array(width*height*4);
 const columns=Array.from({length:width},(_,i)=>column(i/(width-1)));
 for(let y=0;y<height;y++){const v=y/(height-1);for(let x=0;x<width;x++){const q=columns[x];colorAt(v,q.r,q.cloud,data,(y*width+x)*4)}}
 return {width,height,data};
}
export function horizonView(pose,width,height){
 const fov=pose.fov,yaw=Math.atan2(pose.forward.y,pose.forward.x),pitch=Math.asin(clamp(pose.forward.z,-1,1));
 const horizontal=2*Math.atan(Math.tan(fov/2)*width/Math.max(1,height));
 const uScale=horizontal/TAU,vScale=fov/Math.PI;
 return{uScale,vScale,uOffset:yaw/TAU-uScale*.5,vOffset:clamp(.5+pitch/Math.PI-vScale*.5,0,1-vScale)};
}
export function horizonTint(sky){
 const explicit=sky?.horizonTint;if(Array.isArray(explicit)&&explicit.length===3&&explicit.every(c=>Number.isFinite(c)&&c>=0&&c<=1))return [...explicit];
 const night=clamp(sky?.audioNight||0,0,1),sun=sky?.sunColor||[1,.924,.792];
 const warmth=clamp((sun[0]-sun[2])*.65,0,.32);
 const base=[1-night*.54,1-night*.56-warmth*.18,1-night*.31-warmth*.30],moon=clamp(sky?.moonStrength||0,0,1);
 return base.map((v,i)=>mix(v,[.39,.56,.86][i],moon));
}
export function horizonEnabled(map,pose){return map===0&&!!pose;}
export function createThirdHorizon(B,scene){
 // Babylon Layer renders before the opaque scene and never writes depth.
 const {width,height,data}=panoramaPixels();
 const texture=B.RawTexture.CreateRGBATexture(data,width,height,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE);
 texture.name='camera-distant-mountains';texture.wrapU=B.Texture.WRAP_ADDRESSMODE;texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 const layer=new B.Layer('camera-distant-mountains',null,scene,true);layer.texture=texture;layer.layerMask=0;layer.color=new B.Color4(1,1,1,1);
 let enabled=false;
 return {
  update(map,pose,width,height,sky,camera){
   enabled=horizonEnabled(map,pose);layer.layerMask=enabled?camera.layerMask:0;
   if(!enabled)return;
   const q=horizonView(pose,width,height);texture.uScale=q.uScale;texture.vScale=q.vScale;texture.uOffset=q.uOffset;texture.vOffset=q.vOffset;
   const tint=horizonTint(sky);layer.color.r=tint[0];layer.color.g=tint[1];layer.color.b=tint[2];
  },
  info(){return{enabled,width,height,drawLayer:enabled?1:0,angle:texture.uOffset,vertical:texture.vOffset,tint:[layer.color.r,layer.color.g,layer.color.b]}}
 };
}

