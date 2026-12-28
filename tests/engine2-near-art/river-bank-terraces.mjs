// Contiguous bank shelves, not scattered pebble instances. All emitted triangles
// are inside the existing blocked river strip; rendering-only; no world mutation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a+(b-a)*t;
export function buildBankTerraces(w,v,bridge,profile='B'){
 const positions=[],uvs=[],colors=[],indices=[],patches=[];
 const result={positions,uvs,colors,indices,patches};
 if(w.index!==0||!bridge||!['B','C'].includes(profile)||!w.river?.blocked)return result;
 const center=(bridge.x+bridge.y)/2;
 // Different extents on opposing banks, broad geological bars with tapered ends.
 const plans=[[-1,-255,103,1],[-1,-148,55,5],[-1,190,95,2],[-1,309,60,5],[1,-315,70,5],[1,-189,101,2],[1,151,56,1],[1,262,103,5]];
 const safe=p=>p[0]>4&&p[2]>4&&p[0]<v.S-4&&p[2]<v.S-4&&w.river.blocked(p[0],p[2])&&v.bridges.every(b=>Math.hypot(p[0]-b.x,p[2]-b.y)>105);
 const mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
 const triSafe=(a,b,c)=>[a,b,c,mix(a,b,.25),mix(a,b,.5),mix(a,b,.75),mix(b,c,.25),mix(b,c,.5),mix(b,c,.75),mix(c,a,.25),mix(c,a,.5),mix(c,a,.75),a.map((x,i)=>(x+b[i]+c[i])/3)].every(safe);
 for(const [k,[side,off,half,tile]] of plans.entries()){
  const rows=6,segments=18,start=positions.length/3,begin=indices.length;
  // Each patch shares one continuous surface with curving longitudinal contours.
  const pts=[];
  for(let i=0;i<=segments;i++){
   const u=i/segments,t=center+off+(u*2-1)*half,stream=v.stream(t),bell=Math.sin(Math.PI*u)**.74;
   // Locate actual dry-side blocked boundary, never change the simulation strip.
   let edge=0;for(let d=2;d<=42;d+=1){if(safe([stream.x+side*d,0,stream.y-side*d]))edge=d;else if(edge)break}
   const cut=profile==='C'?19:13,inner=Math.max(4,edge-bell*(cut+3.2*Math.sin(k*1.66+u*9)));
   for(let j=0;j<=rows;j++){
    const r=j/rows,d=lerp(inner,Math.max(inner+.15,edge-.7),r),x=stream.x+side*d,z=stream.y-side*d,land=v.land(x,z);
    // The top has a low step and a submerged apron, with edges buried into ground.
    // No vertical cliffs and no false obstacles outside the river.
    const shoreY=profile==='C'?1.15:.35;
    const target=lerp(-2.35,shoreY,smooth(r/.56))+.38*Math.sin(u*18+k)*Math.sin(r*Math.PI);
    const gain=bell*smooth(r/.19)*(1-smooth((r-.80)/.2));
    const y=land+Math.max(0,target-land)*gain-.08;
    pts.push([x,y,z]);
    positions.push(x,y,z);
    const c=tile%4,rr=Math.floor(tile/4);
    uvs.push((c+.055+.89*u)/4,1-(rr+.055+.89*r)/2);
    const near=smooth(r/.6),dry=smooth((r-.56)/.44),shade=.83+.16*Math.sin(u*9+k)*Math.sin(u*Math.PI);
    colors.push(shade*(.70+.24*near+.08*dry),shade*(.82+.12*near),shade*(.79+.13*near-.16*dry),1);
   }
  }
  for(let i=0;i<segments;i++)for(let j=0;j<rows;j++){
   const a=i*(rows+1)+j,b=a+1,c=a+rows+1,d=c+1;
   // Stable upward-facing winding (Babylon LH); normals are computed in engine.
   for(const tri of (side===1?[[a,b,c],[b,d,c]]:[[a,c,b],[b,c,d]])){
    if(triSafe(...tri.map(i=>pts[i])))indices.push(...tri.map(i=>i+start));
   }
  }
  if(indices.length>begin)patches.push({side,off,half,tile,triangles:(indices.length-begin)/3});
 }
 // Remove unused vertices so unsafe unused strips do not inflate mesh bounds.
 const map=new Map(),out={positions:[],uvs:[],colors:[],indices:[],patches};
 for(const old of indices){if(!map.has(old)){map.set(old,out.positions.length/3);out.positions.push(...positions.slice(old*3,old*3+3));out.uvs.push(...uvs.slice(old*2,old*2+2));out.colors.push(...colors.slice(old*4,old*4+4))}out.indices.push(map.get(old))}
 return out;
}
