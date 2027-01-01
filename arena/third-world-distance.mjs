/* A strictly bounded, render-only layer using existing foliage and rock geometry.
 * Never used for actors, target visibility, collisions, or minimap. */
const dot=(p,q)=>p.x*q.x+p.y*q.y+p.z*q.z;
export function selectDistantInstances(items,near,pose,aspect,renderFar,triangles,budget){
 if(!pose||!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(renderFar)||!(triangles>0&&budget>=triangles))return [];
 const max=Math.min(items.length,Math.floor(budget/triangles)),halfV=Math.tan(pose.fov/2),halfH=halfV*aspect;
 if(!(halfV>0&&halfH>0))return [];
 const candidates=[];
 for(const a of items){
  if(near.has(a))continue;
  const h=a.renderHeight,radius=a.renderRadius,ground=a.renderGround;
  if(![a.x,a.y,h,radius,ground].every(Number.isFinite)||h<=0||radius<=0)continue;
  const p={x:a.x-pose.eye.x,y:a.y-pose.eye.y,z:ground+h*.5-pose.eye.z};
  const r=Math.hypot(radius,h*.5)+16,depth=dot(p,pose.forward);
  if(depth<350||depth>renderFar+r||
     Math.abs(dot(p,pose.right))>depth*halfH+r*Math.hypot(1,halfH)||
     Math.abs(dot(p,pose.up))>depth*halfV+r*Math.hypot(1,halfV))continue;
  candidates.push({a,depth});
 }
 candidates.sort((a,b)=>a.depth-b.depth||a.a.x-b.a.x||a.a.y-b.a.y);
 return candidates.slice(0,max).map(q=>q.a);
}
export function compactDistantGeometry(data,indices){
 const n=data.positions?.length/3;
 if(!Number.isInteger(n)||n<1||!indices?.length||indices.length%3)throw Error('invalid distant geometry');
 const channels={positions:3,normals:3,uvs:2,uvs2:2,colors:4},out={indices:[]},map=new Map();
 for(const [k,stride] of Object.entries(channels))if(data[k]?.length===n*stride)out[k]=[];
 for(const i of indices){
  if(!Number.isInteger(i)||i<0||i>=n)throw Error('invalid far index');
  if(!map.has(i)){
   map.set(i,map.size);
   for(const [k,stride] of Object.entries(channels))if(out[k])for(let j=0;j<stride;j++)out[k].push(data[k][i*stride+j]);
  }
  out.indices.push(map.get(i));
 }
 return out;
}
