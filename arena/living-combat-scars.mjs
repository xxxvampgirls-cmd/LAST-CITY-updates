// Visual history of confirmed local hits and public structural destruction.
const finite=Number.isFinite,TAU=2*Math.PI,MAX=36,SIDES=12;
export function buildBattleScars(records,w,height){
 const positions=[],colors=[],indices=[],normals=[];
 if(w?.index!==0||typeof height!=='function'||!Array.isArray(records))return {positions,colors,indices,normals,count:0};
 let count=0;
 for(const q of records.slice(-MAX)){
  if(!q||![q.x,q.y,q.r,q.seed].every(finite)||q.r<6||q.r>48||!['impact','scorch','rubble'].includes(q.kind))continue;
  const center=[q.x,q.y],ring=[];
  for(let i=0;i<SIDES;i++){const t=i*TAU/SIDES,r=q.r*(.82+.16*Math.sin(i*2.7+q.seed));ring.push([q.x+Math.cos(t)*r,q.y+Math.sin(t)*r]);}
  const pts=[center,...ring],samples=[];
  for(const [x,z] of pts){if(Math.min(x,z,w.size-x,w.size-z)<4||w.river?.blocked?.(x,z)){break}let y;try{y=height(x,z)}catch{break}if(!finite(y)||y<-.1)break;samples.push([x,y+.48,z]);}
  if(samples.length!==pts.length||Math.max(...samples.map(p=>p[1]))-Math.min(...samples.map(p=>p[1]))>12)continue;
  const base=positions.length/3,tint=q.kind==='scorch'?[.16,.105,.075,.62]:q.kind==='rubble'?[.39,.32,.23,.51]:[.27,.24,.19,.38];
  for(let i=0;i<samples.length;i++){positions.push(...samples[i]);normals.push(0,1,0);colors.push(tint[0],tint[1],tint[2],i===0?tint[3]:0);}
  for(let i=0;i<SIDES;i++)indices.push(base,base+1+(i+1)%SIDES,base+1+i);count++;
 }
 return {positions,colors,indices,normals,count};
}
export function createBattleScarRenderer(B,scene){
 const mesh=new B.Mesh('Living combat / terrain history',scene),material=new B.StandardMaterial('Living combat / ground scars',scene);
 material.disableLighting=true;material.diffuseColor=B.Color3.White();material.specularColor=B.Color3.Black();material.backFaceCulling=false;material.disableDepthWrite=true;material.transparencyMode=B.Material.MATERIAL_ALPHABLEND;
 mesh.material=material;mesh.isPickable=false;mesh.hasVertexAlpha=true;mesh.useVertexColors=true;mesh.setEnabled(false);let revision=null,count=0;
 return {update(v,w,height){const records=v.battleScars;if(!records||w.index!==0||v.quietLight===true){mesh.setEnabled(false);return}const key=String(v.battleScarSerial)+':'+String(v.battleScarRevision);if(key!==revision){const d=buildBattleScars(records,w,height);count=d.count;revision=key;if(count){const vd=new B.VertexData();vd.positions=d.positions;vd.normals=d.normals;vd.colors=d.colors;vd.indices=d.indices;vd.applyToMesh(mesh,true);}}mesh.setEnabled(count>0);},info:()=>({count,triangles:count*SIDES}),dispose(){mesh.dispose();material.dispose();}};
}
