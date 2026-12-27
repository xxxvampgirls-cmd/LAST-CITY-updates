/* Camera-only atmospheric matte. No world geometry, collision, fog shader or
 * post-process blur is changed. One 1024x512 texture and one background quad. */
const TAU=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const palette=[
 {base:.576,amplitude:.023,phase:1.2,color:[136,165,179],soft:.006,opacity:.78},
 {base:.547,amplitude:.019,phase:3.1,color:[103,144,157],soft:.0045,opacity:.88},
 {base:.521,amplitude:.013,phase:4.7,color:[83,122,135],soft:.0035,opacity:.82},
];
export function ridgeAt(u,l){
 const p=palette[l],a=u*TAU,s=p.phase;
 // Periodic, irregular mountain ridges with asymmetric shoulders and smaller peaks.
 const broad=.54*Math.sin(a*3+s)+.32*Math.sin(a*5-s*1.9)+.23*Math.cos(a*8+s*.7);
 const peaks=.31*Math.sin(a*13+s*2.7)+.15*Math.sin(a*21-s*.4)+.08*Math.cos(a*31+s*3.2);
 return clamp(p.base+p.amplitude*(broad+peaks),.501,.633);
}
function colorAt(v,ridges,cloud,out,offset=0){
 const skyT=smooth(.50,.90,v),lowT=smooth(.27,.50,v);
 const top=[109,159,181],horizon=[216,226,222],bottom=[127,166,170];
 const base=v>=.5?horizon.map((c,i)=>mix(c,top[i],skyT)):bottom.map((c,i)=>mix(c,horizon[i],lowT));
 // A faint horizontal atmospheric veil softens the highest distant silhouettes.
 const haze=.075*cloud*smooth(.58,.64,v)*(1-smooth(.70,.83,v));
 for(let k=0;k<3;k++)base[k]=mix(base[k],240,haze);
 for(let l=0;l<3;l++){
  const shape=palette[l],edge=ridges[l],silhouette=1-smooth(edge-shape.soft,edge+shape.soft,v);
  const fade=smooth(.34+l*.023,.491+l*.006,v);
  const weight=silhouette*fade*shape.opacity;
  for(let k=0;k<3;k++)base[k]=mix(base[k],shape.color[k],weight);
 }
 for(let k=0;k<3;k++)out[offset+k]=Math.round(clamp(base[k],0,255));
 out[offset+3]=255;
 return out;
}
export function panoramaPixel(u,v){
 const a=u*TAU,cloud=clamp(.5+.3*Math.sin(a*2+.8)+.13*Math.cos(a*5-.9),0,1);
 return Array.from(colorAt(v,palette.map((_,i)=>ridgeAt(u,i)),cloud,new Uint8Array(4)));
}
export function panoramaPixels(){
 const width=1024,height=512,data=new Uint8Array(width*height*4);
 const columns=Array.from({length:width},(_,i)=>{const u=i/(width-1),a=u*TAU;return {r:palette.map((_,j)=>ridgeAt(u,j)),cloud:clamp(.5+.3*Math.sin(a*2+.8)+.13*Math.cos(a*5-.9),0,1)}});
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
 const night=clamp(sky?.audioNight||0,0,1),sun=sky?.sunColor||[1,.924,.792];
 const warmth=clamp((sun[0]-sun[2])*.65,0,.32);
 return [1-night*.54,1-night*.56-warmth*.18,1-night*.31-warmth*.30];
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
