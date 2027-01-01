// Adapted from Codex PR229 premium-materials.mjs: the same periodic stone/wood
// relief principle, with guarded original building pigments and four atlas cells.
// No light, geometry, model-position, collision, or authority changes.
const N=128,S=N*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function materialClass(r,g,b){if(r>g*1.18&&g>b*1.55&&g>r*.61)return 3;if(b>r*1.16&&b>g*1.10)return 0;if(r>g*1.18&&r>b*1.18)return 1;return 2}
const dominant=(x,y,z)=>Math.abs(x)>=Math.abs(y)&&Math.abs(x)>=Math.abs(z)?0:Math.abs(y)>=Math.abs(z)?1:2;
const axes=[[2,1],[0,2],[0,1]];
export function planArchitectureUV(data){
 const P=data?.positions,Nrm=data?.normals,C=data?.colors,I=data?.indices,n=P?.length/3;
 if(!Number.isInteger(n)||n<=0||Nrm?.length!==P.length||C?.length!==n*4||!I?.length||I.length%3||data.uvs?.length)return {ok:false,reason:'not original vertex-pigmented model'};
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],m=new Uint8Array(n),a=new Uint8Array(n);
 for(let i=0;i<n;i++){const p=i*3,k=i*4;if(![P[p],P[p+1],P[p+2],Nrm[p],Nrm[p+1],Nrm[p+2],C[k],C[k+1],C[k+2]].every(Number.isFinite))return {ok:false,reason:'non-finite data'};for(let j=0;j<3;j++){min[j]=Math.min(min[j],P[p+j]);max[j]=Math.max(max[j],P[p+j])}a[i]=dominant(Nrm[p],Nrm[p+1],Nrm[p+2]);m[i]=materialClass(C[k],C[k+1],C[k+2]);}
 if(min.some((x,i)=>!(max[i]>x)))return {ok:false,reason:'degenerate bounding box'};
 const uvs=new Float32Array(n*2),counts=[0,0,0,0],pad=4;
 for(let i=0;i<n;i++){const [x,y]=axes[a[i]],q=i*3,t=m[i],u=(P[q+x]-min[x])/(max[x]-min[x]),v=(P[q+y]-min[y])/(max[y]-min[y]);uvs[i*2]=((t%2)*N+pad+u*(N-2*pad))/S;uvs[i*2+1]=(Math.floor(t/2)*N+pad+v*(N-2*pad))/S;}
 for(let i=0;i<I.length;i+=3){const x=I[i],y=I[i+1],z=I[i+2];if(![x,y,z].every(t=>Number.isInteger(t)&&t>=0&&t<n)||a[x]!==a[y]||a[y]!==a[z]||m[x]!==m[y]||m[y]!==m[z])return {ok:false,reason:'mixed triangle projection/material'};const du=uvs[y*2]-uvs[x*2],dv=uvs[y*2+1]-uvs[x*2+1],eu=uvs[z*2]-uvs[x*2],ev=uvs[z*2+1]-uvs[x*2+1];if(!(Math.abs(du*ev-dv*eu)>1e-12))return {ok:false,reason:'degenerate projected face'};counts[m[x]]++}
 return {ok:true,uvs,counts};
}
export function buildArchitectureAtlas(detailed=false){
 const diffuse=new Uint8Array(S*S*4),normal=new Uint8Array(diffuse.length),flatDiffuse=new Uint8Array(diffuse.length).fill(255),flatNormal=new Uint8Array(diffuse.length);
 const tau=Math.PI*2;
 const fract=x=>x-Math.floor(x),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 const seam=(v,width)=>1-smooth(0,width,Math.min(fract(v),1-fract(v)));
 const stains=(u,v)=>.5+.5*Math.sin(tau*(2*u+v)+.8*Math.sin(tau*3*v))*Math.cos(tau*(u-2*v));
 for(let i=0;i<flatNormal.length;i+=4)flatNormal.set([128,128,255,255],i);
 for(let type=0;type<4;type++){const h=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const a=x*tau/N,b=y*tau/N,grain=Math.sin(a*15+Math.cos(b*2)*2+Math.sin(a*4+b)),noise=Math.sin(a*13+b*19)*Math.cos(a*11-b*7)+.5*Math.cos(a*33+b*21);
   h[y*N+x]=type===0?.37*Math.sin(b*11+Math.sin(a*2)*.13)+.12*noise:type===1?.8*grain+.21*noise:type===2?.49*noise+.28*Math.sin(a*3+Math.sin(4*b))*Math.cos(b*7):0;
   if(detailed){const u=x/N,v=y/N;if(type===0){const row=Math.floor(v*9),offset=(row%2)*.5;const ridge=Math.sin(Math.PI*fract(u*10+offset));h[y*N+x]=.60*ridge-.45*seam(v*9,.14)-.18*seam(u*10+offset,.12)+.10*noise;}else if(type===1){const board=seam(u*7,.11),knot=Math.sin(a*8+1.8*Math.sin(b*3)+.7*Math.cos(b*7));h[y*N+x]=.42*grain+.14*knot-.48*board+.11*noise;}else if(type===2){h[y*N+x]=.33*noise+.19*Math.sin(a*4+b*3)*Math.cos(a*3-b*6)+.20*stains(u,v);}}
 }
 const at=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=((Math.floor(type/2)*N+y)*S+(type%2)*N+x)*4;
   if(type===3){diffuse.set([255,255,255,255],i);normal.set([128,128,255,255],i);continue}
   const dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1),l=Math.hypot(dx,dy,2.8);
   normal.set([Math.round(128+126*dx/l),Math.round(128+126*dy/l),Math.round(128+126*2.8/l),255],i);
   const shade=Math.round(clamp((type===0?232:type===1?230:239)+at(x,y)*(type===1?18:14),205,255));
   if(detailed){const u=x/N,v=y/N,weather=stains(u,v),joint=type===0?Math.max(seam(v*9,.12),seam(u*10+(Math.floor(v*9)%2)*.5,.09)):type===1?seam(u*7,.08):0,patina=weather*(type===2?15:9);const base=clamp(shade-joint*24-patina,180,255);const tint=type===0?[.98,1,1.015]:type===1?[1.025,1,.96]:[1.012,1,.97];diffuse.set([...tint.map(c=>Math.round(clamp(base*c,0,255))),255],i);}else diffuse.set([shade,shade,shade,255],i);
 }
 }
 return {size:S,diffuse,normal,flatDiffuse,flatNormal};
}
export function createArchitectureSurface(B,scene,original,{detailed=false}={}){
 const atlas=buildArchitectureAtlas(detailed),make=(data,name,gamma)=>{const t=B.RawTexture.CreateRGBATexture(data,atlas.size,atlas.size,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.name=name;t.gammaSpace=gamma;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;return t};
 const diffuse=make(atlas.diffuse,'Premium architecture original-pigment detail',true),normal=make(atlas.normal,'Premium architecture PR229 relief',false);normal.level=detailed?.62:.45;
 const material=original.clone('Premium architecture / ceramic lacquer plaster');material.diffuseTexture=diffuse;material.bumpTexture=normal;let active=true;
 return {material,textures:[diffuse,normal],toggle(on){active=on===true;diffuse.update(active?atlas.diffuse:atlas.flatDiffuse);normal.update(active?atlas.normal:atlas.flatNormal);return active},inspect:()=>({active,detailed,textureBytes:atlas.diffuse.length+atlas.normal.length,estimatedMipBytes:Math.ceil((atlas.diffuse.length+atlas.normal.length)*4/3),atlas:atlas.size,materials:1})};
}

// Babylon VertexData owns a bound enumerable _applyTo closure. Do not clone
// VertexData with Object.assign: the copied closure applies the old instance.
export function applyArchitectureUV(B,mesh,plan){
 if(!plan?.ok||plan.uvs.length!==mesh.getTotalVertices()*2)throw Error('invalid architecture UV projection');
 mesh.setVerticesData(B.VertexBuffer.UVKind,plan.uvs,false,2);
 const actual=mesh.getVerticesData(B.VertexBuffer.UVKind);
 if(!actual||actual.length!==plan.uvs.length||actual.some((v,i)=>v!==plan.uvs[i]))throw Error('actual architecture UV upload mismatch');
 return actual.length;
}
