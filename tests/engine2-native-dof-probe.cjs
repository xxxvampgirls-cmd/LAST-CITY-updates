// Private ENGINE 2.0 spike. Evaluate genuine hardware depth-based distance blur,
// never a CSS filter over HUD. Keep near 3D combat sharp by a far-only CoC ramp.
module.exports=async function nativeDOF(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,camera=s.activeCamera;
 if(modernWorld?.index!==0||camera.mode!==B.Camera.PERSPECTIVE_CAMERA)throw Error('perspective Sakura only');
 const manager=s.postProcessRenderPipelineManager;
 const p=manager.supportedPipelines.find(q=>q instanceof B.DefaultRenderingPipeline);
 if(!p||!p.depthOfField)throw Error('native existing cinematic pipeline unavailable');
 const name='circleOfConfusionPixelShader',shader=B.Effect.ShadersStore[name];
 const pattern=/float coc\s*=\s*abs\s*\(\s*cocPrecalculation\s*\*\s*\(\s*\(\s*focusDistance\s*-\s*pixelDistance\s*\)\s*\/\s*pixelDistance\s*\)\s*\);/;
 if(!shader||!pattern.test(shader))throw Error('existing CoC shader not matched; do not blindly patch');
 const farOnly='float coc = smoothstep(0.0, 0.86, max(0.0, (pixelDistance - focusDistance * 1.25) / max(pixelDistance, 1.0))) * clamp(cocPrecalculation, 0.0, 0.70);';
 const was={enabled:p.depthOfFieldEnabled,blur:p.depthOfFieldBlurLevel,focus:p.depthOfField.focusDistance,focal:p.depthOfField.focalLength,lens:p.depthOfField.lensSize,fstop:p.depthOfField.fStop};
 const hadDepth=!!s._depthRenderer&&Object.keys(s._depthRenderer).length>0;
 B.Effect.ShadersStore[name]=shader.replace(pattern,farOnly);
 p.depthOfFieldBlurLevel=B.DepthOfFieldEffectBlurLevel.Low;
 p.depthOfFieldEnabled=true;
 let focus=0,now=performance.now();
 const update=(immediate=false)=>{
  const cp=camera.position,t=camera.getTarget(),dx=t.x-cp.x,dy=t.y-cp.y,dz=t.z-cp.z,n=Math.hypot(dx,dy,dz)||1;
  const h=modernRenderer.height(player.x,player.y)+23;
  const target=Math.max(35,((player.x-cp.x)*dx+(h-cp.y)*dy+(player.y-cp.z)*dz)/n)*1000;
  let at=performance.now(),dt=Math.min(.15,(at-now)/1000);now=at;focus=immediate||!focus?target:focus+(target-focus)*(1-Math.exp(-8*dt));
  const dof=p.depthOfField;
  dof.focusDistance=focus;dof.focalLength=1200;dof.fStop=2.8;dof.lensSize=.62*Math.max(1,focus-dof.focalLength)*dof.fStop/dof.focalLength;
  return {focusWorld:focus/1000,targetWorld:target/1000,lensSize:dof.lensSize,focalLength:dof.focalLength,fStop:dof.fStop};
 };
 const info=update(true),obs=s.onBeforeRenderObservable.add(()=>update());
 window.engine2DOF={info,update,restore(){s.onBeforeRenderObservable.remove(obs);p.depthOfFieldEnabled=was.enabled;p.depthOfFieldBlurLevel=was.blur;p.depthOfField.focusDistance=was.focus;p.depthOfField.focalLength=was.focal;p.depthOfField.lensSize=was.lens;p.depthOfField.fStop=was.fstop;B.Effect.ShadersStore[name]=shader;if(!hadDepth&&s._depthRenderer?.[camera.id]){s.disableDepthRenderer(camera)}}};
 return {pipeline:p.name,level:p.depthOfFieldBlurLevel,enabled:p.depthOfFieldEnabled,farOnly:true,info,depthRenderers:Object.keys(s._depthRenderer||{}),nativeSupport:p.depthOfField.isSupported};
}
