// Private WebGL2 spike: read the existing scene color postprocess depth attachment,
// with one far-only depth-aware 9-tap pass. No depthRenderer geometry replay.
module.exports=async function reuseDepthDOF(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera,e=s.getEngine();
 if(e.isWebGPU||e.webGLVersion!==2||c.mode!==B.Camera.PERSPECTIVE_CAMERA||modernWorld.index!==0)throw Error('Sakura third-person WebGL2 required');
 if(e.useReverseDepthBuffer||e.isNDCHalfZRange)throw Error('unsupported depth projection');
 const first=c._postProcesses.find(Boolean),targets=first?._textures?.data?.slice(0,first._textures.length)||[];
 if(!first||!targets.length||targets.some(w=>!w||w.samples>1||typeof w.createDepthStencilTexture!=='function'))throw Error('no single-sample existing scene color target');
 const before=targets.map(w=>({width:w.width,height:w.height,samples:w.samples,depth:!!w.depthStencilTexture,stencil:w._generateStencilBuffer||false}));
 const ensure=w=>{if(!w.depthStencilTexture){w.createDepthStencilTexture(0,false,!!w._generateStencilBuffer,1,w._generateStencilBuffer?B.Constants.TEXTUREFORMAT_DEPTH24_STENCIL8:B.Constants.TEXTUREFORMAT_DEPTH32_FLOAT,'E2 existing color target depth')}}
 targets.forEach(ensure);
 const shader='e2FarDepthBlur',key=shader+'PixelShader';
 B.Effect.ShadersStore[key]=`
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D depthSampler;
uniform vec2 pixelSize;
uniform float nearZ,farZ,focusDepth,debugDepth;
float distanceAt(vec2 uv){
 float z=texture2D(depthSampler,clamp(uv,0.0,1.0)).r;
 float ndc=z*2.0-1.0;
 return (2.0*nearZ*farZ)/max(0.000001,farZ+nearZ-ndc*(farZ-nearZ));
}
void addTap(vec2 uv,float d,float boundary,inout vec4 total,inout float w){
 float n=distanceAt(uv);
 // Do not bleed nearby silhouettes into a blurred object behind them.
 float accept=smoothstep(boundary,boundary+max(1.0,d*.035),n);
 total+=texture2D(textureSampler,clamp(uv,0.0,1.0))*accept;w+=accept;
}
void main(){
 vec4 sharp=texture2D(textureSampler,vUV);
 float depth=distanceAt(vUV);
 if(debugDepth>0.5){gl_FragColor=vec4(vec3(clamp(depth/(focusDepth*4.0),0.0,1.0)),1.0);return;}
 float amount=smoothstep(focusDepth*1.22,focusDepth*5.0,depth);
 if(amount<0.001){gl_FragColor=sharp;return;}
 vec2 r=pixelSize*(5.2*amount);
 float boundary=max(focusDepth*1.18,depth-max(18.0,depth*.19));
 vec4 total=sharp*2.0;float w=2.0;
 addTap(vUV+vec2(r.x,0.0),depth,boundary,total,w);
 addTap(vUV-vec2(r.x,0.0),depth,boundary,total,w);
 addTap(vUV+vec2(0.0,r.y),depth,boundary,total,w);
 addTap(vUV-vec2(0.0,r.y),depth,boundary,total,w);
 addTap(vUV+r*.707,depth,boundary,total,w);
 addTap(vUV-r*.707,depth,boundary,total,w);
 addTap(vUV+vec2(r.x,-r.y)*.707,depth,boundary,total,w);
 addTap(vUV+vec2(-r.x,r.y)*.707,depth,boundary,total,w);
 gl_FragColor=mix(sharp,total/max(w,1.0),amount*.88);
}`;
 let focus=0,now=performance.now(),debug=false,observed=0,last=null;
 const pp=new B.PostProcess('E2 reused-depth far DOF',shader,['pixelSize','nearZ','farZ','focusDepth','debugDepth'],['depthSampler'],1,c,B.Texture.BILINEAR_SAMPLINGMODE,e,false);
 pp.onApply=fx=>{
  const wrapper=first.inputTexture;
  const depth=wrapper?.depthStencilTexture;
  if(!depth||!depth.isReady||typeof fx._bindTexture!=='function')throw Error('existing color depth unavailable on apply');
  const cp=c.position,t=c.getTarget(),dx=t.x-cp.x,dy=t.y-cp.y,dz=t.z-cp.z,L=Math.hypot(dx,dy,dz)||1,h=modernRenderer.height(player.x,player.y)+23;
  const goal=Math.max(35,((player.x-cp.x)*dx+(h-cp.y)*dy+(player.y-cp.z)*dz)/L);
  const at=performance.now(),dt=Math.min(.15,(at-now)/1000);now=at;focus=focus?focus+(goal-focus)*(1-Math.exp(-8*dt)):goal;
  fx._bindTexture('depthSampler',depth);fx.setFloat2('pixelSize',1/pp.width,1/pp.height);fx.setFloat('nearZ',c.minZ);fx.setFloat('farZ',c.maxZ);fx.setFloat('focusDepth',focus);fx.setFloat('debugDepth',debug?1:0);observed++;
  last={focus,goal,texture:[depth.width,depth.height],near:c.minZ,far:c.maxZ};
 };
 window.engine2ReuseDepth={info:()=>({observed,last}),debug(v){debug=v},restore(){pp.dispose(c);delete B.Effect.ShadersStore[key]}};
 return {first:first.name,targets:before,depthAttached:targets.map(w=>!!w.depthStencilTexture),depthRendererCount:Object.keys(s._depthRenderer||{}).length,farOnly:true,passes:1};
}
