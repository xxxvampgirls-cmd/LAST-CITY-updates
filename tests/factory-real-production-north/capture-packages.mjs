// Same R6 source both boots. Only existing north flag differs; no R7 or new geometry.
const SITE={id:'shrine-north',x:700,y:600,yaw:-Math.PI/4,pitch:8,zoom:.78};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sceneToggle=(page,enabled)=>page.evaluate(value=>{const B=window.BABYLON,canvas=document.getElementById('artScene'),matches=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);if(matches.length!==1||typeof matches[0].animationsEnabled!=='boolean')throw Error('actual animation scene not unique');const s=matches[0],before=s.animationsEnabled;if(value!==null)s.animationsEnabled=value;return {before,after:s.animationsEnabled,animatables:s.animatables.length};},enabled);
async function collect(page){return page.evaluate(()=>{if(!inMatch||over||assetLoading||!alive(player))throw Error('live match required');const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);return {nav,heroRadius:heroRadius(player),footprints:window.classicFootprints,rockRows:rocks.map(({x,y,r})=>[x,y,r]),bases:bases.map(({x,y,hp,max})=>[x,y,hp,max]),bridges:river.bridgeState.bridges.map(({phase,hp})=>[phase,hp])};});}
export async function capturePackages(p,d,c,capture,checkpoints,pass,report,save){
 report.captureErrors={};try{const start=await sceneToggle(p,null);if(start.before!==true||!start.animatables)throw Error('animation initial state absent');const before=await collect(p);let frames=[];
 try{await sceneToggle(p,false);const lanes=[pass+'0',pass+'1'].map(id=>({id,apply:async()=>{}}));frames=await checkpoints(p,d,c,capture,{sites:[SITE],modes:[true],phases:[['day',150],['night',390]],lanes});}
 finally{await sceneToggle(p,start.before);}
 report.north={pass,before,after:await collect(p),frames,restored:(await sceneToggle(p,null)).before===start.before};
 }catch(e){report.captureErrors.north=String(e.stack||e);}finally{save();}}
const context=(a,b)=>a?.native&&b?.native&&a.commit===b.commit&&['time','phase','backend','quality','dpr','zoom','poseMeshCount','poseSemanticSha256'].every(k=>a[k]===b[k])&&a.poseMeshCount>0&&a.animationsEnabled===false&&b.animationsEnabled===false&&['actor','camera','light','resolution','viewport'].every(k=>same(a[k],b[k]));
const shader=(a,b)=>a.shaderVariants===b.shaderVariants&&a.shaderKeysSha256===b.shaderKeysSha256&&a.shaderCount===b.shaderCount;
const noop=(a,b)=>context(a,b)&&shader(a,b)&&a.draws===b.draws&&a.indices===b.indices&&a.sha256===b.sha256&&a.poseSha256===b.poseSha256&&same(a.north,b.north);
const nav=(a,b)=>a?.nav?.length===841&&same(a,b);
const expected='13104:17472:23760:d7831100:9af571ae';
const act=(q)=>q.active?q.indices*(q.count||1):0;
function geometry(a,b){const A=a.north,B=b.north;if(!A?.ok||!B?.ok||!A.exactR6||!B.exactR6||!same(A.r6,B.r6)||A.cap!==null||B.cap?.ok!==true||B.cap.applied!==true)return false;
 const {ridge:x,basalt:j,ghost:g}=A,{ridge:y,basalt:k,ghost:h}=B;
 return x.indices===23760&&y.indices===24696&&y.vertices-x.vertices===360&&x.prefix===expected&&y.prefix===expected&&x.normalPrefix===y.normalPrefix&&same(x.attrs,y.attrs)&&x.material===y.material&&same(x.matrix,y.matrix)&&x.collision===y.collision&&x.pickable===y.pickable&&A.total-B.total===3&&A.batch.items-B.batch.items===3&&B.cap.beforeCount-B.cap.afterCount===3&&B.cap.addedRidgeTriangles===312&&B.cap.removedVisibleBasaltTriangles===312&&B.cap.report?.length===3&&B.cap.report.every(t=>t.triangles===104&&t.crossingTriangles>0)&&same(j.matrix,k.matrix)&&j.material===k.material&&j.indices===k.indices&&j.vertices===k.vertices&&same(j.attrs,k.attrs)&&g.material===h.material&&g.indices===h.indices&&g.vertices===h.vertices&&same(g.attrs,h.attrs)&&j.targets[0]+g.targets[0]===1&&j.targets[1]+g.targets[1]===1&&k.targets.every(x=>x===0)&&h.targets.every(x=>x===0);
}
export function compareNorth(A,B,ready){
 if(!A?.before||!B?.before)return {status:'HOLD',reason:'missing actual native package'};
 const fa=A.frames||[],fb=B.frames||[],coverage=fa.length===4&&fb.length===4&&fa.every((a,i)=>a.phase===fb[i].phase&&a.camera.mode===0&&fb[i].camera.mode===0);
 const pairs=coverage?[0,2].map(i=>[fa[i],fb[i]]):[];
 const gates={coverage,nav:nav(A.before,B.before)&&nav(A.before,A.after)&&nav(B.before,B.after),restored:A.restored&&B.restored,noOp:coverage&&noop(fa[0],fa[1])&&noop(fa[2],fa[3])&&noop(fb[0],fb[1])&&noop(fb[2],fb[3]),context:coverage&&pairs.every(([a,b])=>context(a,b)),geometry:coverage&&pairs.every(([a,b])=>geometry(a,b)),resources:coverage&&pairs.every(([a,b])=>same(a.north?.resources,b.north?.resources)),budget:coverage&&pairs.every(([a,b])=>geometry(a,b)&&a.draws>=b.draws&&a.indices>=b.indices&&shader(a,b)&&act(b.north.ridge)+act(b.north.basalt)+act(b.north.ghost)<=act(a.north.ridge)+act(a.north.basalt)+act(a.north.ghost)),changed:coverage&&pairs.every(([a,b])=>a.sha256!==b.sha256)};
 return {status:Object.values(gates).every(Boolean)&&ready?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,ready,counts:pairs.map(([a,b])=>({phase:a.phase,draw:[a.draws,b.draws],activeIndices:[a.indices,b.indices],cap:[a.north?.cap,b.north?.cap],r6:[a.north?.r6,b.north?.r6]}))};
}
