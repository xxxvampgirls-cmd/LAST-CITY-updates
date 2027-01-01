// Opt-in visual-only removal of redundant magenta ornaments at the two existing energy quarries.
// Do not change the actual camp floor, ore kit, compass/AI, loot, collision, nav or positions.
const SITES=[{owner:0,cx:1490,cy:770,x:1415.4171875801117,y:747.1657255087938,angle:3.438691207011824,seed:752.9583064092432},{owner:1,cx:1510,cy:2230,x:1584.5828124198883,y:2252.834274491206,angle:.2970985534220305,seed:1197.041693590757}];
const same=(x,y)=>Math.abs(x-y)<1e-7;
export function prepareQuarryDecorVisibility(w,batches,{enabled=false}={}){
 const hold=reason=>({ok:false,reason,hide:()=>false});
 const camp=s=>w.camps?.filter(c=>c.owner===s.owner&&c.name==='Энергоголем'&&c.type==='blue'&&same((c.home||c).x,s.cx)&&same((c.home||c).y,s.cy))||[];
 if(!enabled)return hold('default-off');
 if(w.index!==0||w.size!==3000||SITES.some(s=>camp(s).length!==1))return hold('exact real energy-quarry owner pair absent');
 const owned=batches.filter(b=>b.key==='amethyst'&&b.mesh?.name==='classic / amethyst');
 if(owned.length!==1)return hold('exact existing amethyst batch absent');
 const b=owned[0];
 if(b.ghost||b.far||b.light||b.wind||!b.mesh.geometry||!b.mesh.material||!Array.isArray(b.items)||!Array.isArray(b.shown))return hold('unexpected amethyst renderer ownership');
 const match=(a,s)=>a.asset==='amethyst'&&a.r===11&&a.height===19&&same(a.x,s.x)&&same(a.y,s.y)&&same(a.angle,s.angle)&&same(a.seed,s.seed)&&a.matrix?.length===16&&a.matrix.every(Number.isFinite);
 const found=SITES.map(s=>b.items.filter(a=>match(a,s)));
 if(found.some(x=>x.length!==1)||found[0][0]===found[1][0])return hold('exact authored decorative pair missing');
 const rows=found.map(x=>x[0]),ids=new Set(rows),m=b.mesh.material,g=b.mesh.geometry,prev=b.items.slice(),matrix=rows.map(a=>Array.from(a.matrix));
 const valid=()=>b.mesh.material===m&&b.mesh.geometry===g&&b.items.length===prev.length&&b.items.every((a,i)=>a===prev[i])&&rows.every((a,i)=>a.matrix.length===16&&a.matrix.every((x,j)=>x===matrix[i][j]))&&!b.ghost&&!b.far&&!b.light;
 let active=false;
 return {ok:true,hide(batch,a){return active&&batch===b&&ids.has(a);},set(on){if(typeof on!=='boolean'||!valid()){active=false;return false;}active=on;return true;},status(){return {ok:valid(),active,batch:b.key,items:b.items.length,visible:b.shown.length,indices:b.mesh.getTotalIndices(),targets:rows.map((a,i)=>({owner:SITES[i].owner,x:a.x,y:a.y,matrix:matrix[i],sourceVisible:b.shown.includes(a)})),materialSame:b.mesh.material===m,geometrySame:b.mesh.geometry===g};}};
}
