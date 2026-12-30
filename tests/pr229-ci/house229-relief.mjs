// Narrow PR229 stone-relief adaptation; no new scene lights, PBR or global material.
// Existing 4246 split-face triangles: first 3574 original upper, final 672 new footing.
const N=128,W=256,H=128,UPPER=3574,TRIS=4246,fail=(reason)=>({ok:false,reason});
export function planHouse229Relief(d,groupKey,items){
 if(groupKey!=='house:codex228-reference'||items?.length!==1||Math.abs(items[0].x-431)>.001||Math.abs(items[0].y-3066)>.001)return fail('scope');
 const p=d?.positions,n=d?.normals,c=d?.colors,i=d?.indices;
 if(p?.length!==TRIS*9||n?.length!==p.length||c?.length!==TRIS*12||i?.length!==TRIS*3||d.uvs?.length)return fail('attributes');
 // Exact split-face geometry contract: every corner belongs to one triangle only.
 const seen=new Uint8Array(TRIS*3);
 for(const k of i){if(!Number.isInteger(k)||k<0||k>=seen.length||seen[k])return fail('not split-face');seen[k]=1}
 if(![p,n,c].every(a=>a.every(Number.isFinite)))return fail('nonfinite');
 const uv=new Float32Array(TRIS*6);
 for(let t=0;t<TRIS;t++){
   const ks=[i[3*t],i[3*t+1],i[3*t+2]],axis=[0,0,0];
   for(const k of ks)for(let j=0;j<3;j++)axis[j]+=Math.abs(n[k*3+j]);
   const dominant=axis.indexOf(Math.max(...axis));
   for(const k of ks){
    if(t<UPPER){
      // Nondegenerate planar coordinates inside uniform neutral half: normal-map
      // derivatives require actual UV area, even where no visible bump is desired.
      const a=dominant===0?(p[k*3+2]+2.26073)/4.94073:(p[k*3]+2.5671)/5.1342;
      const b=dominant===1?(p[k*3+2]+2.26073)/4.94073:p[k*3+1]/4.56332;
      uv[k*2]=(3+122*a)/W;uv[k*2+1]=(3+122*b)/H;continue
    }
    if(p[k*3+1]<-1e-5||p[k*3+1]>.44001||Math.abs(p[k*3])>2.22501||Math.abs(p[k*3+2])>1.97501)return fail('footing envelope');
    // Tile only masonry faces. Interior neutral tile for original upper; no UV bleed.
    const a=dominant===0?p[k*3+2]/3.95+.5:p[k*3]/4.45+.5;
    const b=dominant===1?p[k*3+2]/3.95+.5:p[k*3+1]/.44;
    uv[k*2]=(131+122*a)/W;uv[k*2+1]=(3+122*b)/H;
   }
 }
 // Codex PR229 tile('stone') deterministic height and gradient recipe; neutral half.
 const heights=new Float32Array(N*N),pixels=new Uint8Array(W*H*4),tau=Math.PI*2;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const a=x*tau/N,b=y*tau/N,noise=Math.sin(a*13+b*19)*Math.cos(a*11-b*7)+.5*Math.cos(a*33+b*21);
   heights[y*N+x]=.49*noise+.68*Math.sin(a*3+Math.sin(4*b))*Math.cos(b*7);
 }
 const at=(x,y)=>heights[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<H;y++)for(let x=0;x<N;x++){
   pixels.set([128,128,255,255],(y*W+x)*4);
   const dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1),l=Math.hypot(dx,dy,2.8);
   pixels.set([128+126*dx/l,128+126*dy/l,128+126*2.8/l,255],(y*W+x+N)*4);
 }
 return {ok:true,uv,pixels,width:W,height:H,report:{upperTriangles:UPPER,footingTriangles:TRIS-UPPER,uvBytes:uv.byteLength,normalBytes:pixels.byteLength,estimatedMipBytes:Math.ceil(pixels.byteLength*4/3),extraLights:0,extraDraws:0,extraTriangles:0,materialClones:1,visualAcceptance:false}};
}
// Call only after prior codex228HouseGuard passes; before geometry()/ghost clone.
// Return candidate data and material without mutating shared scene or source arrays.
export function createHouse229Relief(B,scene,{data,chosenMat,groupKey,items}){
 if(chosenMat?.getClassName()!=='StandardMaterial'||chosenMat.name!=='cedar and lacquer'||chosenMat.bumpTexture||chosenMat.diffuseTexture)return fail('shared source material drift');
 const plan=planHouse229Relief(data,groupKey,items);if(!plan.ok)return plan;
 let mat,texture;
 try{
   texture=B.RawTexture.CreateRGBATexture(plan.pixels,plan.width,plan.height,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
   texture.name='House229 scoped stone relief';texture.gammaSpace=false;texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;texture.level=.37;
   mat=chosenMat.clone('cedar and lacquer / House229 relief');mat.bumpTexture=texture;
   return {...plan,data:Object.assign(new B.VertexData(),data,{uvs:plan.uv}),material:mat,texture};
 }catch(error){mat?.dispose();texture?.dispose();return fail(String(error))}
}
