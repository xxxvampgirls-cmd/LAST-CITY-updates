/* Render-only perspective range. Never modify the camera pose, combat visibility,
 * targeting or hit tests. Static citadel shells are derived from real art plans. */
export function distanceView(map,size,pose,optIn){
 const enabled=map===0&&!!pose&&optIn===true&&Number.isFinite(size)&&size>0;
 if(!enabled)return {enabled:false,far:pose?.far??13000,fog:null};
 const far=Math.ceil((Math.hypot(size,size)+500)/100)*100;
 return {enabled:true,far,fog:{start:Math.min(650,pose.far*.48),end:far+400}};
}
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
export function distantLandmarks(bases,pose,view,poses,aspect){
 if(!view.enabled||!pose||!Number.isFinite(aspect)||aspect<=0)return [];
 const halfV=Math.tan(pose.fov/2),halfH=halfV*aspect,rendered=new Set();
 for(const p of poses||[])if(/^base:\d:[01](?:$|:)/.test(p.key))rendered.add(p.x+':'+p.y);
 const result=[];
 for(const b of bases||[]){
  if(![0,1].includes(b.team)||!Number.isFinite(b.x)||!Number.isFinite(b.y)||rendered.has(b.x+':'+b.y))continue;
  // Include a conservative sphere around the actual building, not an overlay or live status.
  const d={x:b.x-pose.eye.x,y:b.y-pose.eye.y,z:90-pose.eye.z},depth=dot(d,pose.forward),r=240;
  if(depth<pose.far-r||depth>view.far+r||Math.abs(dot(d,pose.right))>Math.max(0,depth)*halfH+r||Math.abs(dot(d,pose.up))>Math.max(0,depth)*halfV+r)continue;
  result.push({team:b.team,x:b.x,y:b.y});
 }
 return result;
}
export function mergeFortForms(forms){
 const positions=[],colors=[],indices=[];
 for(const f of forms){const offset=positions.length/3;
  for(let i=0;i<f.positions.length;i++)positions.push(f.positions[i]+f.anchor[i%3]);
  for(const v of f.colors)colors.push(v);
  for(const i of f.indices)indices.push(i+offset);
 }
 return {positions,colors,indices};
}
