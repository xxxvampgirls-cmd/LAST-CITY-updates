// Fix exact four wet reed instance transforms only. Actual mesh was raw grass
// in 1405 despite reed-focal group name (24/24 native root points matched).
const TOKENS=new Set(['0.23:1:1','0.23:1:2','0.77:1:1','0.77:1:2']);
const f32equal=(a,b)=>a?.length===b.length&&Array.from(a).every((v,i)=>Math.abs(Math.fround(v)-Math.fround(b[i]))<2e-7);
const fp=v=>{const s=JSON.stringify(v);let a=2166136261,b=0x9e3779b9;for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
export function planWetReedAnchor({positions,raw,info,items,report}){
 const hold=reason=>({ok:false,applied:false,reason});
 try{
 if(fp([raw.bounds,Array.from(raw.positions),raw.levels.map(x=>Array.from(x))])!=='5586:9d1d19d9:df60a519')return hold('exact grass source drift');
 const [[lx,ly,lz],[hx,hy,hz]]=raw.bounds,cx=(lx+hx)*.5,cz=(lz+hz)*.5;
 if(Math.abs(info.cx-cx)>1e-6||Math.abs(info.cz-cz)>1e-6||Math.abs(info.minY-ly)>1e-6)return hold('grass source center/datum drift');
 const selected=items.filter(a=>a.shoreRootReed===true);
 if(selected.length!==4||new Set(selected.map(a=>a.shoreToken)).size!==4||selected.some(a=>!TOKENS.has(a.shoreToken)))return hold('four exact wet reed rows required');
 for(const a of selected){const q=report.find(p=>p.token===a.shoreToken);if(!q?.reed||a.asset!=='grass'||a.x!==q.x||a.y!==q.z||a.base!==q.baseAfter)return hold('wet reed source plan mismatch');}
 const expected=Array.from(raw.positions,(v,i)=>i%3===0?cx+(v-cx)*.46:i%3===2?cz+(v-cz)*.46:v);
 const mode=f32equal(positions,raw.positions)?'raw-native-grass':f32equal(positions,expected)?'already-compressed-reed':null;
 if(!mode)return hold('unknown actual reed mesh geometry');
 const factor=mode==='raw-native-grass'?.46:1;
 return {ok:true,applied:true,mode,factor,pivotY:ly,tokens:selected.map(a=>a.shoreToken),report:{mode,factor,pivotY:ly,count:selected.length,addedTriangles:0,addedDraws:0,unchangedHeight:true}};
 }catch(e){return hold(String(e.message||e))}
}
// Existing shear about exact lowest local plane, not model-space origin.
// Only x/z translation change; lowest authored root plane remains invariant.
export function anchorWetWind(matrix,offset,base,pivotY){
 matrix[offset+12]=base[12]-matrix[offset+4]*pivotY;
 matrix[offset+14]=base[14]-matrix[offset+6]*pivotY;
}
