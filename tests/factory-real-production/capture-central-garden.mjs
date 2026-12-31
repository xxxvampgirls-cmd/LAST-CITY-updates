// Native two-boot comparison; same source files, only startup opt-in differs.
// The paint is before existing ground bake; no fake runtime texture toggle.
export const TOWER_GARDEN_SITES=Object.freeze([
 {id:'central-allied',x:1242.389321881345,y:1757.610678118655,yaw:-Math.PI/4,pitch:8,zoom:.78,target:{x:1313.1,y:1686.9}},
 {id:'central-enemy',x:1757.610678118655,y:1242.389321881345,yaw:3*Math.PI/4,pitch:8,zoom:.78,target:{x:1686.9,y:1313.1}}
]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=a=>a.every(Number.isFinite);
const matrixParity=(a,b)=>a.length===16&&b.length===16&&finite(a)&&finite(b)&&a.slice(0,12).every((x,i)=>Math.abs(x-b[i])<1e-6)&&a[15]===b[15];
export async function captureGardenPass(page,dir,commit,capture,captureCheckpoints,{pass='A',sites=[TOWER_GARDEN_SITES[0]],phases=[['day',150],['night',390]],modes=[false,true]}={}){
 if(!['A','B'].includes(pass))throw Error('two boot pass A or B required');
 const collect=page.evaluate(()=>{
  if(!inMatch||over||assetLoading||!alive(player)||!window.centralTowerGardenNativeWitness)throw Error('real garden match unavailable');
  const witness=window.centralTowerGardenNativeWitness();if(!witness?.ok)throw Error(witness?.reason||'native row witness missing');
  const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),inCover({x,y})]);
  return {witness,nav,heroRadius:heroRadius(player),time,heroes:heroes.length,minions:minions.length};
 });
 const before=await collect;
 if(before.witness.active!==(pass==='B'))throw Error('wrong boot garden flag '+pass);
 const frames=await captureCheckpoints(page,dir,commit,capture,{sites,phases,modes,lanes:[{id:pass,apply:async()=>{}}]});
 const after=await page.evaluate(()=>window.centralTowerGardenNativeWitness());
 if(!after?.ok||!same(after.targets,before.witness.targets)||!same(after.otherRows,before.witness.otherRows))throw Error('garden authored rows drifted during capture');
 return {pass,...before,frames,after};
}
export function compareGardenPasses(a,b){
 const A=a?.witness,B=b?.witness;if(a?.pass!=='A'||b?.pass!=='B'||!A?.ok||!B?.ok||A.active||!B.active||A.targets.length!==16||B.targets.length!==16)return {status:'HOLD',reason:'missing two native boots and exact sixteen authored rows'};
 const expected=same(A.expected,B.expected);
 const rowKeys=expected&&A.targets.every((x,i)=>{const y=B.targets[i],p=A.expected[i];return x.asset===p.asset&&y.asset===p.asset&&Math.hypot(x.x-p.before[0],x.y-p.before[1])<.001&&Math.hypot(y.x-p.after[0],y.y-p.after[1])<.001&&['asset','key','r','height','angle','seed','renderRadius','renderHeight','vertices'].every(k=>x[k]===y[k])&&same(x.lods,y.lods)&&matrixParity(x.matrix,y.matrix)&&Math.abs((y.matrix[12]-x.matrix[12])-(y.x-x.x))<1e-5&&Math.abs((y.matrix[14]-x.matrix[14])-(y.y-x.y))<1e-5&&Math.abs((y.matrix[13]-x.matrix[13])-(y.renderGround-x.renderGround))<1e-5});
 const otherRows=same(A.otherRows,B.otherRows)&&A.sourceLayoutCount===B.sourceLayoutCount,geometry=same(A.geometry,B.geometry),resources=same(A.resources,B.resources),navigation=a.nav.length===841&&b.nav.length===841&&a.heroRadius===b.heroRadius&&same(a.nav,b.nav);
 const keyed=rows=>new Map(rows.map(x=>[(x.site||x.checkpoint?.site)+'/'+x.phase+'/'+x.camera?.mode,x]));const bm=keyed(b.frames||[]);
 const pairs=(a.frames||[]).map(x=>[x,bm.get((x.site||x.checkpoint?.site)+'/'+x.phase+'/'+x.camera?.mode)]);
 const captureContext=pairs.length>=2&&pairs.length===bm.size&&pairs.every(([x,y])=>x.native&&y?.native&&x.commit===y.commit&&x.time===y.time&&x.phase===y.phase&&x.backend===y.backend&&x.zoom===y.zoom&&x.quality===y.quality&&x.dpr===y.dpr&&same(x.actor,y.actor)&&same(x.camera,y.camera)&&same(x.light,y.light)&&same(x.resolution,y.resolution)&&same(x.viewport,y.viewport));
 const counters=pairs.length>=2&&pairs.every(([x,y])=>Number.isFinite(x.draws)&&x.draws===y?.draws&&Number.isFinite(x.indices)&&x.indices===y?.indices);
 const changed=pairs.some(([x,y])=>x.sha256!==y?.sha256);
 // Separate boots can differ in unrelated actor simulation or counters. No strict
 // native acceptance without exact context and counters; visible difference alone irrelevant.
 const gates={expected,rowKeys,otherRows,geometry,resources,navigation,captureContext,counters,changed};return {status:Object.values(gates).every(Boolean)?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,limits:'Two controlled actual game boots, no pixel rollback claim, no physical FPS or art acceptance'};
}
