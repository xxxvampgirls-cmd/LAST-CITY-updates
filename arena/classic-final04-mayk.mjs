// Mapping only: original Classic animation channels and event timing remain authoritative.
export function channelMap(bones,sides){
 if(sides.length!==2||!sides.includes('L')||!sides.includes('R'))throw Error('invalid sides');
 const names=['pelvis','spine','chest','neck','head'];
 for(const side of sides)for(const part of ['upperarm','forearm','hand','thigh','shin','foot'])names.push(part+'.'+side);
 const exists=new Set(bones.map(b=>b.name));for(const n of names)if(!exists.has(n))throw Error('Missing MAYK joint '+n);
 const map=new Map(names.map((n,i)=>[n,i]));map.set('root',0);
 for(const side of sides){map.set('clavicle.'+side,2);for(const [part,parent] of [['toe','foot'],['socket','hand'],['IK_hand','hand'],['IK_foot','foot']])map.set(part+'.'+side,map.get(parent+'.'+side))}
 const table=new Map(bones.map(b=>[b.index,map.get(b.name)]));return {names,table};
}
export function mapWeights(table,primaryIds,primaryWeights,extraIds=null,extraWeights=null){
 if(primaryIds.length!==primaryWeights.length||primaryIds.length%4)throw Error('invalid primary weights');
 const ids=new Float32Array(primaryIds.length),weights=new Float32Array(ids.length);
 for(const [ix,w] of [[primaryIds,primaryWeights],[extraIds,extraWeights]]){
  if(!w)continue;if(!ix||ix.length!==w.length||w.length!==ids.length)throw Error('invalid secondary weights');
  for(let j=0;j<w.length;j++){
   if(!Number.isFinite(w[j])||w[j]<0)throw Error('invalid influence');
   if(w[j]===0)continue;
   const id=table.get(ix[j]);if(id==null)throw Error('Unknown MAYK influence');
   const start=j-j%4;let k=start;while(k<start+4&&weights[k]&&ids[k]!==id)k++;
   if(k===start+4)throw Error('More than four mapped MAYK influences');
   ids[k]=id;weights[k]+=w[j];
  }
 }
 for(let i=0;i<weights.length;i+=4)if(Math.abs(weights[i]+weights[i+1]+weights[i+2]+weights[i+3]-1)>.001)throw Error('Invalid MAYK weights');
 return {ids,weights};
}
export function importedMaykPivots(B,m,pts){
 const sk=m.skeleton,K=B.VertexBuffer,world=m.getWorldMatrix();
 sk.computeAbsoluteMatrices(true);
 const pivots=new Map(sk.bones.map(b=>[b.name,b.getAbsoluteTransform().getTranslation()]));
 if(!pivots.has('thigh.R')||!pivots.has('thigh.L'))throw Error('Missing MAYK hips');
 const sides=['R','L'].sort((a,b)=>B.Vector3.TransformCoordinates(pivots.get('thigh.'+a),world).x-B.Vector3.TransformCoordinates(pivots.get('thigh.'+b),world).x);
 const {names,table}=channelMap(sk.bones.map(b=>({name:b.name,index:b.getIndex()})),sides);
 names.forEach((name,i)=>{pts[i]=pivots.get(name).clone()});
 return mapWeights(table,m.getVerticesData(K.MatricesIndicesKind),m.getVerticesData(K.MatricesWeightsKind),m.getVerticesData(K.MatricesIndicesExtraKind),m.getVerticesData(K.MatricesWeightsExtraKind));
}
