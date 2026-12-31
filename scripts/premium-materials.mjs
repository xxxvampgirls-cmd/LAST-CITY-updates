// Studio opt-in. Owns its scene, never touches the published material cache.
export function premiumMaterials(B,scene){
 const V=B.Vector3,C=B.Color3,N=128,tiles=new Map(),shared=new Map()
 const faces=[]
 for(let side=0;side<6;side++){
   const data=new Uint8Array(32*32*4)
   for(let y=0;y<32;y++)for(let x=0;x<32;x++){
     const u=(x+.5)/16-1,v=(y+.5)/16-1
     const d=[[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]][side]
     const h=d[1]/Math.hypot(...d),horizon=Math.exp(-Math.abs(h)*6)
     const soft=Math.pow(Math.max(0,(d[0]*.53+d[1]*.68-d[2]*.50)/Math.hypot(...d)),18)
     const rgb=h>0?[65,100,159]:[36,32,42]
     for(let k=0;k<3;k++)data[(y*32+x)*4+k]=Math.min(255,rgb[k]+horizon*54+soft*[220,175,112][k])
     data[(y*32+x)*4+3]=255
   }
   faces.push(data)
 }
 const env=new B.RawCubeTexture(scene,faces,32,B.Engine.TEXTUREFORMAT_RGBA,B.Engine.TEXTURETYPE_UNSIGNED_BYTE,true,false,B.Texture.TRILINEAR_SAMPLINGMODE)
 env.gammaSpace=true;env.name='Sakura sky reflections'
 scene.environmentTexture=env
 function tile(kind){
   if(tiles.has(kind))return tiles.get(kind)
   const h=new Float32Array(N*N),normal=new Uint8Array(N*N*4),orm=new Uint8Array(N*N*4)
   const tau=Math.PI*2
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const a=x*tau/N,b=y*tau/N
     const grain=Math.sin(a*15+Math.cos(b*2)*2+Math.sin(a*4+b))
     const noise=Math.sin(a*13+b*19)*Math.cos(a*11-b*7)+.5*Math.cos(a*33+b*21)
     h[y*N+x]=kind==='water'?.52*Math.sin(3*a+7*b+Math.sin(2*b))+.18*Math.cos(11*a-5*b):
       kind==='stone'?.49*noise+.68*Math.sin(a*3+Math.sin(4*b))*Math.cos(b*7):
       kind==='wood'?.8*grain+.21*noise:kind==='leaf'?.22*noise+.34*Math.sin(a*8+Math.cos(b)):.12*noise
   }
   const at=(x,y)=>h[((y+N)%N)*N+(x+N)%N]
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const q=(y*N+x)*4,dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1),l=Math.hypot(dx,dy,2.8)
     normal.set([128+126*dx/l,128+126*dy/l,128+126*2.8/l,255],q)
     orm.set([255,Math.min(255,208+at(x,y)*26),255,255],q)
   }
   function raw(data,label){
     const t=B.RawTexture.CreateRGBATexture(data,N,N,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE)
     t.name=kind+' '+label;t.gammaSpace=false;t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE
     return t
   }
   const t={normal:raw(normal,'relief'),orm:raw(orm,'roughness')}
   tiles.set(kind,t)
   return t
 }
 const baked=new WeakMap()
 function patina(mesh,p,n,kind){
   if(baked.has(mesh))return
   const source=mesh.getVerticesData('color'),stride=source.length/(p.length/3)
   if(![3,4].includes(stride))throw Error('color stride')
   const color=new Float32Array(source)
   let lo=Infinity,hi=-Infinity
   for(let i=1;i<p.length;i+=3){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i])}
   let changed=0
   for(let i=0,j=0;i<p.length;i+=3,j+=stride){
     const x=p[i],y=p[i+1],z=p[i+2],h=(y-lo)/Math.max(.001,hi-lo)
     // Continuous in object space across split face corners. Keep baked AO and alpha.
     const noise=Math.sin(2.3*x+1.6*z)*Math.cos(3.7*z-.7*x)+.35*Math.sin(8*x+6*z)
     const foot=Math.max(0,1-h/(.145+.03*noise))**2
     const up=Math.max(0,n[i+1]),vein=Math.sin(12*y+noise*1.6+1.4*x)
     const moss=kind==='stone'?Math.max(0,noise*.42+.35)*up*.21:0
     const tone=kind==='water'?.94+.05*vein:kind==='ruin'?.88-.31*foot+.09*noise:
       kind==='leaf'?.77+.21*h+.05*noise:
       kind==='wood'?1-.31*foot+.027*noise: .88+.1*up+.052*vein-.18*foot
     color[j]*=tone-moss
     color[j+1]*=tone+.035*foot
     color[j+2]*=tone-.6*moss+.045*foot
     if(color[j]!==source[j]||color[j+1]!==source[j+1]||color[j+2]!==source[j+2])changed++
   }
   if(!color.every(Number.isFinite))throw Error('invalid patina')
   mesh.setVerticesData('color',color,false,stride)
   baked.set(mesh,changed)
 }
 function prepare(mesh,kind){
   if(!mesh.getTotalVertices()||!mesh.material)return
   if(kind==='hero'||kind==='robot'){
     const m=mesh.material
     if(m.getClassName()!=='PBRMaterial'||/Retro LED/.test(m.name))return
     if(/lacquer|brass|silver|main/i.test(m.name)){
       m.clearCoat.isEnabled=true;m.clearCoat.intensity=.32;m.clearCoat.roughness=.26
     }
     if(!m.metallicTexture){
       m.metallic=/black/i.test(m.name)?.28:.43;m.roughness=.44
     }
     return
   }
   const p=mesh.getVerticesData('position'),n=mesh.getVerticesData('normal')
   if(!p||!n||!mesh.isVerticesDataPresent('color'))throw Error('unsupported world mesh '+mesh.name)
   // Coherent object-space curvature. Duplicate seam positions move identically.
   if(!baked.has(mesh)&&(kind==='ruin'||(kind==='stone'&&/Crag|Peak/i.test(mesh.name)))){
     const min=mesh.getBoundingInfo().boundingBox.minimum.y
     const size=mesh.getBoundingInfo().boundingBox.maximum.y-min
     if(!(size>0))throw Error('flat geometry '+mesh.name)
     for(let i=0;i<p.length;i+=3){
       const x=p[i]/size,y=(p[i+1]-min)/size,z=p[i+2]/size
       const weight=kind==='stone'?y:.34*y*y
       p[i]+=size*weight*(.127*Math.sin(3*y+2*z)+.037*Math.sin(7*z+4*x))
       p[i+2]+=size*weight*(.078*Math.sin(5*y-2*x)+.024*Math.sin(9*x-z))
       p[i+1]+=size*weight*(1-y)*.11*Math.sin(6*x+4*z)
     }
     if(!p.every(Number.isFinite))throw Error('invalid silhouette')
     B.VertexData.ComputeNormals(p,mesh.getIndices(),n)
     mesh.setVerticesData('position',p)
     mesh.setVerticesData('normal',n)
     mesh.refreshBoundingInfo()
   }
   if(kind==='water'&&!/_flow/.test(mesh.name))kind='stone'
   patina(mesh,p,n,kind)
   // Factory output splits face corners. Use one projection per triangle.
   const uv=new Float32Array(2*p.length/3)
   for(let i=0,j=0;i<p.length;i+=3){
     const x=Math.abs(n[i]),y=Math.abs(n[i+1]),z=Math.abs(n[i+2])
     uv[j++]=(x>y&&x>z?p[i+2]:p[i])*.96
     uv[j++]=(y>x&&y>z?p[i+2]:p[i+1])*.96
   }
   mesh.setVerticesData('uv',uv)
   if(!shared.has(kind)){
     const t=tile(kind),m=new B.PBRMaterial('Studio '+kind,scene)
     m.backFaceCulling=false;m.twoSidedLighting=true
     m.metallic=kind==='wood'?.12:.025;m.roughness=kind==='leaf'?.84:kind==='wood'?.67:.91
     t.normal.level=kind==='wood'?.37:.57;m.bumpTexture=t.normal;m.metallicTexture=t.orm
     m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true
     m.useMetallnessFromMetallicTextureBlue=true
     if(kind==='water'){
       m.roughness=.26;m.metallic=0;t.normal.level=.32
       scene.onBeforeRenderObservable.add(()=>{
         const dt=Math.min(100,scene.getEngine().getDeltaTime())*.001
         t.normal.uOffset=(t.normal.uOffset+.041*dt)%1
         t.normal.vOffset=(t.normal.vOffset+.17*dt)%1
       })
     }
     shared.set(kind,m)
   }
   mesh.material=shared.get(kind)
 }
 const hemi=new B.HemisphericLight('sky',V.Up(),scene)
 const sun=new B.DirectionalLight('sun',new V(.3,-1,.4),scene)
 const lamp=new B.PointLight('lantern',new V(1.4,1.48,-.6),scene)
 lamp.diffuse=new C(1,.49,.17);lamp.specular=new C(1,.74,.42)
 lamp.range=5.8;lamp.falloffType=B.Light.FALLOFF_GLTF
 const magic=new B.PointLight('ability-light',new V(-.8,.95,-.5),scene)
 magic.diffuse=new C(.08,.75,1);magic.range=3.6;magic.falloffType=B.Light.FALLOFF_GLTF
 scene.fogMode=B.Scene.FOGMODE_EXP2
 function light(s,burst=0){
   hemi.diffuse.copyFromFloats(...s.hemiColor);hemi.groundColor.copyFromFloats(...s.ground)
   hemi.intensity=s.hemiIntensity*.86
   sun.diffuse.copyFromFloats(...s.sunColor);sun.direction.copyFromFloats(...s.sunDirection).normalize()
   sun.intensity=s.sunIntensity*2.2
   sun.position.copyFrom(sun.direction).scaleInPlace(-12)
   lamp.intensity=s.lamp*13.5;magic.intensity=burst*4.2
   scene.environmentIntensity=1.22-.81*s.lamp
   scene.fogDensity=.038+.022*s.lamp
   scene.fogColor.copyFromFloats(...s.sky).scaleInPlace(1-.23*s.lamp)
   scene.clearColor.copyFromFloats(...s.sky,1)
 }
 return {sun,changed:m=>baked.get(m)||0,stone:()=>tile('stone').normal.clone(),prepare,light,magic,lamp,stats:()=>({shared:shared.size,generatedBytesWithMips:Math.ceil((tiles.size*2*N*N*4+6*32*32*4)*4/3)})}
}
