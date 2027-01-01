import {livingMineralHue} from './living-night-palette.mjs?v=1';
import {copyStaticVertexData} from './vertex-data-safe.mjs';
// Original natural ore at existing decorative camp-marker sites. This is
// render-only: no collision, reward, camp, resource, navigation or light code.
// The old asset extent and triangle budget are hard limits.
const finite=Number.isFinite,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reject=reason=>({ok:false,reason});
const profiles={
 jade:{seed:1941,rocks:[[-.28,.06,.68,.45,.49,.43],[.37,-.18,.39,.37,.50,-.41],[-.03,.38,.36,.30,.30,.7]],shards:[[-.36,.04,.31,.85,.19,-.19,.13],[-.02,-.10,.31,.67,.23,.15,-.14],[.33,-.18,.20,.56,.16,.24,-.05],[-.26,.31,.18,.48,.12,-.12,.21]],ore:[.26,.78,.51],light:[.75,.96,.54]},
 amethyst:{seed:8831,rocks:[[.13,-.16,.62,.47,.50,-.38],[-.42,.14,.41,.35,.43,.71],[.39,.35,.30,.27,.30,-.89]],shards:[[.08,-.19,.32,1.14,.25,.12,-.17],[-.24,.03,.29,.87,.19,-.23,.06],[.39,.08,.22,.63,.17,.22,.20],[-.37,.28,.19,.50,.13,-.20,.16]],ore:[.60,.34,.79],light:[.94,.70,.91]},
 // Quarry-specific amber mineral grows from three irregular moss-bearing stones.
 // Unlike the jade/amethyst markers, use three five-sided unequal leaning shoots.
 quarry:{seed:7741,facets:5,rocks:[[-.43,.09,.64,.42,.36,.49],[.24,-.22,.51,.40,.48,-.37],[.32,.29,.28,.24,.21,.81]],shards:[[-.24,-.08,.26,1.03,.27,-.27,.13],[.19,-.19,.32,.64,.19,.19,-.08],[.31,.24,.17,.37,.10,-.04,.17]],ore:[.78,.50,.24],light:[1,.86,.53]}
};
export function buildMineralOutcrop(kind,source){
 const p=profiles[kind];if(!p||!source?.positions||!source?.indices||source.positions.length!==338*3||source.indices.length!==180*3||!Array.from(source.positions).every(finite))return reject('not exact 338-vertex/180-triangle decorative mineral source');
 const box=[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for(let i=k;i<source.positions.length;i+=3){a=Math.min(a,source.positions[i]);b=Math.max(b,source.positions[i]);}return [a,b]});
 if(box.some(([a,b])=>!finite(a)||!finite(b)||b-a<.2))return reject('invalid source bounds');
 let seed=p.seed;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pos=[],col=[],idx=[],uvs=[];
 const palette=kind==='jade'?0:1;
 let mossVertices=0,groundContacts=0;
 const add=(x,y,z,rgb,glow=0)=>{const i=pos.length/3;pos.push(x,y,z);col.push(...rgb.map(c=>clamp(c,0,1)),1);uvs.push((.5+15*clamp(glow,0,1))/16,(palette+.5)/2);return i;};
 function face(a,b,c,center){const v=i=>pos.slice(i*3,i*3+3),A=v(a),B=v(b),C=v(c),u=B.map((x,i)=>x-A[i]),w=C.map((x,i)=>x-A[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],d=n.reduce((s,x,i)=>s+x*((A[i]+B[i]+C[i])/3-center[i]),0);if(d<0)idx.push(a,c,b);else idx.push(a,b,c);}
 const rockTone=(y,i,j)=>{const f=.78+.18*rnd(),moss=(j===1||j===2)&&((i+j)%3!==0);if(moss)mossVertices++;return (moss?[.29,.43,.22]:[.43,.42,.37]).map(c=>c*f*(.86+.16*y));};
 for(const [x,z,rx,rz,h,rot] of p.rocks){
  const n=6,rings=[],center=[x,h*.42,z],radii=Array.from({length:n},()=>.72+.28*rnd());
  for(let j=0;j<3;j++){const row=[];for(let i=0;i<n;i++){
   const a=rot+i*TAU/n+(.13*(rnd()-.5)),r=radii[i]*[.76,1,.71][j],y=j===0?0:j===1?h*(.26+.22*rnd()):h*(.73+.27*rnd());
   row.push(add(x+Math.cos(a)*rx*r+(j===2?.065:0),y,z+Math.sin(a)*rz*r,rockTone(j/2,i,j)));if(j===0)groundContacts++;
  }rings.push(row);}
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){const k=(i+1)%n;face(rings[j][i],rings[j][k],rings[j+1][k],center);face(rings[j][i],rings[j+1][k],rings[j+1][i],center);}
  const bottom=add(x,0,z,[.25,.25,.20]),top=add(x+.06,h*.88,z-.06,[.35,.46,.28]);groundContacts++;mossVertices++;
  for(let i=0;i<n;i++){const k=(i+1)%n;face(bottom,rings[0][k],rings[0][i],center);face(top,rings[2][i],rings[2][k],center);}
 }
 for(const [x,z,y,h,r,dx,dz] of p.shards){
  const n=p.facets??4,angle=rnd()*TAU,lower=[],upper=[],tip=[x+dx,y+h,z+dz],center=[x+dx*.35,y+h*.43,z+dz*.35];
  for(let i=0;i<n;i++){const a=angle+i*TAU/n,rr=r*(.8+.2*rnd());lower.push([x+Math.cos(a)*rr,y,z+Math.sin(a)*rr]);upper.push([x+dx*.7+Math.cos(a)*rr*.72,y+h*(.64+.10*rnd()),z+dz*.7+Math.sin(a)*rr*.72]);}
  for(let i=0;i<n;i++){
   const k=(i+1)%n,f=.68+.3*rnd(),base=p.ore.map(v=>v*f*.54),mid=p.ore.map(v=>v*f),rim=p.light.map(v=>v*(.78+.18*rnd()));
   const a=add(...lower[i],base,.04),b=add(...lower[k],base,.04),c=add(...upper[k],mid,.53),d=add(...upper[i],rim,.84);face(a,b,c,center);face(a,c,d,center);
   const u=add(...upper[i],mid,.53),v=add(...upper[k],rim,.84),t=add(...tip,p.light,1);face(u,v,t,center);
  }
  const a=lower.map(q=>add(...q,p.ore.map(v=>v*.40))),b=add(x,y,z,p.ore.map(v=>v*.36));for(let i=0;i<n;i++)face(b,a[(i+1)%n],a[i],center);
 }
 // Preserve the original authored local bounds and all instance transforms.
 const raw=[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for(let i=k;i<pos.length;i+=3){a=Math.min(a,pos[i]);b=Math.max(b,pos[i]);}return [a,b]});
 for(let i=0;i<pos.length;i++){const k=i%3,[a,b]=raw[k],[c,d]=box[k];pos[i]=c+(pos[i]-a)/(b-a)*(d-c);}
 const normals=new Array(pos.length).fill(0);
 for(let j=0;j<idx.length;j+=3){const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3,u=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],v=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(Math.hypot(...n)<1e-9)return reject('degenerate face');for(const q of [a,b,c])for(let k=0;k<3;k++)normals[q+k]+=n[k];}
 for(let i=0;i<normals.length;i+=3){const n=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(!finite(n)||n<1e-9)return reject('invalid normal');for(let k=0;k<3;k++)normals[i+k]/=n;}
 if(idx.length>source.indices.length||pos.length>source.positions.length)return reject('source budget exceeded');
 return {ok:true,data:{positions:pos,normals,colors:col,indices:idx},emission:{uvs,rockVertices:60,oreVertices:pos.length/3-60},report:{rocks:p.rocks.length,shards:p.shards.length,...(p.facets?{facets:p.facets}:{}),flatPedestals:0,groundContacts,mossVertices,sourceTriangles:source.indices.length/3,triangles:idx.length/3,sourceVertices:source.positions.length/3,vertices:pos.length/3}};
}

