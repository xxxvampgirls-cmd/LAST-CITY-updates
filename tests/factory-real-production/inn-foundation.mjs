// Exact House3 (existing Japanese district inn) source foundation revision.
// Preserve original building, stairs and material; only replace first 12 box
// triangles with two continuous cut-stone courses, recessed masonry joints,
// a tapered coping, and matching stone pigments on the existing stair blocks.
const near=(a,b,t=1e-5)=>Number.isFinite(a)&&Math.abs(a-b)<=t,reject=reason=>({ok:false,reason}),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function sourceGuard(P,I,N,C){
 if(P?.length!==7391*3||N?.length!==P.length||I?.length!==3586*3||![7391*3,7391*4].includes(C?.length))return false;
 let sum=0,squares=0;for(let i=0;i<P.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const x=P[i+k];if(!Number.isFinite(x))return false;h=Math.imul(h^Math.round((k===1?x:Math.abs(x))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}if(sum!==803233716||squares!==1961273140)return false;
 const groups=[[[-2.575,0,-2.475],[2.575,.44,2.475]],[[-.85,0,2.24],[.85,.42,2.58]],[[-.85,0,2.54],[.85,.28,2.88]],[[-.85,0,2.84],[.85,.14,3.18]]];
 for(let g=0;g<4;g++){const [lo,hi]=groups[g],corners=new Set(),planes=new Map();for(let j=g*36;j<(g+1)*36;j+=3){const v=Array.from(I.slice(j,j+3),i=>Array.from(P.slice(i*3,i*3+3)));if(v.some(p=>p.length!==3||p.some((x,k)=>!near(x,lo[k])&&!near(x,hi[k]))))return false;for(const p of v)corners.add(p.map((x,k)=>near(x,lo[k])?0:1).join(','));const axes=[0,1,2].filter(k=>v.every(p=>near(p[k],v[0][k])));if(axes.length!==1)return false;const k=axes[0],key=k+':'+(near(v[0][k],lo[k])?0:1);planes.set(key,(planes.get(key)||0)+1)}if(corners.size!==8||planes.size!==6||[...planes.values()].some(n=>n!==2))return false;}
 return true;
}
export function buildInnFoundation(source,{pigmented=false}={}){
 try{
 const {positions:P,normals:N,indices:I,colors:C}=source||{};if(!sourceGuard(P,I,N,C)||source.uvs?.length)return reject('exact House3 source/role guard');
 const channels=C.length/7391;if(pigmented&&channels!==4)return reject('runtime pigment channels');const p=Array.from(P),n=Array.from(N),c=Array.from(C),idx=Array.from(I.slice(36)),stairs=new Set(I.slice(36,144)),upper=new Set(I.slice(144));
 if([...stairs].some(i=>upper.has(i)))return reject('stair vertex shared by protected upper');
 const palette=[[.19,.177,.153],[.216,.201,.172],[.242,.221,.188],[.205,.20,.178],[.226,.219,.187],[.192,.19,.17]],rawColor=(base,shade=1)=>base.map(v=>Math.max(0,Math.min(1,v*shade))),encode=(rgb,y)=>pigmented?rgb.map(q=>Math.pow(q,.46)*(.74+.27*Math.min(1,y/4.568380355834961*1.8))):rgb;
 function writeColor(i,rgb,y){const A=encode(rgb,y);for(let k=0;k<3;k++)c[i*channels+k]=A[k];if(channels===4)c[i*channels+3]=1;}
 // Existing step tread/risers exactly preserved; source matching stone colors.
 for(const i of stairs){const y=P[i*3+1],z=P[i*3+2],isTop=N[i*3+1]>.5,shade=isTop?1.12:.88+(z-2.24)*.045;writeColor(i,rawColor(palette[1],shade),y);}
 function tri(pts,want,rgb){let C=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));if(dot(C,want)<0){pts=[pts[0],pts[2],pts[1]];C=C.map(x=>-x);}const len=Math.hypot(...C);if(len<1e-8)throw Error('degenerate masonry facet');const i=p.length/3,N=C.map(x=>x/len);for(const q of pts){p.push(...q);n.push(...N);const col=encode(rgb,q[1]);c.push(...col);if(channels===4)c.push(1)}idx.push(i,i+1,i+2);}
 function quad(A,B,C,D,want,rgb){tri([A,B,C],want,rgb);tri([A,C,D],want,rgb);}
 // Bottom footprint exact original. Top narrowed onto actual timber sills,
 // front still overlaps original first step (starts at local z2.24).
 const ring=(x,front,back,y)=>[[-x,y,-back],[x,y,-back],[x,y,front],[-x,y,front]],R0=ring(2.575,2.475,2.475,0),R1=ring(2.559,2.46,2.46,.18),R2=ring(2.43,2.36,2.34,.23),R3=ring(2.30,2.27,2.20,.44),W=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]];
 const lower=[[.22,.48,.76],[.26,.51,.73],[.24,.47,.72],[.21,.53,.78]],upperBreaks=[[.18,.43,.69],[.19,.47,.79],[.19,.55,.81],[.28,.49,.70]];
 function course(A,B,level,breaks){for(let side=0;side<4;side++){const j=(side+1)%4,w=W[side],a=t=>lerp(A[side],A[j],t),b=t=>lerp(B[side],B[j],t),d=.0065,split=breaks[side],bounds=[0,...split,1];
  for(let i=0;i<4;i++){const x=bounds[i]+(i?d:0),y=bounds[i+1]-(i<3?d:0),color=rawColor(palette[(i+side*2+level)%palette.length],level?1.08:.91);
   quad(a(x),a(y),b(y),b(x),w,color);
   if(i===3)continue;const A0=a(y),A1=a(bounds[i+1]+d),B1=b(bounds[i+1]+d),B0=b(y),m=lerp(lerp(A0,A1,.5),lerp(B0,B1,.5),.5).map((q,k)=>q-w[k]*.023),mortar=[.108,.104,.092];
   for(const [x,z] of [[A0,A1],[A1,B1],[B1,B0],[B0,A0]])tri([x,z,m],w,mortar);
  }
 }}
 course(R0,R1,0,lower);course(R2,R3,1,upperBreaks);
 for(let i=0;i<4;i++){const j=(i+1)%4,w=W[i];quad(R1[i],R1[j],R2[j],R2[i],[w[0],1,w[2]],rawColor(palette[(i+2)%6],1.12));}
 quad(...R3,[0,1,0],rawColor(palette[2],1.05));quad(...R0,[0,-1,0],palette[0]);
 const expected=I.length/3-12,added=idx.length/3-expected;
 if(added>180||p.length/3>7391+540||p.some(x=>!Number.isFinite(x)))return reject('foundation geometry budget');
 // All pre-existing upper/stair positions and normals remain exact. Every new
 // vertex stays inside original foundation box; no footprint/height growth.
 for(let i=P.length;i<p.length;i+=3)if(Math.abs(p[i])>2.57501||p[i+1]<0||p[i+1]>.44001||Math.abs(p[i+2])>2.47501)return reject('foundation outside original envelope');
 return {ok:true,data:{positions:Float32Array.from(p),normals:Float32Array.from(n),colors:Float32Array.from(c),indices:Uint16Array.from(idx)},report:{sourceVertices:7391,sourceTriangles:3586,retainedTriangles:3574,oldSlabTriangles:12,newMasonryTriangles:added,totalTriangles:idx.length/3,totalVertices:p.length/3,oldUpperExact:true,stairGeometryExact:true,stairPaletteChanged:stairs.size,footprintExact:true,noNewMaterials:true,noNewTextures:true}};
 }catch(e){return reject(String(e.message||e))}
}
