// Private spike: depth-aware background-only blur with resize fail-open,
// no separate geometry pass. Supports the existing Ultra pipeline or a
// single color target on High, using actual camera depth.
module.exports=async function reuseDepthDOF2(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera,e=s.getEngine();
 if(e.isWebGPU||e.webGLVersion!==2||c.mode!==B.Camera.PERSPECTIVE_CAMERA||modernWorld.index!==0||e.useReverseDepthBuffer||e.isNDCHalfZRange)throw Error('standard Sakura perspective WebGL2 required');
 const shader='e2ShadowVolumeLowRes',key=shader+'PixelShader';
 B.Effect.ShadersStore[key]=`
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler,depthSampler;
uniform highp sampler2DShadow sunShadowSampler;
uniform mat4 inverseVP,lightVP;
uniform vec3 eyePosition;
uniform float shadowValid;
float litAt(vec3 pt){vec4 l=lightVP*vec4(pt,1.0);vec3 q=l.xyz/l.w*.5+.5;float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));if(edge<.002||q.z<=0.||q.z>=1.)return 0.;return texture(sunShadowSampler,vec3(q.xy,q.z-.0005))*smoothstep(.002,.06,edge);}
uniform vec2 pixelSize;
uniform float nearZ,farZ,focusDepth,debugDepth,enabled,sunStrength;
uniform vec2 sunUV;
uniform vec3 sunColor;
float distanceAt(vec2 uv){float z=texture2D(depthSampler,clamp(uv,0.0,1.0)).r;return (2.0*nearZ*farZ)/max(.000001,farZ+nearZ-(z*2.0-1.0)*(farZ-nearZ));}
void main(){
 if(enabled<.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 float depth=distanceAt(vUV);
 // True directional light visibility from existing PCF shadow depth.
 if(sunStrength>.001){
 float aspect=pixelSize.y/pixelSize.x;
 vec2 delta=(vUV-sunUV)*vec2(aspect,1.0);
 float r=length(delta),sky=smoothstep(farZ*.93,farZ*.99,depth);
 
 
 float volume=0.0;
 if(shadowValid>.5&&depth>75.0&&r<1.7){
  vec4 endPoint=inverseVP*vec4(vUV*2.-1.,texture2D(depthSampler,vUV).r*2.-1.,1.);
  vec3 pos=endPoint.xyz/endPoint.w;
  vec3 dir=normalize(pos-eyePosition);
  float maxD=min(length(pos-eyePosition),425.);
  float startD=25.,stepD=max(0.,maxD-startD)/14.;
  for(int j=0;j<14;j++){
   float t=startD+(float(j)+mix(.10,.90,fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)))*stepD;
   vec3 pt=eyePosition+dir*t;
   float density=smoothstep(5.,32.,pt.y)*(1.-smoothstep(90.,220.,pt.y));
   volume+=litAt(pt)*density*stepD;
  }
  volume*=.0021*exp(-r*r*1.5)*smoothstep(75.,160.,depth);
 }
 gl_FragColor=vec4(vec3(clamp(volume,0.,1.)),1.); return;
 }
 gl_FragColor=vec4(0.,0.,0.,1.);
}
`;
 const prior=c._postProcesses.find(Boolean);
 const pp=new B.PostProcess('E2 actual shadow volume 40%',shader,['pixelSize','nearZ','farZ','focusDepth','debugDepth','enabled','sunStrength','sunUV','sunColor','inverseVP','lightVP','eyePosition','shadowValid'],['depthSampler','sunShadowSampler'],1,c,B.Texture.BILINEAR_SAMPLINGMODE,e,false);
 const cpShader=shader+'Combine';
 B.Effect.ShadersStore[cpShader+'PixelShader']=`
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler,depthSampler,baseSampler;
uniform vec2 volumePixel;
uniform vec2 pixelSize;
uniform float nearZ,farZ,focusDepth,debugDepth,enabled,sunStrength;
uniform vec2 sunUV;
uniform vec3 sunColor;
float distanceAt(vec2 uv){float z=texture2D(depthSampler,clamp(uv,0.0,1.0)).r;return (2.0*nearZ*farZ)/max(.000001,farZ+nearZ-(z*2.0-1.0)*(farZ-nearZ));}
void addTap(vec2 uv,float d,float boundary,inout vec4 total,inout float w){float n=distanceAt(uv);float a=smoothstep(boundary,boundary+max(1.0,d*.035),n);total+=texture2D(baseSampler,clamp(uv,0.0,1.0))*a;w+=a;}
void main(){
 vec4 sharp=texture2D(baseSampler,vUV);
 if(enabled<0.5){gl_FragColor=sharp;return;}
 float depth=distanceAt(vUV);
 if(debugDepth>0.5&&debugDepth<1.5){gl_FragColor=vec4(vec3(clamp(depth/(focusDepth*4.0),0.0,1.0)),1.0);return;}
 float amount=smoothstep(focusDepth*1.22,focusDepth*5.0,depth);
 vec4 result=sharp;
 if(amount>=.001){
 vec2 r=pixelSize*(5.2*amount);float boundary=max(focusDepth*1.18,depth-max(18.0,depth*.19));
 vec4 total=sharp*2.0;float w=2.0;
 addTap(vUV+r*.707,depth,boundary,total,w);addTap(vUV-r*.707,depth,boundary,total,w);
 addTap(vUV+vec2(r.x,-r.y)*.707,depth,boundary,total,w);addTap(vUV+vec2(-r.x,r.y)*.707,depth,boundary,total,w);
 if(amount>.72){addTap(vUV+vec2(r.x,0.),depth,boundary,total,w);addTap(vUV-vec2(r.x,0.),depth,boundary,total,w);addTap(vUV+vec2(0.,r.y),depth,boundary,total,w);addTap(vUV-vec2(0.,r.y),depth,boundary,total,w);}
 result=mix(sharp,total/max(w,1.0),amount*.88);}
 // Upsample shadow-marched volume, rejecting taps across foreground depth edges.
 if(sunStrength>.001){
 float aspect=pixelSize.y/pixelSize.x,r=length((vUV-sunUV)*vec2(aspect,1.0));
 float sky=smoothstep(farZ*.93,farZ*.99,depth);
 float halo=sky*exp(-r*r*46.0)*.11,disc=sky*(1.-smoothstep(.015,.024,r))*1.1;
 float volume=texture2D(textureSampler,vUV).r;
 float sum=volume*2.,w=2.;
 for(int j=0;j<4;j++){
  vec2 off=vec2(j==0?-1.:j==1?1.:0.,j==2?-1.:j==3?1.:0.)*volumePixel;
  float d=distanceAt(vUV+off),ww=1.-smoothstep(max(8.,depth*.035),max(18.,depth*.12),abs(d-depth));
  sum+=texture2D(textureSampler,vUV+off).r*ww;w+=ww;
 }
 volume=sum/w*smoothstep(75.,160.,depth);
 if(debugDepth>1.5){gl_FragColor=vec4(vec3(volume),1.);return;}
 vec3 scatter=sunColor*sunStrength*(volume+halo+disc);
 result.rgb=1.-(1.-clamp(result.rgb,0.,1.))*exp(-scatter);
 }
 gl_FragColor=result;
}`;
 const blend=new B.PostProcess('E2 full-res depth DOF and bilateral volume',cpShader,['pixelSize','volumePixel','nearZ','farZ','focusDepth','debugDepth','enabled','sunStrength','sunUV','sunColor'],['depthSampler','baseSampler'],.4,c,B.Texture.BILINEAR_SAMPLINGMODE,e,false);

 const ready=new WeakSet(),failed=new WeakSet(),created=new WeakSet(),targets=[],stats={observed:0,bypassed:0,attachments:0,resizes:0,last:null};
 let focus=0,now=performance.now(),debug=false,active=true,lastFirst=null,attached=true,rays=true;const sun=s.lights.find(l=>l instanceof B.DirectionalLight);if(!sun)throw Error('actual sun light unavailable');
 const first=()=>c._postProcesses.find(Boolean);
 const ensure=w=>{
  if(!w||ready.has(w)||failed.has(w)||w.samples>1||typeof w.createDepthStencilTexture!=='function')return;
  try{if(!w.depthStencilTexture){w.createDepthStencilTexture(0,false,!!w._generateStencilBuffer,1,w._generateStencilBuffer?B.Constants.TEXTUREFORMAT_DEPTH24_STENCIL8:B.Constants.TEXTUREFORMAT_DEPTH32_FLOAT,'E2 adaptive color target depth');created.add(w)}
   if(w.depthStencilTexture?.isReady){ready.add(w);stats.attachments++;targets.push({width:w.width,height:w.height,created:created.has(w)});}
  }catch(err){failed.add(w);}
 };
 // Create attachments only AFTER the frame, so target binding is not disrupted.
 // On resize or pipeline rebuild, one source frame is intentionally sharp.
 const modeObs=s.onBeforeRenderObservable.add(()=>{const want=active&&modernWorld?.index===0&&c.mode===B.Camera.PERSPECTIVE_CAMERA;if(want&&!attached){c.attachPostProcess(pp);c.attachPostProcess(blend);attached=true;focus=0;now=performance.now()}else if(!want&&attached){c.detachPostProcess(blend);c.detachPostProcess(pp);attached=false;focus=0;stats.last={valid:false,mode:c.mode,focus:0};}});
 const obs=s.onAfterRenderObservable.add(()=>{if(!active||c.mode!==B.Camera.PERSPECTIVE_CAMERA)return;const f=first();if(f!==lastFirst){lastFirst=f;stats.resizes++;}const a=f?._textures;for(let i=0;i<(a?.length||0);i++)ensure(a.data[i]);ensure(f?.inputTexture);});
 pp.onApply=fx=>{
  const f=first(),w=f?.inputTexture,d=w?.depthStencilTexture,valid=active&&c.mode===B.Camera.PERSPECTIVE_CAMERA&&modernWorld?.index===0&&w&&ready.has(w)&&d?.isReady&&typeof fx._bindTexture==='function';
  const cp=c.position,t=c.getTarget(),dx=t.x-cp.x,dy=t.y-cp.y,dz=t.z-cp.z,L=Math.hypot(dx,dy,dz)||1,h=modernRenderer.height(player.x,player.y)+23;
  const goal=Math.max(35,((player.x-cp.x)*dx+(h-cp.y)*dy+(player.y-cp.z)*dz)/L);
  const at=performance.now(),dt=Math.min(.15,(at-now)/1000);now=at;focus=focus?focus+(goal-focus)*(1-Math.exp(-8*dt)):goal;
  if(typeof fx._bindTexture==='function')fx._bindTexture('depthSampler',valid?d:w?.texture||pp.inputTexture?.texture);
  fx.setFloat2('pixelSize',1/Math.max(1,pp.width),1/Math.max(1,pp.height));fx.setFloat('nearZ',c.minZ);fx.setFloat('farZ',c.maxZ);fx.setFloat('focusDepth',focus);fx.setFloat('debugDepth',Number(debug));fx.setFloat('enabled',valid?1:0);
  const cycle=((time%480)+480)%480,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=(a,b,x)=>{let q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)};
  const toSun=sun.direction.scale(-1).normalize(),look=c.getForwardRay().direction.normalize(),front=B.Vector3.Dot(toSun,look);
  const world=c.position.add(toSun.scale(c.maxZ*.85)),point=B.Vector3.Project(world,B.Matrix.IdentityReadOnly,c.getTransformationMatrix(),new B.Viewport(0,0,1,1));
  const sx=point.x,sy=1-point.y,edge=Math.max(-sx,sx-1,-sy,sy-1,0);
  const evening=smooth(235,277,cycle)*(1-smooth(312,352,cycle)),morning=(cycle<75?1-smooth(12,67,cycle):smooth(455,480,cycle))*.73;
  const power=valid&&rays&&(classicHUD.dayNight==='dynamic'||!classicHUD.dayNight)&&front>.05&&Number.isFinite(sx+sy)?Math.max(evening,morning)*(1-smooth(.03,.39,edge)):0;
  fx.setFloat2('sunUV',Number.isFinite(sx)?sx:0,Number.isFinite(sy)?sy:0);
  fx.setFloat3('sunColor',sun.diffuse.r,sun.diffuse.g,sun.diffuse.b);fx.setFloat('sunStrength',power);
  const gen=sun.getShadowGenerator(),map=gen?.getShadowMap(),sd=map?.depthStencilTexture||map?.renderTarget?.depthStencilTexture||map?._renderTarget?.depthStencilTexture;
  const shadowValid=!!(sd?.isReady&&gen?.usePercentageCloserFiltering&&typeof fx.setDepthStencilTexture==='function');
  if(shadowValid)fx.setDepthStencilTexture('sunShadowSampler',map);
  fx.setFloat('shadowValid',shadowValid?1:0);
  fx.setMatrix('inverseVP',c.getTransformationMatrix().clone().invert());fx.setMatrix('lightVP',gen?.getTransformMatrix()||B.Matrix.IdentityReadOnly);fx.setVector3('eyePosition',cp);
  stats.shadow={valid:shadowValid,comparison:sd?._comparisonFunction??null,texture:map?.getSize(),frustum:sun.shadowFrustumSize,pcf:gen?.usePercentageCloserFiltering};
  stats.sun={uv:[sx,sy],front,power,cycle,color:sun.diffuse.asArray(),direction:toSun.asArray()};
  if(valid)stats.observed++;else stats.bypassed++;
  stats.last={focus,goal,valid:!!valid,texture:d?[d.width,d.height]:null,mode:c.mode,near:c.minZ,far:c.maxZ};
 };

 blend.onApply=fx=>{
  const src=pp.inputTexture, f=first(),d=f?.inputTexture?.depthStencilTexture,valid=!!(stats.last?.valid&&d?.isReady&&src?.texture);
  fx._bindTexture('baseSampler',src?.texture||blend.inputTexture?.texture);
  fx._bindTexture('depthSampler',valid?d:src?.texture||blend.inputTexture?.texture);
  fx.setFloat2('pixelSize',1/Math.max(1,pp.width),1/Math.max(1,pp.height));fx.setFloat2('volumePixel',1/Math.max(1,blend.width),1/Math.max(1,blend.height));
  fx.setFloat('nearZ',c.minZ);fx.setFloat('farZ',c.maxZ);fx.setFloat('focusDepth',focus);fx.setFloat('debugDepth',Number(debug));fx.setFloat('enabled',valid?1:0);
  fx.setFloat2('sunUV',stats.sun?.uv?.[0]??0,stats.sun?.uv?.[1]??0);fx.setFloat3('sunColor',sun.diffuse.r,sun.diffuse.g,sun.diffuse.b);fx.setFloat('sunStrength',stats.sun?.power||0);
  stats.volumeSize=[blend.width,blend.height];stats.sceneSize=[pp.width,pp.height];
 };
 window.engine2ReuseDepth={info:()=>({...stats,attached,activePasses:c._postProcesses.filter(Boolean).map(q=>q.name),targets:targets.slice(),depthRendererCount:Object.keys(s._depthRenderer||{}).length,prior:prior?.name||null}),debug(v){debug=v},rays(v){rays=!!v},restore(){active=false;s.onBeforeRenderObservable.remove(modeObs);s.onAfterRenderObservable.remove(obs);if(attached){blend.dispose(c);pp.dispose(c);}else{blend.dispose();pp.dispose();}delete B.Effect.ShadersStore[key];delete B.Effect.ShadersStore[cpShader+'PixelShader']}};
 return {prior:prior?.name||null,passes:2,depthRendererCount:Object.keys(s._depthRenderer||{}).length};
}
