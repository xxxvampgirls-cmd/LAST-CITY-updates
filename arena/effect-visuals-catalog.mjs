// LAST CITY original preview VFX. Y-up procedural soft-edge geometry, one
// shared unlit blend material and bounded thin-instance buffers. No textures,
// dynamic lights, postprocess, timers, collision, game state or asset fetch.
const TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=Number.isFinite;
const KINDS=new Set(['impact','trail','zone','wave','shield','dash','slow','heal','respawn']);
const PALETTE=[[.22,.92,.86],[1,.28,.22],[.94,.69,.37],[.46,.98,.29],[.50,.83,1]];
const hash=(seed,i)=>{let a=Math.imul((seed|0)^Math.imul(i+1,1597334677),2246822519);a=Math.imul(a^(a>>>13),3266489917);return ((a^(a>>>16))>>>0)/4294967296};
function geometry(build){
 const positions=[],colors=[],indices=[],normals=[];
 const add=(x,y,z,a,shade=1)=>{const i=positions.length/3;positions.push(x,y,z);colors.push(shade,shade,shade,a);normals.push(0,1,0);return i;};
 const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
 // Gradient annulus: true feathered border; no alpha texture.
 const band=(inner,outer,arc=TAU,offset=0,n=32,y=0,alpha=1)=>{
  const start=positions.length/3,rad=[inner,inner+(outer-inner)*.32,inner+(outer-inner)*.68,outer],opacity=[0,alpha,alpha*.94,0];
  for(let i=0;i<=n;i++){const ang=offset+arc*i/n,edge=arc<TAU?Math.sin(Math.PI*i/n)**.38:1;for(let k=0;k<4;k++)add(Math.sin(ang)*rad[k],y,Math.cos(ang)*rad[k],opacity[k]*edge);}
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){const a=start+i*4+j;quad(a,a+4,a+5,a+1);}
 };
 const disc=(radius,alpha,n=32)=>{const i0=add(0,0,0,alpha);let start=positions.length/3;for(let i=0;i<=n;i++){let a=TAU*i/n;add(Math.sin(a)*radius,0,Math.cos(a)*radius,0)}for(let i=0;i<n;i++)indices.push(i0,start+i,start+i+1);};
 // Two intersecting tapered sheets, legible from overhead and low camera.
 const streak=(petal=false)=>{for(let plane=0;plane<2;plane++){const i=positions.length/3;
  const pt=(u,z,a)=>plane===0?add(u,0,z,a):add(0,u,z,a);
  const q=petal?.34:.12;pt(0,-1,0);pt(-q,-.15,0);pt(0,-.15,1);pt(q,-.15,0);pt(0,1,0);
  indices.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
 }};
 const dome=()=>{const n=24,m=8,base=positions.length/3;
  for(let j=0;j<=m;j++){const theta=.015+(Math.PI/2-.015)*j/m;for(let i=0;i<=n;i++){const a=TAU*i/n;const y=Math.cos(theta),r=Math.sin(theta);const stripe=(i%6===0?.14:.035),rim=j===m-1?.19:0;add(Math.sin(a)*r,y,Math.cos(a)*r,clamp(stripe+rim,0,.3),.8);}}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=base+j*(n+1)+i;quad(a,a+n+1,a+n+2,a+1)}
 };
 build({band,disc,streak,dome});return {positions,colors,indices,normals};
}
const FORMS={
 ring:geometry(g=>g.band(.76,1)),
 zone:geometry(g=>{g.disc(.86,.17);g.band(.88,1,TAU,0,40,.012,.94);g.band(.7,.75,TAU,0,28,.016,.38);}),
 arc:geometry(g=>{g.band(.68,1,Math.PI*.78,-Math.PI*.39,24);g.band(.48,.62,Math.PI*.54,-Math.PI*.27,18,.016,.48);}),
 streak:geometry(g=>g.streak()),
 petal:geometry(g=>g.streak(true)),
 dome:geometry(g=>{g.dome();g.band(.92,1,TAU,0,32,.017,.65);})
};
// A heal is an upward restorative brushstroke, not a protective perimeter.
// Two feathered vertical cross-sheets and a small raised crescent reuse the
// existing pool; the actual positive heal cue remains the only lifetime.
export function emitLiveHealAccent(put,x,y,z,a,team,p){
 const t=1-p,fade=Math.min(1,t*4),rise=6+44*p,az=a+p*Math.PI*.8;
 const dx=Math.cos(az)*12,dz=Math.sin(az)*12;
 put('streak',x+dx,y+rise+8,z+dz,5,5,12+5*t,az,team,.90*fade,.58,-Math.PI/2);
 put('streak',x-dx,y+rise+2,z-dz,4,4,10+4*t,az+Math.PI/2,team,.68*fade,.40,-Math.PI/2);
 const r=13-4*p;
 put('arc',x,y+rise+3,z,r,1,r,az+Math.PI,team,.42*fade,.38);
}
// Existing shared short streak geometry follows the slowed actor's feet.
// A cold accent is a status cue, not an attack range/targeting circle.
export function emitLiveSlowAccent(put,x,y,z,a,p){
 const fade=Math.max(.04,Math.min(1,(1-p)*4)),dx=Math.cos(a)*10,dz=Math.sin(a)*10;
 put('streak',x+dx,y+5,z+dz,4.2,4.2,12,a+Math.PI/2,4,.72*fade,.42);
 put('streak',x-dx,y+7,z-dz,3.2,3.2,10,a+Math.PI/2,4,.52*fade,.25);
}
export function createEffectVisuals(B,scene,{maxEffects=48,maxParticles=256,allyTeam=0,unitScale=1}={}){
 if(!B?.Mesh||!B?.VertexData||!B?.ShaderMaterial)throw Error('Babylon mesh/shader API required');
 if(!finite(unitScale)||unitScale<=0||unitScale>1000||unitScale<.001||![0,1].includes(allyTeam)||!Number.isInteger(maxEffects)||maxEffects<1||maxEffects>128||!Number.isInteger(maxParticles)||maxParticles<0||maxParticles>1024)throw Error('invalid visual budgets');
 const cap=maxEffects*4+maxParticles,slots={};
 // Straight-alpha unlit output. StandardMaterial with all lights disabled,
 // black emissive and black ambient multiplied its vertex tint by zero.
 // The Babylon 9.39 ShaderMaterial binds INSTANCES, THIN_INSTANCES,
 // INSTANCESCOLOR from real mesh buffers automatically. Built-in transform
 // includes preserve engine thin/non-thin world handling.
 const material=new B.ShaderMaterial('LAST CITY / VFX sakura unlit',scene,{
   vertexSource:`precision highp float;
attribute vec3 position;
attribute vec4 color;
uniform mat4 viewProjection;
#include<instancesDeclaration>
varying vec4 vTint;
void main(){
 #include<instancesVertex>
 vTint=color;
 #ifdef INSTANCESCOLOR
 vTint*=instanceColor;
 #endif
 gl_Position=viewProjection*finalWorld*vec4(position,1.0);
}`,
   fragmentSource:`precision highp float;
varying vec4 vTint;
void main(){
 gl_FragColor=vec4(clamp(vTint.rgb,0.0,1.0),clamp(vTint.a,0.0,1.0));
}`
 },{attributes:['position','color'],uniforms:['world','viewProjection'],needAlphaBlending:true,needAlphaTesting:false});
 material.backFaceCulling=false;material.alpha=1;material.disableDepthWrite=true;material.disableDepthTest=false;material.transparencyMode=B.Material?.MATERIAL_ALPHABLEND??2;material.alphaMode=B.Engine?.ALPHA_COMBINE??2;
 for(const [name,data] of Object.entries(FORMS)){
  const mesh=new B.Mesh('LAST CITY / VFX /'+name,scene),d=new B.VertexData();
  // own per-mesh arrays, Babylon never sees the immutable source arrays.
  d.positions=data.positions.slice();d.indices=data.indices.slice();d.colors=data.colors.slice();d.normals=data.normals.slice();d.applyToMesh(mesh);
  mesh.material=material;mesh.isPickable=false;mesh.receiveShadows=false;mesh.useVertexColors=true;mesh.hasVertexAlpha=true;mesh.alwaysSelectAsActiveMesh=true;
  const matrices=new Float32Array(cap*16),colors=new Float32Array(cap*4);
  mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceSetBuffer('color',colors,4,false);
  mesh.thinInstanceCount=0;mesh.freezeWorldMatrix();mesh.setEnabled(false);
  slots[name]={mesh,matrices,colors,count:0,triangles:data.indices.length/3};
 }
 const pool=Object.values(slots);
 let disposed=false,effects=0,particles=0,telegraphs=0,draws=0,instances=0,triangles=0;
 function put(name,x,y,z,sx,sy,sz,yaw,team,alpha,highlight=0,pitch=0){
  const q=slots[name];if(q.count>=cap||alpha<=.002||sx<=0||sy<=0||sz<=0)return false;
  const o=q.count*16,c=Math.cos(yaw),s=Math.sin(yaw),m=q.matrices;
  x*=unitScale;y*=unitScale;z*=unitScale;sx*=unitScale;sy*=unitScale;sz*=unitScale;
  // Column-major Y-axis rotation & positive scale. No Matrix/Vector allocation.
  m[o]=c*sx;m[o+1]=0;m[o+2]=-s*sx;m[o+3]=0;m[o+4]=0;m[o+5]=sy;m[o+6]=0;m[o+7]=0;m[o+8]=s*sz;m[o+9]=0;m[o+10]=c*sz;m[o+11]=0;m[o+12]=x;m[o+13]=y;m[o+14]=z;m[o+15]=1;
  if(pitch!==0){const cp=Math.cos(pitch),sp=Math.sin(pitch);
   m[o+4]=s*sp*sy;m[o+5]=cp*sy;m[o+6]=c*sp*sy;
   m[o+8]=s*cp*sz;m[o+9]=-sp*sz;m[o+10]=c*cp*sz;
  }
  const col=PALETTE[team===4?4:team===3?3:team===allyTeam?0:team===0||team===1?1:2],j=q.count*4;
  for(let k=0;k<3;k++)q.colors[j+k]=col[k]+(1-col[k])*highlight;
  q.colors[j+3]=clamp(alpha,0,1);q.count++;return true;
 }
 function update(snapshot,cameraPosition){
  if(disposed)return false;
  effects=particles=telegraphs=draws=instances=triangles=0;
  for(const q of pool)q.count=0;
  const list=Array.isArray(snapshot?.effects)?snapshot.effects:[],eye=Array.isArray(cameraPosition)?cameraPosition:cameraPosition?[cameraPosition.x,cameraPosition.y,cameraPosition.z]:null;
  for(const e of list){
   if(effects>=maxEffects)break;
   if(!e||!KINDS.has(e.kind)||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(finite)||![e.age,e.duration,e.progress,e.rotation].every(finite)||e.duration<=0||e.age<0||e.age>=e.duration||e.progress>=1||e.progress<0)continue;
   effects++;const x=e.position[0]/unitScale,y=e.position[1]/unitScale,z=e.position[2]/unitScale,p=clamp(e.progress,0,1),a=e.rotation,team=e.team,seed=finite(e.seed)?e.seed:0,t=1-p;
   const ground=y+.9,flicker=.91+.09*Math.sin((p*5+hash(seed,4))*TAU),fade=clamp(t*4,0,1);
   // Ground radius is artistic preview sizing, not ability targeting radius.
   // Stable telegraphs keep the visible outline through active lifetime.
   switch(e.kind){
    case 'impact':
      // Terrain-following solar mark uses the existing prewarmed streak
      // slot. Affine vertical basis maps the real source footprint;
      // no new geometry/material/texture, particles or shader variant.
      if(e.variant==='solar-ground-trace'){
       const rows=e.samples;
       if(!Array.isArray(rows)||rows.length<1||rows.length>8||!rows.every(q=>Array.isArray(q)&&q.length===13&&q.every(finite)&&q[3]>0&&q[4]>0&&q[5]>0&&q[7]>.003&&q[7]<=1&&q.slice(8,11).every(v=>v>=0&&v<=1)&&Math.hypot(q[11]/q[3],q[12]/q[5])<=.95))break;
       for(const s of rows){const q=slots.streak,o=q.count*16,j=q.count*4;
        if(put('streak',s[0]/unitScale,s[1]/unitScale,s[2]/unitScale,s[3]/unitScale,s[4]/unitScale,s[5]/unitScale,s[6],2,s[7])){
         q.matrices[o+1]=s[11];q.matrices[o+9]=s[12];q.colors[j]=s[8];q.colors[j+1]=s[9];q.colors[j+2]=s[10];
        }
       }
       break;
      }
      if(e.variant==='classic-normal-impact'&&finite(e.reach)&&e.reach>0){
       // Existing contact point and lifetime; radius never beyond authored
       // reach, no damage/crit inference or extra decorative particles.
       const R=e.reach/unitScale,r=R*(.32+.68*p),a0=.08+.72*t;
       put('ring',x,ground,z,r,1,r,a,team,a0,.42);
       put('streak',x,y+19,z,R*.55,1,R*.72,a,team,.08+.8*t,.66);
       put('streak',x,y+19,z,R*.35,1,R*.5,a+Math.PI/2,team,.06+.51*t,.32);
       break;
      }
      put('ring',x,ground,z,8+28*p,1,8+28*p,a,team,.8*t,.5);
      put('streak',x,y+6+7*p,z,9*t+2,1,19*t+5,a,team,.9*t,.62);
      put('streak',x,y+7,z,6*t+2,1,14*t+3,a+Math.PI/2,team,.63*t,.35);break;
    case 'trail':
      // Match pilot: exact legacy projectile sample positions/radii. No extra
      // particles or second clock, only replace original sphere visuals.
      if(e.variant==='classic-bolt-samples'){
        const a=e.samples;
        if(!Array.isArray(a)||a.length!==5||!a.every(q=>Array.isArray(q)&&q.length===4&&q.every(finite)&&q[3]>0))break;
        for(let j=0;j<5;j++){const q=a[j],r=q[3]/unitScale;
          put('petal',q[0]/unitScale,q[1]/unitScale,q[2]/unitScale,r*2.8,r*2.8,r,e.rotation,team,.9-j*.1,.36-j*.06);
        }
        break;
      }
      for(let j=0;j<3;j++){const d=(j+.5)*12*(.8+p);put('streak',x-Math.sin(a)*d,y+3-j*.6,z-Math.cos(a)*d,6-j,1,20+6*j,a,team,t*(.66-j*.16),.32);}break;
    case 'zone':
      telegraphs++;put('zone',x,ground,z,38,1,38,a,team,.67+.12*flicker,.09);
      put('arc',x,ground+.24,z,43,1,43,a+p*TAU,team,.57+.18*flicker,.38);
      break;
    case 'wave':
      telegraphs++;put('arc',x,ground,z,15+48*p,1,15+48*p,a,team,.22+.58*fade,.33);
      put('arc',x,ground+1.1,z,13+43*p,1,13+43*p,a,team,.12+.26*fade,.58);break;
    case 'shield':
      if(e.variant==='classic-live-shield'){
       // Existing dome/ring/arc batches: clear rim with a restrained moving
       // band, through real shield lifetime, no separate emitter or pass.
       telegraphs++;put('dome',x,y+1,z,27,58,27,a,team,.62+.20*flicker,.34);
       put('ring',x,ground,z,29,1,29,a,team,.74,.43);
       put('arc',x,y+24+3*Math.sin(p*TAU),z,25,1,25,a+p*TAU,team,.62,.48);break;
      }
      telegraphs++;put('dome',x,y+1,z,26,45,26,a,team,(.55+.22*flicker),.18);
      put('ring',x,ground,z,28,1,28,a,team,.67,.22);
      put('arc',x,y+19+3*Math.sin(p*TAU),z,24,1,24,a+p*TAU,team,.48,.3);break;
    case 'dash':
      if(e.variant==='classic-dash-samples'){
       const q=e.samples;
       if(!Array.isArray(q)||q.length!==3||!q.every(s=>Array.isArray(s)&&s.length===4&&s.every(finite)&&s[3]>0))break;
       // Existing dash visual centers and axial lengths, no collision or
       // inferred motion direction. Three feathered streaks, no particles.
       for(let j=0;j<3;j++){const s=q[j],r=s[3]/unitScale;
        put('streak',s[0]/unitScale,s[1]/unitScale,s[2]/unitScale,7.2/unitScale,7.2/unitScale,r,a,team,.22+.66*t,j===1?.58:.24);
       }
       break;
      }
      put('streak',x-Math.sin(a)*17*p,y+9,z-Math.cos(a)*17*p,16*t+5,1,42*t+9,a,team,.83*fade,.48);
      put('arc',x,ground,z,18+16*p,1,18+16*p,a+Math.PI,team,.6*fade,.2);break;
    case 'heal':
      if(e.variant==='classic-live-heal')emitLiveHealAccent(put,x,y,z,a,team,p);
      break;
    case 'slow':
      if(e.variant==='classic-live-slow'){emitLiveSlowAccent(put,x,y,z,a,p);break;}
      telegraphs++;put('zone',x,ground,z,25,1,25,a,team,.46+.12*flicker,.16);
      put('arc',x,ground+.4,z,32,1,32,a-p*TAU,team,.62,.31);
      put('arc',x,ground+.5,z,32,1,32,a-p*TAU+Math.PI,team,.62,.31);break;
    case 'respawn': {
      if(e.variant==='classic-respawn'&&finite(e.reach)&&e.reach>0){
       telegraphs++;
       const r=e.reach/unitScale*(.85-.25*p);
       put('ring',x,ground,z,r,1,r,a,team,.20+.56*fade,.43);
       put('arc',x,y+5+18*t,z,r*.72,1,r*.72,a+p*TAU,team,.15+.5*fade,.42);
       put('arc',x,y+9+20*t,z,r*.72,1,r*.72,a+p*TAU+Math.PI,team,.12+.32*fade,.25);
       break;
      }
      telegraphs++;const death=e.variant==='death',r=death?17+18*p:34-10*p;
      put('ring',x,ground,z,r,1,r,a,team,.2+.56*fade,.46);
      put('arc',x,y+6+(death?28*p:26*t),z,r*.7,1,r*.7,a+p*TAU,team,.65*fade,.47);
      put('arc',x,y+10+(death?22*p:20*t),z,r*.72,1,r*.72,a+p*TAU+Math.PI,team,.44*fade,.25);break;
    }
   }
   // Camera distance reduces only decorative particles (never telegraph).
   const far=eye?.length===3&&eye.every(finite)&&Math.hypot(x-eye[0]/unitScale,y-eye[1]/unitScale,z-eye[2]/unitScale)>850;
   const n=Math.min(maxParticles-particles,Math.max(0,Math.floor(finite(e.particleBudget)?e.particleBudget:0)),far?2:16);
   for(let j=0;j<n;j++){
    const ang=TAU*hash(seed,j*4),r0=hash(seed,j*4+1),dr=hash(seed,j*4+2),sz=1.5+3.2*hash(seed,j*4+3);
    let r=8+28*r0*p,yy=y+5+(8+25*dr)*Math.sin(Math.PI*p);
    if(e.kind==='zone'||e.kind==='slow'||e.kind==='shield'){r=18+14*r0;yy=y+1+(e.kind==='shield'?37:9)*dr+5*Math.sin(p*TAU+ang);}
    if(e.kind==='respawn'){r=(e.variant==='death'?8+26*p:22*t+3)*r0;yy=y+5+34*(e.variant==='death'?p:t)*dr;}
    if(put('petal',x+Math.sin(ang)*r,yy,z+Math.cos(ang)*r,sz,1,sz*(1.1+dr),ang+p*4,team,.65*t,.25+.45*dr))particles++;
   }
  }
  for(const q of pool){q.mesh.thinInstanceCount=q.count;q.mesh.setEnabled(q.count>0);if(q.count){q.mesh.thinInstanceBufferUpdated('matrix');q.mesh.thinInstanceBufferUpdated('color');draws++;instances+=q.count;triangles+=q.count*q.triangles;}}
  return true;
 }
 async function prepareCatalog(){
  if(disposed)return false;
  for(const key of ['petal','ring','arc','streak']){
   const q=slots[key],mesh=q.mesh;mesh.setEnabled(true);mesh.thinInstanceCount=1;
   try{await material.forceCompilationAsync(mesh,{useInstances:true})}
   catch{return false}
   finally{mesh.thinInstanceCount=0;mesh.setEnabled(false)}
  }
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;for(const q of pool)q.mesh.dispose();material.dispose();}
 return {update,dispose,prepareCatalog,info:()=>({effects,particles,telegraphs,drawBatches:draws,instances,triangles,maxEffects,maxParticles,allyTeam,unitScale,geometryMeshes:Object.keys(slots).length,materials:1,bufferBytes:Object.keys(slots).length*cap*20*4,disposed})};
}
