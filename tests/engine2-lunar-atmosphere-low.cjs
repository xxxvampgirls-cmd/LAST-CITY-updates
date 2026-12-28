// Private spike: depth-aware background-only blur with resize fail-open,
// no separate geometry pass. Supports the existing Ultra pipeline or a
// single color target on High, using actual camera depth.
module.exports=async function reuseDepthDOF2(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera,e=s.getEngine();
 if(e.isWebGPU||e.webGLVersion!==2||c.mode!==B.Camera.PERSPECTIVE_CAMERA||modernWorld.index!==0||e.useReverseDepthBuffer||e.isNDCHalfZRange)throw Error('standard Sakura perspective WebGL2 required');
 const shader='e2LunarAtmosphereLow',key=shader+'PixelShader';
 B.Effect.ShadersStore[key]=`
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler,depthSampler;
uniform vec2 pixelSize;
uniform float nearZ,farZ,focusDepth,debugDepth,enabled,moonStrength;
uniform vec2 moonUV;
float crater(vec2 p,vec2 center,float radius){float d=length(p-center)/radius;return -.13*(1.-smoothstep(.72,.9,d))+.11*exp(-pow((d-.91)*6.,2.));}
float mare(vec2 p,vec2 center,vec2 spread){vec2 d=(p-center)/spread;return exp(-dot(d,d)*2.1);}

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
 vec4 outColor=mix(sharp,total/max(w,1.0),amount*.88);
 if(moonStrength>.0001&&depth>farZ*.985){
   vec2 delta=(vUV-moonUV)*vec2(pixelSize.y/pixelSize.x,1.);
   float r=length(delta),radius=.024;
   float halo=exp(-r*r*330.)*.085+exp(-r*r*68.)*.018;
   float disk=1.-smoothstep(radius-pixelSize.y*.75,radius+pixelSize.y*.65,r);
   if(disk>.001){
     vec2 p=delta/radius;
     float z=sqrt(max(0.,1.-dot(p,p)));
     float relief= .91-.10*(1.-z);
     relief-=.20*mare(p,vec2(-.28,.23),vec2(.52,.53));
     relief-=.22*mare(p,vec2(.33,.12),vec2(.31,.49));
     relief-=.15*mare(p,vec2(-.12,-.43),vec2(.42,.28));
     relief+=crater(p,vec2(-.37,-.36),.24)+crater(p,vec2(.40,-.35),.13)+crater(p,vec2(.15,.49),.12);
     relief+=.045*sin(p.x*31.+p.y*11.)*sin(p.y*25.-p.x*13.)+.024*sin(p.x*53.-p.y*20.)*sin(p.y*49.);
     vec3 silver=vec3(.89,.93,1.)*clamp(relief,.53,.99);
     outColor.rgb=mix(outColor.rgb,silver,disk*moonStrength);
   }
   outColor.rgb=1.-(1.-clamp(outColor.rgb,0.,1.))*exp(-vec3(.53,.68,1.)*halo*moonStrength);
 }
 gl_FragColor=outColor;
}`;
 const prior=c._postProcesses.find(Boolean);
 const pp=new B.PostProcess('E2 far DOF + silver moon',shader,['pixelSize','nearZ','farZ','focusDepth','debugDepth','enabled','moonStrength','moonUV'],['depthSampler'],1,c,B.Texture.BILINEAR_SAMPLINGMODE,e,false);
 const ready=new WeakSet(),failed=new WeakSet(),created=new WeakSet(),targets=[],stats={observed:0,bypassed:0,attachments:0,resizes:0,last:null};
 let focus=0,now=performance.now(),debug=false,active=true,lastFirst=null,attached=true,mood=true,strength=0,lastApplied=false;
 const sun=s.lights.find(l=>l instanceof B.DirectionalLight);if(!sun)throw Error('No existing physical directional light');
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=(a,b,x)=>{let v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v)};
 const updateMoonLight=()=>{
  const t=((time%480)+480)%480,mode=classicHUD.dayNight||'dynamic';
  strength=active&&mood&&modernWorld?.index===0&&c.mode===B.Camera.PERSPECTIVE_CAMERA?(mode==='night'?1:mode==='dynamic'?ease(340,372,t)*(1-ease(432,465,t)):0):0;
  const original=window.ClassicDayNight.sample(time,mode),raw=B.Vector3.FromArray(original.sunDirection);
  if(strength<=.001){
   if(lastApplied&&modernWorld?.index===0){
    sun.direction.copyFrom(raw);
    if(mode==='day')sun.position.set(cam.x-450,900,cam.y+350);else sun.position.set(cam.x-raw.x*1000,-raw.y*1000,cam.y-raw.z*1000);
   }
   lastApplied=false;stats.moonLight={direction:sun.direction.asArray(),strength:0,phase:original.phase};return;
  }
  // Full moon rises opposite the sunset and climbs gently across the night.
  const travel=mode==='night'?.5:clamp((t-340)/125,0,1),az=.22+travel*.26;
  const alt=(8+7*Math.sin(travel*Math.PI))*Math.PI/180;
  const fromMoon=new B.Vector3(Math.cos(alt)*Math.cos(az),-Math.sin(alt),-Math.cos(alt)*Math.sin(az));
  const blended=B.Vector3.Lerp(raw.normalizeToNew(),fromMoon,strength).normalize();
  // The render loop only refreshes base shadow position every second frame.
  // Derive the absolute anchored position; never accumulate a directional delta.
  sun.direction.copyFrom(blended);sun.position.set(cam.x-blended.x*1000,-blended.y*1000,cam.y-blended.z*1000);lastApplied=true;
  stats.moonLight={direction:blended.asArray(),strength,phase:original.phase};
 };
 const moonObserver=s.onBeforeRenderObservable.add(updateMoonLight);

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
  const toMoon=sun.direction.scale(-1).normalize(),look=c.getForwardRay().direction.normalize(),front=B.Vector3.Dot(toMoon,look);
  const world=c.position.add(toMoon.scale(c.maxZ*.85)),point=B.Vector3.Project(world,B.Matrix.IdentityReadOnly,c.getTransformationMatrix(),new B.Viewport(0,0,1,1));
  const sx=point.x,sy=1-point.y,edge=Math.max(-sx,sx-1,-sy,sy-1,0);
  const displayPower=valid&&front>.05&&Number.isFinite(sx+sy)?strength*(1-ease(.01,.15,edge)):0;
  fx.setFloat2('moonUV',Number.isFinite(sx)?sx:0,Number.isFinite(sy)?sy:0);fx.setFloat('moonStrength',displayPower);
  stats.moon={strength:displayPower,lightStrength:strength,uv:[sx,sy],front,cycle:time,direction:toMoon.asArray()};
  if(valid)stats.observed++;else stats.bypassed++;
  stats.last={focus,goal,valid:!!valid,texture:d?[d.width,d.height]:null,mode:c.mode,near:c.minZ,far:c.maxZ};
 };
 window.engine2ReuseDepth={info:()=>({...stats,attached,activePasses:c._postProcesses.filter(Boolean).map(q=>q.name),targets:targets.slice(),depthRendererCount:Object.keys(s._depthRenderer||{}).length,prior:prior?.name||null}),debug(v){debug=v},moon(v){mood=!!v},restore(){active=false;updateMoonLight();s.onBeforeRenderObservable.remove(moonObserver);s.onBeforeRenderObservable.remove(modeObs);s.onAfterRenderObservable.remove(obs);if(attached)pp.dispose(c);else pp.dispose();delete B.Effect.ShadersStore[key]}};
 return {prior:prior?.name||null,passes:1,depthRendererCount:Object.keys(s._depthRenderer||{}).length};
}
