// Read-only two-site native support diagnostic. Must run after actual rendered
// camera frame where requested target's ordinary ruin is a visible thin instance.
// No scene, buffer, model, transform, nav or collision changes.
export const MIRROR_CONTACT_SITES=Object.freeze([
 Object.freeze({id:'static:ruin:1770:2184',x:1770,z:2184,r:28.48,matrix:[-13.001605446452183,0,-2.8579039532141732,0,0,17.838080764571664,0,0,2.8579039532141732,0,-13.001605446452183,0,1770,38.30411445617677,2184,1]}),
 Object.freeze({id:'static:ruin:1677.7745160303805:2085.358375758336',x:1677.7745160303805,z:2085.358375758336,r:37.38,matrix:[-15.854910845067327,0,7.3411587820901065,0,0,23.41248100350031,0,0,-7.3411587820901065,0,-15.854910845067327,0,1677.7745160303805,34.563559434335026,2085.358375758336,1]})
]);
const finite=Number.isFinite,near=(x,y,t=1e-5)=>finite(x)&&Math.abs(x-y)<=t;
const world=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const reject=(reason,extra={})=>({ok:false,reason,...extra});
function signature(P,I){
 if(P?.length!==4572*3||I?.length!==1572*3)return false;
 let sum=0,squares=0;for(let i=0;i<P.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const x=P[i+k];if(!finite(x))return false;h=Math.imul(h^Math.round((k===1?x:Math.abs(x))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}if(sum!==3378673721||squares!==1574164409)return false;
 const corners=new Set(),planes=new Map();for(let j=0;j<36;j+=3){const v=Array.from(I.slice(j,j+3),i=>Array.from(P.slice(i*3,i*3+3)));if(v.some(p=>!near(Math.abs(p[0]),2.225)||!near(Math.abs(p[2]),1.975)||!(near(p[1],0)||near(p[1],.42))))return false;for(const p of v)corners.add([Math.sign(p[0]),near(p[1],0)?0:1,Math.sign(p[2])].join(','));const axes=[0,1,2].filter(k=>v.every(p=>near(p[k],v[0][k])));if(axes.length!==1)return false;const k=axes[0],key=k+':'+(k===1?Math.round(v[0][k]*100):Math.sign(v[0][k]));planes.set(key,(planes.get(key)||0)+1)}
 return corners.size===8&&planes.size===6&&[...planes.values()].every(n=>n===2);
}
export function captureMirrorRuinContact({B,scene,w,batches,createTerrain,siteId}){
 const S=MIRROR_CONTACT_SITES.find(q=>q.id===siteId);if(!S||w?.index!==0||w.size!==3000||typeof createTerrain!=='function')return reject('unsupported exact site/world');
 const matches=[];for(const b of batches||[])for(const a of b.items||[])if(a.asset==='ruin'&&Math.hypot(a.x-S.x,a.y-S.z)<.001)matches.push({b,a});
 if(matches.length!==1)return reject('source site absent or ambiguous',{siteId,matches:matches.length});const {b,a}=matches[0],mesh=b.mesh;
 if(b.key!=='ruin'||mesh?.name!=='classic / ruin'||!near(a.r,S.r)||!a.matrix||a.matrix.length!==16||!a.matrix.every((v,i)=>near(v,S.matrix[i],.003)))return reject('ordinary source transform drift',{siteId,key:b.key,name:mesh?.name,matrix:a.matrix});
 const P=mesh.getVerticesData(B.VertexBuffer.PositionKind),I=mesh.getIndices();if(!signature(P,I))return reject('ordinary plinth source signature mismatch',{siteId,vertices:P?.length/3,triangles:I?.length/3});
 const i=b.shown?.indexOf(a)??-1,count=mesh.thinInstanceCount,storage=mesh._thinInstanceDataStorage?.matrixData;
 if(i<0||i>=count||count!==b.shown?.length||!mesh.isEnabled()||!(storage instanceof Float32Array)||storage.length<count*16)return reject('target not rendered in active thin-instance buffer; use legal closer camera',{siteId,index:i,count});
 const matrix=Array.from(storage.subarray(i*16,(i+1)*16));if(matrix.some((v,j)=>!near(v,Math.fround(a.matrix[j]),.000001)))return reject('active instance matrix mismatch',{siteId,matrix,planned:a.matrix});
 const parent=Array.from(mesh.getWorldMatrix().m);if(parent.length!==16||parent.some((x,j)=>!near(x,j%5===0?1:0)))return reject('unexpected parent matrix',{siteId,parent});
 // Existing native probe is actual rendered terrain triangle barycentric height;
 // never substitute analytic valley.land if rendered triangles are missing.
 const native=createTerrain(B,scene,{x:S.x,z:S.z,radius:130});if(!native?.terrainMeshes?.length||typeof native.height!=='function')return reject('native terrain unavailable',{siteId});
 const sx=Math.hypot(matrix[0],matrix[2]),sz=Math.hypot(matrix[8],matrix[10]),nx=Math.ceil(4.45*sx/2.5),nz=Math.ceil(3.95*sz/2.5);
 const samples=[],bottomActual=[];for(let j=0;j<36;j++)if(near(P[I[j]*3+1],0))bottomActual.push([P[I[j]*3],P[I[j]*3+2]]);
 for(let ix=0;ix<=nx;ix++)for(let iz=0;iz<=nz;iz++){const localX=-2.225+4.45*ix/nx,localZ=-1.975+3.95*iz/nz,[x,y,z]=world(matrix,localX,0,localZ),h=native.height(x,z),kind=(ix===0||ix===nx)&&(iz===0||iz===nz)?'bottom-corner':ix===0||ix===nx||iz===0||iz===nz?'bottom-edge':'bottom-footprint';
 if(!finite(h))return reject('missing native footprint height',{siteId,x,z,samplesCompleted:samples.length,terrainMeshes:native.terrainMeshes});
 samples.push({kind,x,z,supportY:y,terrainY:h,gap:y-h,local:[localX,0,localZ]});}
 const cornerExact=samples.filter(q=>q.kind==='bottom-corner').every(q=>bottomActual.some(p=>near(p[0],q.local[0])&&near(p[1],q.local[2])));if(!cornerExact)return reject('source bottom corner witness mismatch',{siteId});
 const min=samples.reduce((a,b)=>a.gap<b.gap?a:b),max=samples.reduce((a,b)=>a.gap>b.gap?a:b),edge=samples.filter(q=>q.kind!=='bottom-footprint'),floorY=matrix[13]+.42*matrix[5],maxTerrain=Math.max(...samples.map(q=>q.terrainY));
 return {ok:true,siteId,scope:'visible thin-instance CPU render matrix + actual native rendered terrain triangles; no GPU readback/collision inference',mesh:mesh.name,sourceVertices:P.length/3,sourceTriangles:I.length/3,sourceMatrix:Array.from(a.matrix),matrix,thinInstanceIndex:i,thinInstanceCount:count,terrainMeshes:native.terrainMeshes,frameId:scene.getFrameId?.(),sampleStepMax:2.5,sampleCount:samples.length,edgeSampleCount:edge.length,positiveGapCount:samples.filter(q=>q.gap>.1).length,maximumBottomGap:max.gap,minimumBottomGap:min.gap,maxEdgeGap:Math.max(...edge.map(q=>q.gap)),maxCornerGap:Math.max(...samples.filter(q=>q.kind==='bottom-corner').map(q=>q.gap)),floorWorldY:floorY,floorClearanceOverHighestTerrain:floorY-maxTerrain,mostExposed:max,deepest:min,samples};
}
