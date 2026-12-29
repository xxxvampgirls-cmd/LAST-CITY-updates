// Connected visual foothills, replacing only the under-resolved near rows of
// the existing Cedar ridge mesh. No terrain/gameplay/collision/world writes.
const ARCH=new Set(['house','merchant','inn','villa','forge','castle','shrine','wall','gate','ruin','ruin-smart','ruin-architect']);
const clamp=(q,a=0,b=1)=>Math.max(a,Math.min(b,q)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const outside=(a,S)=>Math.max(-a.x,a.x-S,-a.y,a.y-S);
const sideDepth=(a,side,S)=>[-a.y,a.x-S,a.y-S,-a.x][side];
const along=(a,side,S)=>[a.x,a.y,S-a.x,S-a.y][side];
const xyz=(side,t,depth,S)=>{const u=t*S+(2*t-1)*depth;return [[u,-depth],[S+depth,u],[S-u,S+depth],[-depth,S-u]][side]};
const edgeXZ=(side,t,S)=>xyz(side,t,0,S);
const normColor=q=>q&&q.length>=3&&Array.from(q).slice(0,3).every(Number.isFinite)?Array.from(q).slice(0,3).map(x=>clamp(x>1?x/255:x)):null;
const at=(p,n)=>[p[n*3],p[n*3+1],p[n*3+2]];
export function buildOuterShoulderRidges(positions,colors,steps,rows,valley,layout,{world={},edgeColor,shoulderDepth=155}={}){
 const S=valley.S,n=valley.n,unit=valley.step,oldV=4*(steps+1)*(rows+1),oldT=4*steps*rows*2;
 if(!(S>0&&Number.isInteger(n)&&n>0&&Math.abs(unit*n-S)<1e-5&&steps>=2&&rows>=4&&positions.length===oldV*3&&colors.length===oldV*4&&n+1<=2*(steps+1)))throw Error('unsupported outer ridge/boundary budget');
 if(!Array.isArray(layout)||typeof valley.land!=='function')throw Error('missing exterior layout/land');
 const P=[],C=[],indices=[],sides=[],preservedMap=[],exterior=layout.filter(a=>ARCH.has(a.asset??a.key)&&outside(a,S)>0&&outside(a,S)<230),far=layout.filter(a=>ARCH.has(a.asset??a.key)&&outside(a,S)>=230);
 const original=(side,i,j)=>side*(steps+1)*(rows+1)+i*(rows+1)+j;
 const source=(side,i,j)=>at(positions,original(side,i,j));
 const sourceColor=(side,i,j)=>{const k=original(side,i,j)*4;return [colors[k],colors[k+1],colors[k+2],colors[k+3]]};
 const sampleEdge=(side,t)=>{const [x,z]=edgeXZ(side,clamp(t),S),y=valley.land(x,z);if(!Number.isFinite(y))throw Error('invalid native edge height');return {x,y,z}};
 const fallback=(x,z)=>[.33+.016*Math.sin((x+z)*.013),.41+.018*Math.cos((x-z)*.012),.275];
 const edgeCol=(x,z)=>normColor(edgeColor?.(x,z))||fallback(x,z);
 function add(x,y,z,c,t,side,depth,sourceIndex=null){if(![x,y,z,...c].every(Number.isFinite))throw Error('nonfinite shoulder vertex');const i=P.length/3;P.push(x,y,z);C.push(c[0],c[1],c[2],c[3]??1);if(sourceIndex!==null)preservedMap.push({old:sourceIndex,new:i});return {index:i,t,side,depth}}
 function districtRows(side){return exterior.filter(a=>sideDepth(a,side,S)>-30&&sideDepth(a,side,S)<230).map(a=>({along:along(a,side,S),radius:a.renderRadius??a.r??40,base:Number.isFinite(a.base)?a.base:valley.land(clamp(a.x,0,S),clamp(a.y,0,S))}))}
 function districtAt(rows,u){let weight=0,sum=0,total=0;for(const a of rows){const d=Math.abs(u-a.along),w=1-smooth((d-a.radius*.45)/(a.radius+115));weight=Math.max(weight,w);sum+=w*w*a.base;total+=w*w}return {weight,base:total?sum/total:null}}
 // Spend existing vertices where the actual decorative districts stand;
 // sparse far empty shoulder sections do not need expensive tessellation.
 function shoulderTs(side,district){const N=600,prefix=[0];for(let i=1;i<=N;i++){const t=(i-.5)/N,u=t*S+(2*t-1)*shoulderDepth,q=districtAt(district,u);prefix.push(prefix.at(-1)+1+4.2*q.weight)}
  const out=[0],T=prefix.at(-1);let j=1;for(let i=1;i<steps;i++){const goal=i/steps*T;while(j<N&&prefix[j]<goal)j++;out.push((j-1+(goal-prefix[j-1])/(prefix[j]-prefix[j-1]))/N)}out.push(1);return out}
 function rowOriginal(side,j){const a=[];for(let i=0;i<=steps;i++){const k=original(side,i,j),q=source(side,i,j);a.push(add(q[0],q[1],q[2],sourceColor(side,i,j),i/steps,side,j,k))}return a}
 function ridgeH(side,t,j){const a=clamp(t)*steps,i=Math.min(steps-1,Math.floor(a));return mix(source(side,i,j)[1],source(side,i+1,j)[1],a-i)}
 function lairCap(side,x,z,h){
  if(side!==1&&side!==3)return h;
  for(const a of world.nightLairs||[]){const l=a.home??a,east=l.x>S*.5;if(east!==(side===1)||Math.abs(z-l.y)>165)continue;
   const u=shoulderDepth/270,v=(z-l.y)/420+.5,soft=Math.pow(Math.max(0,Math.sin(Math.PI*v)),.65),h0=valley.land(east?S:0,clamp(z,0,S));
   // Same existing shoulder broad formula, 3-unit margin exceeds its +/-2 ripple.
   const original=h0*(1-u)-5*u+54*Math.sin(u*Math.PI*.80)*soft;h=Math.min(h,original-3);
  }return h
 }
 function join(A,B,exact=false){
  if(exact&&A.length===B.length){for(let i=1;i<A.length;i++)indices.push(A[i-1].index,A[i].index,B[i].index,A[i-1].index,B[i].index,B[i-1].index);return}
  let i=0,j=0;while(i<A.length-1||j<B.length-1){
   const a=i<A.length-1?A[i+1].t:Infinity,b=j<B.length-1?B[j+1].t:Infinity;
   if(a<=b){indices.push(A[i].index,A[i+1].index,B[j].index);i++}
   else{indices.push(A[i].index,B[j+1].index,B[j].index);j++}
  }
 }
 let maxSeamVertexError=0,nightGuarded=0;
 for(let side=0;side<4;side++){
  const edge=[];for(let i=0;i<=n;i++){const q=sampleEdge(side,i/n),h=q.y;edge.push(add(q.x,h,q.z,edgeCol(q.x,q.z),i/n,side,0));maxSeamVertexError=Math.max(maxSeamVertexError,Math.abs(P[edge.at(-1).index*3+1]-valley.land(q.x,q.z)))}
  const district=districtRows(side),mid=[];
  for(const t of shoulderTs(side,district)){
   const [x,z]=xyz(side,t,shoulderDepth,S),u=t*S+(2*t-1)*shoulderDepth,edgeT=clamp(u/S),q=sampleEdge(side,edgeT),d=districtAt(district,u),h0=q.y,old=ridgeH(side,t,2);
   const wave=Math.sin(t*29+side*.82)*1.7+Math.cos(t*51-side)*1.1;
   const wild=mix(h0,old,.24)+wave,settled=clamp(mix(h0,d.base??h0,.45)-.55+wave*.22,h0-3,h0+3);
   let h=mix(wild,settled,d.weight),before=h;
   if(t===0||t===1)h=h0-.55;else h=lairCap(side,x,z,h);
   if(h<before-.01&&t>0&&t<1)nightGuarded++;
   const ec=edgeCol(q.x,q.z),natural=[.29,.40,.285],earth=[.39,.405,.30],tint=mix(.24,.54,d.weight),m=ec.map((x,k)=>mix(x,mix(natural[k],earth[k],d.weight*.62),tint)+wave*.002);
   // At the shared diagonal corner, neighboring sides must have identical color.
   const col=t===0||t===1?ec:m.map(x=>clamp(x));
   mid.push(add(x,h,z,col,t,side,shoulderDepth))
  }
  const farRows=[];for(let j=3;j<=rows;j++)farRows.push(rowOriginal(side,j));
  join(edge,mid);join(mid,farRows[0]);for(let i=1;i<farRows.length;i++)join(farRows[i-1],farRows[i],true);
  sides.push({edge,mid,farRows})
 }
 // Original far rows can differ in Y at diagonal corners. Close the NEW
 // transition wedge only, preserve all old far silhouettes and topology.
 let transitionStitches=0;
 for(let side=0;side<4;side++){const a=sides[side],b=sides[(side+1)%4],m=a.mid.at(-1).index,nm=b.mid[0].index,f=a.farRows[0].at(-1).index,g=b.farRows[0][0].index,q=at(P,m),r=at(P,nm),u=at(P,f),v=at(P,g);
  if(Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])>1e-5)throw Error('new corner seam mismatch');
  if(Math.hypot(u[0]-v[0],u[2]-v[2])<1e-5&&Math.abs(u[1]-v[1])>.01){indices.push(m,f,g);transitionStitches++}
 }
 const newV=P.length/3,newT=indices.length/3;
 if(newV>oldV||newT>oldT)throw Error('outer ridge budget increased');
 const minExteriorVertex=Math.min(...P.filter((_,i)=>i%3===0).map((x,i)=>Math.max(-x,x-S,-P[i*3+2],P[i*3+2]-S)));
 if(minExteriorVertex<-.00001)throw Error('outer shoulder entered playable square');
 return {positions:P,colors:C,indices,preservedMap,sides,report:{version:'exterior-shoulder-ridges-v1',oldVertices:oldV,newVertices:newV,oldTriangles:oldT,newTriangles:newT,vertexReduction:oldV-newV,triangleReduction:oldT-newT,originalRowsPreserved:[3,rows],preservedVertices:preservedMap.length,seamVertices:4*(n+1),maxSeamVertexError,exactBoundaryStep:unit,shoulderDepth,nearArchitecture:exterior.length,farArchitectureExcluded:far.length,transitionStitches,nightGuarded,minExteriorVertex,extraDraws:0,extraTextures:0,visualOnly:true}}
}
