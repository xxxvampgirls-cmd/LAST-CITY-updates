// Private spike: depth-aware background-only blur with resize fail-open,
// no separate geometry pass. Supports the existing Ultra pipeline or a
// single color target on High, using actual camera depth.
module.exports=async function reuseDepthDOF2(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera,e=s.getEngine();
 if(e.isWebGPU||e.webGLVersion!==2||c.mode!==B.Camera.PERSPECTIVE_CAMERA||modernWorld.index!==0||e.useReverseDepthBuffer||e.isNDCHalfZRange)throw Error('standard Sakura perspective WebGL2 required');
 const shader='e2FarDepthBlur3',key=shader+'PixelShader';
 B.Effect.ShadersStore[key]=`
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler,depthSampler;
uniform vec2 pixelSize;
uniform float nearZ,farZ,focusDepth,debugDepth,enabled;
float distanceAt(vec2 uv){float z=texture2D(depthSampler,clamp(uv,0.0,1.0)).r;return (2.0*nearZ*farZ)/max(.000001,farZ+nearZ-(z*2.0-1.0)*(farZ-nearZ));}
void addTap(vec2 uv,float d,float boundary,inout vec4 total,inout float w){float n=distanceAt(uv);float a=smoothstep(boundary,boundary+max(1.0,d*.035),n);total+=texture2D(textureSampler,clamp(uv,0.0,1.0))*a;w+=a;}
void main(){
 vec4 sharp=texture2D(textureSampler,vUV);
 if(enabled<0.5){gl_FragColor=sharp;return;}
 float depth=distanceAt(vUV);
 if(debugDepth>0.5){gl_FragColor=vec4(vec3(clamp(depth/(focusDepth*4.0),0.0,1.0)),1.0);return;}
 float amount=smoothstep(focusDepth*1.22,focusDepth*5.0,depth);
 if(amount<.001){gl_FragColor=sharp;return;}
 vec2 r=pixelSize*(5.2*amount);float boundary=max(focusDepth*1.18,depth-max(18.0,depth*.19));
 vec4 total=sharp*2.0;float w=2.0;
 addTap(vUV+r*.707,depth,boundary,total,w);addTap(vUV-r*.707,depth,boundary,total,w);
 addTap(vUV+vec2(r.x,-r.y)*.707,depth,boundary,total,w);addTap(vUV+vec2(-r.x,r.y)*.707,depth,boundary,total,w);
 if(amount>.72){addTap(vUV+vec2(r.x,0.),depth,boundary,total,w);addTap(vUV-vec2(r.x,0.),depth,boundary,total,w);addTap(vUV+vec2(0.,r.y),depth,boundary,total,w);addTap(vUV-vec2(0.,r.y),depth,boundary,total,w);}
 gl_FragColor=mix(sharp,total/max(w,1.0),amount*.88);
}`;
 const prior=c._postProcesses.find(Boolean);
 const pp=new B.PostProcess('E2 reused-depth far DOF v3',shader,['pixelSize','nearZ','farZ','focusDepth','debugDepth','enabled'],['depthSampler'],1,c,B.Texture.BILINEAR_SAMPLINGMODE,e,false);
 const ready=new WeakSet(),failed=new WeakSet(),created=new WeakSet(),targets=[],stats={observed:0,bypassed:0,attachments:0,resizes:0,last:null};
 let focus=0,now=performance.now(),debug=false,active=true,lastFirst=null,attached=true;
 const first=()=>c._postProcesses.find(Boolean);
 const ensure=w=>{
  if(!w||ready.has(w)||failed.has(w)||w.samples>1||typeof w.createDepthStencilTexture!=='function')return;
  try{if(!w.depthStencilTexture){w.createDepthStencilTexture(0,false,!!w._generateStencilBuffer,1,w._generateStencilBuffer?B.Constants.TEXTUREFORMAT_DEPTH24_STENCIL8:B.Constants.TEXTUREFORMAT_DEPTH32_FLOAT,'E2 adaptive color target depth');created.add(w)}
   if(w.depthStencilTexture?.isReady){ready.add(w);stats.attachments++;targets.push({width:w.width,height:w.height,created:created.has(w)});}
  }catch(err){failed.add(w);}
 };
 // Create attachments only AFTER the frame, so target binding is not disrupted.
 // On resize or pipeline rebuild, one source frame is intentionally sharp.
 const modeObs=s.onBeforeRenderObservable.add(()=>{const want=active&&modernWorld?.index===0&&c.mode===B.Camera.PERSPECTIVE_CAMERA;if(want&&!attached){c.attachPostProcess(pp);attached=true;focus=0;now=performance.now()}else if(!want&&attached){c.detachPostProcess(pp);attached=false;focus=0;stats.last={valid:false,mode:c.mode,focus:0};}});
 const obs=s.onAfterRenderObservable.add(()=>{if(!active||c.mode!==B.Camera.PERSPECTIVE_CAMERA)return;const f=first();if(f!==lastFirst){lastFirst=f;stats.resizes++;}const a=f?._textures;for(let i=0;i<(a?.length||0);i++)ensure(a.data[i]);ensure(f?.inputTexture);});
 pp.onApply=fx=>{
  const f=first(),w=f?.inputTexture,d=w?.depthStencilTexture,valid=active&&c.mode===B.Camera.PERSPECTIVE_CAMERA&&modernWorld?.index===0&&w&&ready.has(w)&&d?.isReady&&typeof fx._bindTexture==='function';
  const cp=c.position,t=c.getTarget(),dx=t.x-cp.x,dy=t.y-cp.y,dz=t.z-cp.z,L=Math.hypot(dx,dy,dz)||1,h=modernRenderer.height(player.x,player.y)+23;
  const goal=Math.max(35,((player.x-cp.x)*dx+(h-cp.y)*dy+(player.y-cp.z)*dz)/L);
  const at=performance.now(),dt=Math.min(.15,(at-now)/1000);now=at;focus=focus?focus+(goal-focus)*(1-Math.exp(-8*dt)):goal;
  if(typeof fx._bindTexture==='function')fx._bindTexture('depthSampler',valid?d:w?.texture||pp.inputTexture?.texture);
  fx.setFloat2('pixelSize',1/Math.max(1,pp.width),1/Math.max(1,pp.height));fx.setFloat('nearZ',c.minZ);fx.setFloat('farZ',c.maxZ);fx.setFloat('focusDepth',focus);fx.setFloat('debugDepth',debug?1:0);fx.setFloat('enabled',valid?1:0);
  if(valid)stats.observed++;else stats.bypassed++;
  stats.last={focus,goal,valid:!!valid,texture:d?[d.width,d.height]:null,mode:c.mode,near:c.minZ,far:c.maxZ};
 };
 window.engine2ReuseDepth={info:()=>({...stats,attached,activePasses:c._postProcesses.filter(Boolean).map(q=>q.name),targets:targets.slice(),depthRendererCount:Object.keys(s._depthRenderer||{}).length,prior:prior?.name||null}),debug(v){debug=v},restore(){active=false;s.onBeforeRenderObservable.remove(modeObs);s.onAfterRenderObservable.remove(obs);if(attached)pp.dispose(c);else pp.dispose();delete B.Effect.ShadersStore[key]}};
 return {prior:prior?.name||null,passes:1,depthRendererCount:Object.keys(s._depthRenderer||{}).length};
}
