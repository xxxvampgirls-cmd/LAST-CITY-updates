// River contact 2.0: local render-only bed tessellation and shared water surface.
// No simulation data or authoritative height mutations. Existing materials/pass.
const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
export function makeContactBed(w,v,bridge,profile='B'){
 const along=(x,z)=>(x+z-bridge.x-bridge.y)*.5;
 const strength=(x,z)=>sm((340-Math.abs(along(x,z)))/78)*sm((Math.hypot(x-bridge.x,z-bridge.y)-108)/48);
 const safe=(x,z)=>w.index===0&&w.river?.blocked(x,z)&&Math.abs(v.bank(x,z))<34&&v.bridges.every(b=>Math.hypot(x-b.x,z-b.y)>108);
 // A margin around each changed tessellation vertex protects adjacent triangles.
 const clear=(x,z)=>safe(x,z)&&[[6,0],[-6,0],[0,6],[0,-6],[4.24,4.24],[-4.24,4.24],[4.24,-4.24],[-4.24,-4.24]].every(([a,b])=>safe(x+a,z+b));
 const height=(x,z)=>{
  const old=v.land(x,z),d=v.bank(x,z),a=Math.abs(d),s=strength(x,z);
  if(!s||a>=34||!clear(x,z))return old;
  const t=along(x,z),f=d<0?1.8:0,edge=(profile==='C'?22:25)+4.2*Math.sin(t*.024+f)+2.1*Math.sin(t*.051+f*2.6)+1.4*Math.cos(t*.011+f);
  // Continuous silt shelf under water; locally emergent shoal is bounded
  // by the original blocked ribbon, with a continuous always-wet core.
  const target=-6.8+8.4*sm((a-edge+13)/17),weight=s*sm((33-a)/7);
  return mix(old,target,weight);
 };
 const cell=(x,z)=>Math.abs(along(x,z))<360&&Math.abs(v.bank(x,z))<54;
 const waterHeight=(x,z,old)=>mix(old,-.85,strength(x,z)*sm((39-Math.abs(v.bank(x,z)))/6));
 return {height,cell,strength,waterHeight,land:v.land,S:v.S,step:v.step};
}
export function tessellateContactTile(tile,wp,hp,b){
 let near=false;
 for(let z=0;z<hp-1&&!near;z++)for(let x=0;x<wp-1;x++){const k=(z*wp+x)*3,j=((z+1)*wp+x+1)*3;if(b.cell((tile.positions[k]+tile.positions[j])*.5,(tile.positions[k+2]+tile.positions[j+2])*.5)){near=true;break}}
 if(!near)return tile;
 let count=0;const out={positions:[],uvs:[],normals:[],indices:[]};
 const at=i=>tile.positions.slice(i*3,i*3+3);
 const add=(x,y,z,n)=>{const k=out.positions.length/3,h=b.height(x,z);out.positions.push(x,h,z);out.uvs.push(x/b.S,z/b.S);
  const delta=.45,dx=(b.height(x+delta,z)-b.height(x-delta,z))/(2*delta),dz=(b.height(x,z+delta)-b.height(x,z-delta))/(2*delta),l=Math.hypot(dx,1,dz);
  out.normals.push(...(Math.abs(h-y)>1e-6?[-dx/l,1/l,-dz/l]:n));return k};
 // Keep original shared grid for all non-focal cells; tessellate only
 // candidate cells, sharing original linear positions along unchanged seams.
 for(let i=0;i<tile.positions.length/3;i++){let [x,y,z]=at(i);add(x,y,z,tile.normals.slice(i*3,i*3+3))}
 const subdiv=(ids)=>{
  const p=ids.map(at),norm=ids.map(i=>tile.normals.slice(i*3,i*3+3)),rows=[],N=4;
  for(let i=0;i<=N;i++){const row=[];for(let j=0;j<=N-i;j++){const v=i/N,u=j/N,w=1-u-v,q=p[0].map((a,k)=>a*w+p[1][k]*v+p[2][k]*u),n=norm[0].map((a,k)=>a*w+norm[1][k]*v+norm[2][k]*u),l=Math.hypot(...n)||1;row.push(add(...q,n.map(a=>a/l)))}rows.push(row)}
  for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){out.indices.push(rows[i][j],rows[i+1][j],rows[i][j+1]);if(j<N-i-1)out.indices.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1])}
 };
 for(let j=0;j<hp-1;j++)for(let i=0;i<wp-1;i++){
  const k=j*wp+i,a=at(k),d=at(k+wp+1),use=b.cell((a[0]+d[0])*.5,(a[2]+d[2])*.5);
  if(use){subdiv([k,k+wp,k+1]);subdiv([k+1,k+wp,k+wp+1]);count++}
  else out.indices.push(k,k+wp,k+1,k+1,k+wp,k+wp+1);
 }
 if(!count)return tile;
 return {...out,tessellatedCells:count};
}
export function makeContactWater(d,b){
 const positions=Array.from(d.positions),depthField=new Float32Array(positions.length/3);
 for(let i=0;i<positions.length;i+=3){const [x,y,z]=positions.slice(i,i+3),s=b.strength(x,z);if(!s)continue;
  positions[i+1]=b.waterHeight(x,z,y);
  depthField[i/3]=sm((positions[i+1]-b.height(x,z))/.85)*s;
 }
 return {...d,positions,depthField};
}
