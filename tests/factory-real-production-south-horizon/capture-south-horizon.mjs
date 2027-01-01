import {vertexKinds} from './native-geometry-witness.mjs';
const matrix=[22.5216121673584,0,-28.608402252197266,0,0,36.409664154052734,0,0,28.608402252197266,0,22.5216121673584,0,2540.0400390625,-4,3178.894775390625,1];
const hash=(values,integer=false)=>{const typed=integer?Uint32Array.from(values):Float32Array.from(values),bytes=new Uint8Array(typed.buffer);let h=2166136261,k=0x9e3779b9;for(const b of bytes){h=Math.imul(h^b,16777619);k=Math.imul((k+b)^0x9e3779b9,2246822519);}return [typed.length,(h>>>0).toString(16),(k>>>0).toString(16)].join(':');};
export function captureSouthHorizon(B,scene,inspect){
 const hold=reason=>({ok:false,reason});try{
 const status=inspect?.()?.status;if(!status)return hold('actual world status missing');
 const rs=scene.meshes.filter(m=>m.name==='cedar ridges'),ls=scene.meshes.filter(m=>m.name==='classic / limestone'),gs=scene.meshes.filter(m=>m.name==='canopy fade limestone');
 if(rs.length!==1||ls.length!==1||gs.length!==1)return hold('exact native ridge and limestone batches missing');
 const ridge=rs[0],stone=ls[0],ghost=gs[0],active=scene.getActiveMeshes(),visible=m=>{for(let i=0;i<active.length;i++)if(active.data[i]===m)return m.isEnabled()&&m.isVisible;return false;};
 const attrs=vertexKinds(ridge);if(attrs.join(',')!=='color,normal,position')return hold('ridge unexpected streams');
 const P=Array.from(ridge.getVerticesData(B.VertexBuffer.PositionKind)),N=Array.from(ridge.getVerticesData(B.VertexBuffer.NormalKind)),C=Array.from(ridge.getVerticesData(B.VertexBuffer.ColorKind)),I=Array.from(ridge.getIndices());
 if(P.length%3||N.length!==P.length||C.length!==P.length/3*4||I.length%3||I.some(x=>x<0||x>=P.length/3||!Number.isInteger(x)))return hold('ridge native streams invalid');
 const stage=status.southHorizonCap??null,applied=stage?.ok===true&&stage?.applied===true,cap=applied?stage.report:null;
 const baseVertexCount=P.length/3-(applied?120:0),baseIndexCount=I.length-(applied?312:0);
 const prefix={positions:hash(P.slice(0,baseVertexCount*3)),normals:hash(N.slice(0,baseVertexCount*3)),colors:hash(C.slice(0,baseVertexCount*4)),indices:hash(I.slice(0,baseIndexCount),true)};
 const appended=applied?{vertices:P.length/3-baseVertexCount,indices:I.length-baseIndexCount,minZ:Math.min(...P.slice(baseVertexCount*3).filter((_,i)=>i%3===2)),newIndicesOnly:I.slice(baseIndexCount).every(i=>i>=baseVertexCount),finiteNormals:N.slice(baseVertexCount*3).every(Number.isFinite)}:null;
 const read=m=>{const n=m.thinInstanceCount||0,raw=m._thinInstanceDataStorage?.matrixData;if(n&&(!raw||raw.length<n*16))throw Error('native matrix storage unavailable '+m.name);const rows=Array.from({length:n},(_,i)=>Array.from(raw.slice(i*16,i*16+16)));const target=rows.filter(a=>a.every((x,i)=>Math.fround(x)===matrix[i]));const other=rows.filter(a=>!a.every((x,i)=>Math.fround(x)===matrix[i]));return {name:m.name,material:m.material?.name,indices:m.getTotalIndices(),count:n,target:target.length,targetVisible:visible(m)?target.length:0,other:other.map(JSON.stringify).sort(),visible:visible(m),collision:m.checkCollisions,pickable:m.isPickable,attrs:vertexKinds(m)};};
 return {ok:true,stage,localContact:{ok:status.localContact?.ok??null,reason:status.localContact?.reason??null},ridge:{name:ridge.name,material:ridge.material?.name,attrs,visible:visible(ridge),collision:ridge.checkCollisions,pickable:ridge.isPickable,matrix:Array.from(ridge.getWorldMatrix().m),vertices:P.length/3,indices:I.length,baseVertexCount,baseIndexCount,prefix,appended},stone:read(stone),ghost:read(ghost),cap};
 }catch(e){return hold(String(e.message||e));}
}
