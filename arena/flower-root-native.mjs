// Diagnostic only. Exact existing open-verge bloom pair, no render writes.
import {surfaceSampler, transform} from './wet-contact-native.mjs?v=1';
export const TARGETS=Object.freeze([
 {i:1809,x:1116.2879062139127,y:2095.1657495788677,angle:2.003531728241568,seed:970.306599880282,gardenSourceX:248.80424860776264,gardenSourceY:347.31450846187204},
 {i:1810,x:1883.7120937860873,y:904.8342504211323,angle:5.145124381831361,seed:979.693400119718,gardenSourceX:2751.1957513922375,gardenSourceY:2652.685491538128}
]);
const common={asset:'flower',decorative:true,gardenComplex:3,gardenRole:'low-flower-edge',gardenSourceR:10.490433198167011,height:17.864954435732216,integrated:'open-verge-bloom',integratedHeightScale:.6727842574939132,r:10.606357262004167};
export function matchesFlowerTarget(a,t){
 const {i,...fields}=t;return Object.entries({...common,...fields}).every(([k,v])=>a?.[k]===v)&&a.base==null&&a.gardenSink==null;
}
const matrix=m=>Array.from(m?.m||m?.asArray?.()||m||[]),valid=m=>m.length===16&&m.every(Number.isFinite);
const identity=m=>valid(m)&&m.every((v,i)=>Math.abs(v-(i%5===0?1:0))<1e-8);
const same=(a,b)=>a?.length===b?.length&&Array.from(a).every((v,i)=>Object.is(v,b[i]));
const fp=v=>{const s=JSON.stringify(v);let a=2166136261,b=0x9e3779b9;for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':');};
export const sourceFingerprint=m=>fp([m.bounds,Array.from(m.positions),m.levels.map(x=>Array.from(x))]);
export function witnesses(P,I,M,ground) {
 if(!P?.length||!I?.length||!valid(M)||I.length%3||I.some(i=>!Number.isInteger(i)||i<0||i>=P.length/3))throw Error('invalid native flower geometry');
 let lo=Infinity,hi=-Infinity;for(let i=1;i<P.length;i+=3){lo=Math.min(lo,P[i]);hi=Math.max(hi,P[i]);}
 const cut=lo+.025*(hi-lo),low=new Set([...new Set(I)].filter(i=>P[i*3+1]<=cut)),pts=[],edges=new Set();
 const tr=i=>transform(M,Array.from(P.slice(i*3,i*3+3)));
 for(const i of low)pts.push(tr(i));
 for(let i=0;i<I.length;i+=3)for(let j=0;j<3;j++){const a=I[i+j],b=I[i+(j+1)%3];if(a===b||!low.has(a)||!low.has(b))continue;const e=[Math.min(a,b),Math.max(a,b)].join(':');if(edges.has(e))continue;edges.add(e);const A=tr(a),B=tr(b),n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/2);for(let k=1;k<n;k++)pts.push(A.map((v,i)=>v+(B[i]-v)*k/n));}
 const rows=pts.map(([x,y,z])=>{const g=ground(x,z);return {x,y,z,ground:g?.y??null,mesh:g?.name??null,gap:g?y-g.y:null};});
 const gaps=rows.map(q=>q.gap).filter(Number.isFinite);
 return {count:rows.length,missing:rows.length-gaps.length,min:gaps.length?Math.min(...gaps):null,max:gaps.length?Math.max(...gaps):null,positive:gaps.filter(g=>g>.65).length,rows};
}
export function captureFlowerRoots(B,scene,batches,raw){
 const hold=reason=>({ok:false,applied:false,reason,rows:[]});
 try{
 if(sourceFingerprint(raw)!=='8962:b06e8aeb:80a0aa8f')return hold('packed flower fingerprint drift');
 const sites=TARGETS.map(t=>({x:t.x,z:t.y}));
 const terrain=scene.meshes.filter(m=>/^garden sector /.test(m.name));
 if(!terrain.length)return hold('native terrain owners absent');
 const ground=surfaceSampler(terrain.map(m=>({name:m.name,positions:m.getVerticesData(B.VertexBuffer.PositionKind),indices:m.getIndices(),matrix:matrix(m.getWorldMatrix())})),sites);
 const rows=[];
 for(const t of TARGETS){
 const found=batches.flatMap(b=>b.items.filter(a=>a.x===t.x&&a.y===t.y).map(a=>({a,b})));
 if(found.length!==1||!matchesFlowerTarget(found[0].a,t))return hold('missing or changed exact authored flower '+t.i);
 const {a,b}=found[0],mesh=b.mesh,P=mesh.getVerticesData(B.VertexBuffer.PositionKind),I=mesh.getIndices(),M=matrix(a.matrix);
 if(b.key!=='flower'||mesh.name!=='classic / flower'||!identity(matrix(mesh.getWorldMatrix()))||!valid(M)||!Array.isArray(b.lods)||b.lods.length!==4)return hold('native flower group drift');
 const nativePackSame=same(P,raw.positions)&&b.lods.every((ix,l)=>same(ix,raw.levels[l]));
 const levels=b.lods.map((ix,l)=>({l,...witnesses(P,ix,M,ground)}));
 const slot=b.shown.indexOf(a),active=slot>=0&&mesh.isEnabled()&&slot<mesh.thinInstanceCount;
 let rendered=null;
 if(active){
 const s=mesh._thinInstanceDataStorage,buf=s?.matrixData;
 if(!(buf instanceof Float32Array)||buf!==b.matrices||!s.matrixBuffer||s.instancesCount!==mesh.thinInstanceCount||buf.length<mesh.thinInstanceCount*16)return hold('upload backing buffer identity/count drift '+t.i);
 const live=Array.from(buf.subarray(slot*16,(slot+1)*16)),support=witnesses(P,I,live,ground);
 rendered={slot,level:b.level,uploadBufferIdentity:true,activeLODMatches:same(I,b.lods[b.level]),matrix:live,support};
 }
 const complete=levels.every(q=>q.count>0&&q.missing===0),allUnsupported=complete&&levels.every(q=>q.min>.65);
 rows.push({token:t.i,authored:[a.x,a.y],sourceMatrix:M,renderGround:a.renderGround,nativePackSame,levels,active,rendered,classification:!complete?'unverified':allUnsupported?'native-static-low-band-unsupported':'native-static-some-support'});
 }
 return {ok:true,applied:false,rows,active:rows.filter(r=>r.active).length,scope:'actual CPU geometry + rendered terrain; uploaded backing bytes when active, no GPU readback; classification is geometric, not automatic visual approval or permission to sink'};
 }catch(e){return hold(String(e.message||e));}
}
