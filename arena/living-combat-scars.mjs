// Visual history of confirmed local hits and public structural destruction.
const finite=Number.isFinite,TAU=2*Math.PI,MAX=36,SIDES=12;
const timed=q=>q.kind!=='rubble'&&finite(q.fadeAt)&&finite(q.endAt)&&q.endAt>q.fadeAt;
const opacity=(q,now)=>timed(q)?Math.max(0,Math.min(1,(q.endAt-now)/(q.endAt-q.fadeAt))):1;
export function buildBattleScars(records,w,height,now=0){
 const positions=[],colors=[],indices=[],normals=[],fades=[];
 now=finite(now)?now:0;
 if(w?.index!==0||typeof height!=='function'||!Array.isArray(records))return {positions,colors,indices,normals,fades,count:0};
 let count=0;
 for(const q of records.slice(-MAX)){
  if(!q||![q.x,q.y,q.r,q.seed].every(finite)||q.r<6||q.r>48||!['impact','scorch','rubble'].includes(q.kind))continue;
  const alpha=opacity(q,now);if(alpha<=0)continue;
  // Burn marks use the same 12 triangles as the original fan: eight for
  // the soot silhouette, four for two irregular tapering ember fissures.
  // scorchPlain is only used by matched QA comparisons of the exact old recipe.
  const burn=q.kind==='scorch'&&q.scorchPlain!==true,sides=burn?8:SIDES;
  const center=[q.x,q.y],pts=[center],pigments=[];
  const tint=q.kind==='scorch'?[.16,.105,.075,.62]:q.kind==='rubble'?[.39,.32,.23,.51]:[.27,.24,.19,.38];
  pigments.push(tint);
  for(let i=0;i<sides;i++){const t=i*TAU/sides,r=q.r*(.82+.16*Math.sin(i*2.7+q.seed));pts.push([q.x+Math.cos(t)*r,q.y+Math.sin(t)*r]);pigments.push([tint[0],tint[1],tint[2],0]);}
  if(burn)for(let branch=0;branch<2;branch++){
   const a=q.seed+branch*Math.PI+Math.sin(q.seed+branch)*.22,b=a+(branch?-.32:.34);
   const points=[[q.x+q.r*.06*Math.cos(a),q.y+q.r*.06*Math.sin(a)],[q.x+q.r*.42*Math.cos(a),q.y+q.r*.42*Math.sin(a)],[q.x+q.r*.78*Math.cos(b),q.y+q.r*.78*Math.sin(b)]];
   for(let k=0;k<2;k++){
    const from=points[k],to=points[k+1],angle=Math.atan2(to[1]-from[1],to[0]-from[0]),width=q.r*(k?.055:.10);
    pts.push([from[0]-width*Math.sin(angle),from[1]+width*Math.cos(angle)],[from[0]+width*Math.sin(angle),from[1]-width*Math.cos(angle)],to);
    pigments.push([.76,.22,.08,.62],[.90,.42,.12,.68],[.68,.19,.055,k?.20:.46]);
   }
  }
  // Retain the exact original twelve perimeter probes, even though eight
  // perimeter vertices are rendered. New fissure samples are checked too.
  const probes=pts.slice();
  if(burn)for(let i=0;i<SIDES;i++){const t=i*TAU/SIDES,r=q.r*(.82+.16*Math.sin(i*2.7+q.seed));probes.push([q.x+Math.cos(t)*r,q.y+Math.sin(t)*r]);}
  const samples=[],heights=[];
  for(let i=0;i<probes.length;i++){const [x,z]=probes[i];if(Math.min(x,z,w.size-x,w.size-z)<4||w.river?.blocked?.(x,z)){break}let y;try{y=height(x,z)}catch{break}if(!finite(y)||y<-.1)break;const lifted=y+(i<pts.length&&i>sides?.55:.48);heights.push(lifted);if(i<pts.length)samples.push([x,lifted,z]);}
  if(heights.length!==probes.length||Math.max(...heights)-Math.min(...heights)>12)continue;
  const base=positions.length/3;
  for(let i=0;i<samples.length;i++){positions.push(...samples[i]);normals.push(0,1,0);const p=pigments[i];colors.push(p[0],p[1],p[2],p[3]*alpha);if(timed(q)&&p[3]>0)fades.push({q,at:(base+i)*4+3,alpha:p[3]});}
  for(let i=0;i<sides;i++)indices.push(base,base+1+(i+1)%sides,base+1+i);
  if(burn)for(let i=0;i<4;i++){const first=base+1+sides+i*3;indices.push(first,first+1,first+2);}
  count++;
 }
 return {positions,colors,indices,normals,fades,count};
}
export function createBattleScarRenderer(B,scene){
 const mesh=new B.Mesh('Living combat / terrain history',scene),material=new B.StandardMaterial('Living combat / ground scars',scene);
 material.disableLighting=true;material.diffuseColor=B.Color3.White();material.specularColor=B.Color3.Black();material.backFaceCulling=false;material.disableDepthWrite=true;material.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
 mesh.material=material;mesh.isPickable=false;mesh.hasVertexAlpha=true;mesh.useVertexColors=true;mesh.setEnabled(false);let revision=null,count=0,colors=[],fades=[],nextExpiry=Infinity,lastColorStep=-1;
 return {update(v,w,height){
  const records=v.battleScars;if(!records||w.index!==0||v.quietLight===true){mesh.setEnabled(false);return}
  const now=finite(v.time)?v.time:0,key=String(v.battleScarSerial)+':'+String(v.battleScarRevision),step=Math.floor(now*4);
  if(key!==revision||now>=nextExpiry){
   const d=buildBattleScars(records,w,height,now);count=d.count;revision=key;colors=d.colors;fades=d.fades;lastColorStep=step;nextExpiry=fades.reduce((t,f)=>Math.min(t,f.q.endAt),Infinity);
   if(count){const vd=new B.VertexData();vd.positions=d.positions;vd.normals=d.normals;vd.colors=colors;vd.indices=d.indices;vd.applyToMesh(mesh,true);}
  }else if(fades.length&&step!==lastColorStep){
   lastColorStep=step;let changed=false;
   for(const f of fades){const a=f.alpha*opacity(f.q,now);if(Math.abs(colors[f.at]-a)>1e-6){colors[f.at]=a;changed=true;}}
   if(changed)mesh.updateVerticesData(B.VertexBuffer.ColorKind,colors,false,false);
  }
  mesh.setEnabled(count>0);
 },info:()=>({count,triangles:count*SIDES}),dispose(){mesh.dispose();material.dispose();}};
}
