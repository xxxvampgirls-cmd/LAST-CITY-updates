// Ambient-only visual fireflies in exact existing Sakura concealment areas.
// No actor/team/hidden/reveal inputs; no gameplay objects, textures or lights.
const S=3000,TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
const COVER=[
 [516.443729017135,834.432249502499,49],
 [639.1768708114333,838.730995071065,45],
 [2483.556270982865,2165.567750497501,49],
 [2360.823129188567,2161.269004928935,45]
];
const fp=v=>{let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(v);for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
export const coverFingerprint=w=>fp([w.size,w.index,w.bush.map(q=>[q.x,q.y,q.r,q.zone])]);
export const terrainFingerprint=v=>fp([v.S,v.n,v.step,Array.from(v.samples)]);
const EXPECT_COVER='1777:a1ec0104:42f1fbb',EXPECT_TERRAIN='297232:ad24a30:8e877d66';
function rng(seed){return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export function planCoverFireflies(world,valley,{enabled=false}={}){
 const hold=reason=>({ok:false,enabled:false,flies:[],reason});
 if(!enabled)return {ok:true,enabled:false,flies:[],reason:'default-off'};
 try{if(world.index!==0||world.size!==S||world.bush.length!==44||coverFingerprint(world)!==EXPECT_COVER||terrainFingerprint(valley)!==EXPECT_TERRAIN)return hold('exact cover or terrain source mismatch');}catch{return hold('missing cover/terrain source');}
 const flies=[];
 for(let g=0;g<COVER.length;g++){
  const [x,z,r]=COVER[g],q=world.bush.find(a=>a.x===x&&a.y===z&&a.r===r&&a.zone==='cover');if(!q)return hold('specific concealment zone absent');
  // Pair shares phase offsets in mirrored geometry; equally readable both sides.
  const random=rng(0x81f3a+Math.imul(g%2+1,11971)),mirror=g>=2?Math.PI:0;
  for(let i=0;i<3;i++){
   const angle=(i*TAU/3+.5+random()*.45)+mirror,orbit=(.40+.12*random())*r,drift=2.5+random()*1.1,phase=random()*TAU,height=18+random()*5.5;
   const cx=x+orbit*Math.cos(angle),cz=z+orbit*Math.sin(angle);
   // InCover uses distance < r-5; conservative motion + halo stay inside.
   const hSeed=random(),halo=3.4+hSeed*.65,verticalHalo=2.15+hSeed*.55;
   if(orbit+drift*Math.SQRT2+halo>=r-5)return hold('particle envelope escapes concealment');
   // Sample terrain at frozen center only. Fixed altitude follows actual hill,
   // no per-frame world raycasts or occupancy checks.
   const ground=valley.land(cx,cz);if(!Number.isFinite(ground)||ground<0)return hold('invalid local terrain');
   flies.push({id:g*3+i,zone:g,x,z,r,cx,cz,ground,height,phase,drift,halo,verticalHalo,speed:.38+.19*random(),mirror:g>=2});
  }
 }
 return {ok:true,enabled:true,flies,source:[EXPECT_COVER,EXPECT_TERRAIN],triangles:flies.length*12,vertices:flies.length*15,addedObjects:0,addedMaterials:0,addedTextures:0,addedLights:0,addedDrawsByBatch:0};
}
// Existing moonStrength is a continuous smooth dusk-to-night ramp; maintain
// exact existing shared lantern material alpha = moonStrength * .72.
const OFFSETS=[[0,0,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,0,0],[1,0,0],[0,1,0],[-1,0,0],[0,-1,0],[0,0,0],[0,0,1],[0,1,0],[0,0,-1],[0,-1,0]];
export function fireflyFrame(plan,t,positions,colors){
 const n=plan.flies.length;if(!Number.isFinite(t)||positions.length!==n*45||colors.length!==n*60)throw Error('firefly buffer mismatch');
 for(let i=0;i<n;i++){const a=plan.flies[i],p=a.phase+a.speed*t,sign=a.mirror?-1:1;
  const x=a.cx+sign*a.drift*Math.sin(p),z=a.cz+sign*a.drift*Math.sin(p*.81+a.phase*.8),y=a.ground+a.height+1.8*Math.sin(p*.67+1.1);
  const pulse=.45+.45*(.5+.5*Math.sin(p*2.1+a.phase))**2,halo=a.halo;
  for(let j=0;j<15;j++){const [dx,dy,dz]=OFFSETS[j],k=i*15+j,p3=k*3,c4=k*4;positions[p3]=x+dx*halo;positions[p3+1]=y+dy*a.verticalHalo;positions[p3+2]=z+dz*halo;colors[c4]=1;colors[c4+1]=.93;colors[c4+2]=.46;colors[c4+3]=j%5===0?pulse*.72:0;}
 }
}
// Append to the EXISTING lantern pool batch, no separate mesh or render pass.
// Only appended position/color data updated; originals untouched.
export function appendCoverFireflies(plan,P,C,N,I){
 if(!plan?.enabled)return null;
 // Never expand existing pool culling envelope: all animated positions including
 // halo/drift must fit original mesh bounds. No stale moving bounds.
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<P.length;i++){const j=i%3;min[j]=Math.min(min[j],P[i]);max[j]=Math.max(max[j],P[i]);}
 if(plan.flies.some(a=>{const d=a.drift+a.halo,y=a.ground+a.height;return a.cx-d<min[0]||a.cx+d>max[0]||a.cz-d<min[2]||a.cz+d>max[2]||y-1.8-a.verticalHalo<min[1]||y+1.8+a.verticalHalo>max[1]}))return null;
 const vertexBase=P.length/3,positionOffset=P.length,colorOffset=C.length,positions=new Float32Array(plan.vertices*3),colors=new Float32Array(plan.vertices*4);
 fireflyFrame(plan,0,positions,colors);
 P.push(...positions);C.push(...colors);
 for(let i=0;i<plan.flies.length;i++)for(let j=0;j<3;j++){
  const normal=j===0?[0,1,0]:j===1?[0,0,1]:[1,0,0];for(let k=0;k<5;k++)N.push(...normal);
  const b=vertexBase+i*15+j*5;for(let k=0;k<4;k++)I.push(b,b+1+k,b+1+(k+1)%4);
 }
 return {plan,positions,colors,positionOffset,colorOffset,lastTick:-Infinity,lastT:NaN,uploads:0};
}
export function tickCoverFireflies(B,mesh,state,sky,time,wallMs){
 if(!state||!Number.isFinite(time)||!Number.isFinite(wallMs)||!(sky?.moonStrength>.01))return false;
 const rewind=Number.isFinite(state.lastT)&&time<state.lastT;if(!rewind&&wallMs-state.lastTick<1000/12)return false;
 const g=mesh?.geometry;if(typeof g?.updateVerticesDataDirectly!=='function')return false;
 fireflyFrame(state.plan,time,state.positions,state.colors);
 g.updateVerticesDataDirectly(B.VertexBuffer.PositionKind,state.positions,state.positionOffset,false);
 g.updateVerticesDataDirectly(B.VertexBuffer.ColorKind,state.colors,state.colorOffset,false);
 state.lastTick=wallMs;state.lastT=time;state.uploads++;return true;
}