// 128 bytes, two distinct bilinear ramps. Black first texel protects moss and
// rock. No emission from stone, no point lights, no external textures.
const mineralHue={jade:[.78,.96,.32],amethyst:[1,.48,.76]};
export function mineralGlowPixels(living=false){
 const a=new Uint8Array(16*2*4);for(const [row,key] of ['jade','amethyst'].entries())for(let x=0;x<16;x++){
  const t=(x/15)**(living?1.1:1.35),k=(row*16+x)*4,hue=living?livingMineralHue(key):mineralHue[key];for(let c=0;c<3;c++)a[k+c]=Math.round(255*t*hue[c]);a[k+3]=255;
 }return a;
}
export function mineralGlowLevel(sky){const t=clamp(Number.isFinite(sky?.moonStrength)?sky.moonStrength:0,0,1);return .92*t*t*(3-2*t);}
// Add subtle terrain-following colored spill into the EXISTING lamp/cover
// pool mesh at deterministic decorative marker sites. No gameplay inputs.
export function appendMineralGlowPools(layout,valley,P,C,N,I,living=false){
 const start=P.length/3,centers=[],sides=8;
 for(const a of layout){
  const color=living?livingMineralHue(a.asset):mineralHue[a.asset];if(!color||![a.x,a.y,a.r].every(finite)||a.r<=0||a.x<35||a.y<35||a.x>valley.S-35||a.y>valley.S-35||centers.some(p=>Math.hypot(p.x-a.x,p.y-a.y)<12))continue;
  const radius=clamp(a.r*2.35,16,32),base=P.length/3,rows=living?[.23,.13,0]:[.17,.10,0],radii=[.5,radius*.52,radius];
  const points=[];for(let r=0;r<3;r++)for(let j=0;j<sides;j++){const angle=j*TAU/sides,x=a.x+radii[r]*Math.cos(angle),z=a.y+radii[r]*Math.sin(angle),y=valley.land(x,z)+.64;points.push([x,y,z,r]);}
  if(!points.every(p=>p.slice(0,3).every(finite)))continue;
  centers.push({x:a.x,y:a.y,key:a.asset,radius});
  for(const [x,y,z,r] of points){P.push(x,y,z);N.push(0,1,0);C.push(...color,rows[r]);}
  for(let r=0;r<2;r++)for(let j=0;j<sides;j++){const A=base+r*sides+j,B=base+r*sides+(j+1)%sides,D=base+(r+1)*sides+j,E=base+(r+1)*sides+(j+1)%sides;I.push(A,D,B,B,D,E);}
 }
 return {count:centers.length,centers,vertexStart:start,vertices:P.length/3-start};
}

// Do not copy Babylon VertexData's enumerable bound _applyTo closure.
export function createMineralGlowVertexData(B,source,emission){
 if(!emission?.uvs||emission.uvs.length!==source.positions.length/3*2||!emission.uvs.every(Number.isFinite))throw Error('invalid mineral emission UV mask');
 return copyStaticVertexData(B,source,{uvs:Float32Array.from(emission.uvs)});
}
