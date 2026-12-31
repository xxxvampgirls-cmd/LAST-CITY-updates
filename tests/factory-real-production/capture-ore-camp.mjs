// Native two-boot controlled camera fixture. Same exact source files both boots.
// A oreCampWeathered=0&oreCampApron=0; B both=1. Both QA=1&worldAudit=1,
// both canonical prebake/capture off. No runtime texture undo claim.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const cases=[
 {site:{id:'ore-central-overhead',x:1242.389321881345,y:1757.610678118655,yaw:-Math.PI/4,pitch:8,zoom:.78},third:false},
 {site:{id:'ore-approach-third',x:1245,y:1515,yaw:Math.PI,pitch:8,zoom:.78},third:true}
];
export const ORE_NATIVE_CASES=cases;
const sceneToggle=(page,enabled)=>page.evaluate(value=>{const B=window.BABYLON,canvas=document.getElementById('artScene'),matches=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);if(matches.length!==1||typeof matches[0].animationsEnabled!=='boolean')throw Error('actual animation scene not unique');const s=matches[0],before=s.animationsEnabled;if(value!==null)s.animationsEnabled=value;return {before,after:s.animationsEnabled,animatables:s.animatables.length};},enabled);
const collect=page=>page.evaluate(()=>{
 if(!inMatch||over||assetLoading||!alive(player)||!window.oreCampNativeWitness||!window.oreCampApronInspect)throw Error('actual ore match witness missing');
 const ore=window.oreCampNativeWitness(),apron=window.oreCampApronInspect();if(!ore.ok||!apron.ok)throw Error('native ore/apron guard '+JSON.stringify({ore:ore.rows?.map(q=>({ok:q.ok,floor:q.floor.reason,details:q.details.reason})),apron:apron.reason}));
 const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
 const oreActors=camps.filter(c=>c.name==='Рудный жук').map(c=>({name:c.name,type:c.type,team:c.team,home:c.home?{x:c.home.x,y:c.home.y}:{x:c.x,y:c.y},radius:c.r??c.radius??null,kind:c.kind})).sort((a,b)=>a.home.x-b.home.x);
 const footprints=window.classicFootprints;if(!Array.isArray(footprints)||!footprints.length)throw Error('worldAudit actual footprints unavailable');
 return {ore,apron,nav,heroRadius:heroRadius(player),oreActors,footprints};
});
export async function captureOrePass(page,dir,commit,capture,checkpoints,{pass,readyMs=null,scope=cases}={}){
 if(!['A','B'].includes(pass))throw Error('pass A/B required');const start=await sceneToggle(page,null);if(start.before!==true||!start.animatables)throw Error('original animation clock inactive');
 const before=await collect(page);const active=pass==='B';if(before.ore.rows.some(r=>r.active!==active)||before.apron.applied!==active||before.apron.terrainPrebake)throw Error('wrong exact boot flags');
 const groups=[];try{
  for(const {site,third} of scope)for(const phase of [['day',150],['night',390]]){
   const lanes=[pass+'0',pass+'1'].map(id=>({id,apply:async page=>{await sceneToggle(page,false);}}));
   try{
    const frames=await checkpoints(page,dir,commit,capture,{sites:[site],modes:[third],phases:[phase],lanes});
    if(frames.length!==2||frames.some(x=>x.animationsEnabled!==false||!(x.poseMeshCount>0)))throw Error('native frozen repeated pair missing');
    groups.push({site:site.id,third,phase:phase[0],frames});
   }finally{await sceneToggle(page,true);}
  }
 }finally{await sceneToggle(page,start.before);}
 const final=await sceneToggle(page,null),after=await collect(page);
 return {pass,readyMs,restored:final.before===start.before,before,after,groups};
}
const bySite=rows=>rows.slice().sort((a,b)=>a.center.x-b.center.x);
const geometryEqual=(a,b)=>a.ok&&b.ok&&['vertices','triangles','name','pickable','collision','material'].every(k=>a[k]===b[k])&&['positions','normals','indices','matrix','materialDiffuse','materialEmissive','beforeColors','afterColors'].every(k=>same(a[k],b[k]));
const frameContext=(a,b)=>a.native&&b.native&&a.commit===b.commit&&a.time===b.time&&a.phase===b.phase&&a.backend===b.backend&&a.quality===b.quality&&a.dpr===b.dpr&&a.zoom===b.zoom&&['actor','camera','light','resolution','viewport'].every(k=>same(a[k],b[k]));
export function compareOrePasses(A,B){
 if(A?.pass!=='A'||B?.pass!=='B')return {status:'HOLD',reason:'missing native pair'};
 const a=A.before,b=B.before;const ar=bySite(a.ore.rows),br=bySite(b.ore.rows);
 const exactCenters=[[1115,1515],[1885,1485]],oreGeometry=ar.length===2&&br.length===2&&ar.every((x,i)=>{const y=br[i];return x.ok&&y.ok&&!x.active&&y.active&&x.radius===44&&y.radius===44&&x.triangles===142&&y.triangles===142&&same(x.center,y.center)&&Math.hypot(x.center.x-exactCenters[i][0],x.center.y-exactCenters[i][1])<.001&&geometryEqual(x.floor,y.floor)&&geometryEqual(x.details,y.details)&&x.floor.vertices===92&&x.floor.triangles===44&&x.details.vertices===196&&x.details.triangles===98&&!x.floor.pickable&&!x.details.pickable&&!x.floor.collision&&!x.details.collision});
 const colors=oreGeometry&&ar.every((x,i)=>['floor','details'].every(k=>same(x[k].colors,x[k].beforeColors)&&same(br[i][k].colors,br[i][k].afterColors)&&!same(x[k].colors,br[i][k].colors)));
 const bounds=x=>x.apron.bounds.reduce((n,r)=>n+(r[2]-r[0])*(r[3]-r[1]),0);
 const apron=a.apron.ok&&b.apron.ok&&!a.apron.applied&&b.apron.applied&&same(a.apron.report,b.apron.report)&&same(a.apron.bounds,b.apron.bounds)&&same(a.apron.canvas,b.apron.canvas)&&!a.apron.terrainPrebake&&!b.apron.terrainPrebake&&a.apron.paint.painted===0&&b.apron.paint.painted===2&&b.apron.paint.readbacks===0&&b.apron.paint.boundingPixels===bounds(b);
 const nav=a.nav.length===841&&b.nav.length===841&&a.heroRadius===b.heroRadius&&same(a.nav,b.nav),authority=a.oreActors.length===2&&same(a.oreActors,b.oreActors)&&same(a.footprints,b.footprints);
 const stable=[A,B].every(z=>same(z.before.ore,z.after.ore)&&same(z.before.apron,z.after.apron)&&same(z.before.footprints,z.after.footprints)&&z.restored);
 const resources=same(a.ore.resources,b.ore.resources);
 const key=g=>g.site+'/'+g.third+'/'+g.phase, bm=new Map(B.groups.map(g=>[key(g),g]));const pairs=A.groups.map(g=>[g,bm.get(key(g))]);
 const coverage=pairs.length===4&&bm.size===4&&pairs.every(([x,y])=>x.frames.length===2&&y?.frames.length===2);
 const noOp=coverage&&[A,B].every(p=>p.groups.every(g=>{const [x,y]=g.frames;return frameContext(x,y)&&x.animationsEnabled===false&&y.animationsEnabled===false&&x.poseSha256===y.poseSha256&&x.sha256===y.sha256&&x.draws===y.draws&&x.indices===y.indices;}));
 const context=coverage&&pairs.every(([x,y])=>frameContext(x.frames[0],y.frames[0])&&x.frames[0].poseMeshCount===y.frames[0].poseMeshCount&&x.frames[0].poseSemanticSha256===y.frames[0].poseSemanticSha256);
 const counters=coverage&&pairs.every(([x,y])=>Number.isFinite(x.frames[0].draws)&&x.frames[0].draws===y.frames[0].draws&&Number.isFinite(x.frames[0].indices)&&x.frames[0].indices===y.frames[0].indices);
 const changed=coverage&&pairs.every(([x,y])=>x.frames[0].sha256!==y.frames[0].sha256);
 const gates={oreGeometry,colors,apron,nav,authority,stable,resources,coverage,noOp,context,counters,changed};const readiness=Number.isFinite(A.readyMs)&&Number.isFinite(B.readyMs)&&A.readyMs<=90000&&B.readyMs<=90000;
 return {status:Object.values(gates).every(Boolean)&&readiness?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,readiness:{pass:readiness,A:A.readyMs,B:B.readyMs,limit:90000},limits:'Actual controlled native two-boot frames, no art acceptance or phone FPS claim; boundingPixels is the processed rectangular area, not measured changed pixels.'};
}
