/* Browser regression for Classic authoritative neutral-camp storage and HUD timing.
   Run: node tests/classic-living-browser-regression.cjs
   Optional CLASSIC_BASELINE=1 permits an immutable checkout without the new timer API. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (process.env.PLAYWRIGHT_USE_LAMBDA ? await require('@sparticuz/chromium').default.executablePath() : undefined),args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});
  const snapshot=await p.evaluate(async ({baseline})=>{
   const fail=(v,s)=>{if(!v)throw new Error(s)};
   const coord=z=>({x:z.x,y:z.y});
   const result={maps:[],types:[],hasTimer:!!window.ClassicLivingRespawn};
   const meter=window.ClassicLivingRespawn;
   const expected=['Скарабей','Плазмозверь','Энергоголем','Киберволк','Дрон-охотник','Рудный жук','Лорд','Хранитель'];
   fail(baseline||meter?.state&&meter?.arrival,'published respawn API missing');
   for(let i=0;i<MAPS.length;i++){
    reset(i);fail(validate(),'map invariant '+i);
    fail(paths.length===3&&paths.every(p=>p.length>=4),'broken lanes '+i);
    fail(towers.length===18&&towers.every(z=>pathDist(z,paths[z.lane])<.01),'off-lane tower '+i);
    for(const z of camps.concat(bosses)){
     fail(Number.isFinite(z.x+z.y)&&Math.min(z.x,z.y,S-z.x,S-z.y)>20,'bad camp bounds '+i+' '+z.name);
     fail(camps.every(other=>other===z||D(other,z)>30),'overlapping camps '+i+' '+z.name);
    }
    const bridgeRows=(river?.bridges||[]).map((p,j)=>{
     const a={x:p.x-p.c*60,y:p.y-p.s*60},b={x:p.x+p.c*60,y:p.y+p.s*60};
     return {x:Math.round(p.x),y:Math.round(p.y),lane:Number(pathDist(p,paths[j]).toFixed(2)),waterBlocked:crossesWater(a,b),blocked:!free(p.x,p.y,16)};
    });
    if(i===0)fail(bridgeRows.length===3&&bridgeRows.every(b=>b.lane<1&&!b.waterBlocked),'Sakura bridge alignment/access '+JSON.stringify(bridgeRows));
    // Sample the true game movement mask using a padded body, not the visual artwork.
    const step=24,N=Math.ceil(S/step),seen=new Uint8Array(N*N);
    for(let k=0;k<seen.length;k++)if(!free(step*(k%N+.5),step*(Math.floor(k/N)+.5),19))seen[k]=1;
    const index=p=>Math.floor(p.x/step)+Math.floor(p.y/step)*N;
    const seed=index(paths[1][1]);fail(seen[seed]===0,'mid seed blocked '+i);seen[seed]=2;
    const q=[seed];for(let v=0;v<q.length;v++){
     const k=q[v];
     for(const h of [k%N?k-1:-1,(k+1)%N?k+1:-1,k-N,k+N])if(seen[h]===0){seen[h]=2;q.push(h)}
    }
    const allSites=camps.concat(bosses),unreachable=allSites.filter(z=>{
     const k=index(z);return ![-N-1,-N,-N+1,-1,0,1,N-1,N,N+1].some(offset=>seen[k+offset]===2);
    }).map(z=>z.name);
    result.maps.push({i,name:M.name,size:S,camps:camps.length,bosses:bosses.length,bridges:bridgeRows,unreachable,blockedCamps:allSites.filter(z=>!free(z.x,z.y,19)).map(z=>[z.name,Math.round(z.x),Math.round(z.y)])});
   }
   if(!baseline){
    reset(0);
    const {makeValley}=await import('/classic-terrain.mjs');
    const {battlegroundBridge}=await import('/classic-battleground.mjs');
    const {buildLordSanctuary,planLordSanctuary}=await import('/classic-lord-sanctuary.mjs');
    const lord=bosses.find(a=>a.kind==='lord'),home=lord.home??lord;
    const sanctuary=planLordSanctuary(home,river);
    fail(sanctuary,'no shrine position on production river');
    const testTerrain=makeValley(worldForRender(),false,'full');
    const art=buildLordSanctuary(home,{height:testTerrain.height,river});
    fail(art?.details?.indices.length>750,'no shrine art');
    const openApproaches=[paths[1][1],paths[1].at(-2)].map(start=>findRoute(start,home).at(-1));
    fail(openApproaches.every(p=>p&&D(p,home)<32),'Lord cannot be reached from both sides');
    for(let u=-sanctuary.halfLength;u<=sanctuary.halfLength;u+=2){
     for(let v=-sanctuary.halfDepth;v<=sanctuary.halfDepth;v+=2){
      const [x,y]=sanctuary.point(u,v);
      fail(!free(x,y,10),'walkable point inside raised art');
     }
    }
    result.sanctuary={triangles:art.details.indices.length/3,approaches:openApproaches.length};
    const {scarabRuinAnchors}=await import('/classic-scarab-ruins.mjs');
    const sites=scarabRuinAnchors(worldForRender());
    fail(sites.size===2,'two mirrored Scarab anchors required');
    for(const [site,anchor] of sites){
     const c=site.home??site;
     fail(!free(anchor.x,anchor.y,10)&&free(c.x,c.y,10),'ruin or camp changed obstacle footprint');
     fail([paths[1][1],paths[1].at(-2)].map(start=>findRoute(start,c).at(-1)).every(p=>p&&D(p,c)<32),'Scarab approaches restricted');
    }
    result.scarabRuins=sites.size;
    const {foundryAnchors,buildFoundry}=await import('/classic-cyberwolf-foundry.mjs');
    const foundries=foundryAnchors(worldForRender(),new Set(sites.values()));
    fail(foundries.size===2,'two mirrored Cyberwolf anchors required');
    for(const [site,anchor] of foundries){
     const c=site.home??site, data=buildFoundry(site,{height:testTerrain.height,entryAngle:.69,anchor});
     fail(!free(anchor.x,anchor.y,10)&&free(c.x,c.y,10),'foundry misplaced');
     fail([paths[1][1],paths[1].at(-2)].map(start=>findRoute(start,c).at(-1)).every(p=>p&&D(p,c)<32),'Cyberwolf route restricted');
     for(let i=0;i<data.details.positions.length;i+=3){
      const [x,h,y]=data.details.positions.slice(i,i+3);
      if(h-testTerrain.height(x,y)>1.1)fail(!free(x,y,0),'tall foundry vertex inside walkable land');
     }
    }
    result.cyberwolfFoundries=foundries.size;
    const {reactorAnchors,buildReactor}=await import('/classic-plasma-reactor.mjs');
    const plasma=camps.filter(z=>z.species==='plasmabeast');
    fail(plasma.length===2,'two Plasma Beast sites required');
    const reactors=reactorAnchors(worldForRender(),new Set([...sites.values(),...foundries.values()]));
    for(const z of plasma){
     const c=z.home??z,anchor=reactors.get(z),g=buildReactor(z,{height:testTerrain.height,entryAngle:.69,anchor});
     fail(free(c.x,c.y,10),'reactor center not walkable');
     fail([paths[1][1],paths[1].at(-2)].map(start=>findRoute(start,c).at(-1)).every(p=>p&&D(p,c)<32),'plasma site approaches restricted');
     for(let i=0;i<g.details.positions.length;i+=3){
      const [x,h,y]=g.details.positions.slice(i,i+3);
      if(h-testTerrain.height(x,y)>1.1)fail(anchor&&!free(x,y,0),'tall crystal inside walkable land');
     }
    }
    result.plasmaReactors={sites:plasma.length,crystals:reactors.size,approaches:4};

    reset(1);
    const {neoMode,neoCoverage,neoPad,neoOuterCenters,neoOuterSites}=await import('/classic-neo-tokyo.mjs');
    const neo=worldForRender(), district=neoMode(neo,new URLSearchParams());
    fail(district==='districts','Neo Tokyo central and outer districts must be enabled on map one');
    const center={x:neo.size*.5,y:neo.size*.5}, outside={x:neo.size*.1,y:neo.size*.9};
    fail(neoCoverage(neo,center,district)===1&&neoCoverage(neo,outside,district)===0,'pilot scope');
    const goals=[...towers,...bases,...camps,...bosses];
    for(const side of [0,1]){
     const start=paths[1][side?paths[1].length-2:1];
     for(const goal of goals){
      const p=nearestFree(goal.home??goal,19);
      const route=findRoute(start,p),end=route.at(-1);
      fail(end&&D(end,p)<32||(D(start,p)<15&&free(start.x,start.y,10)),'Neo route not found '+goal.kind+' '+side);
     }
    }
    fail(bosses.filter(z=>neoPad(neo,z,district)).length===2,'both central platforms should receive the district palette');
    const terminals=neoOuterSites(neo);
    fail(terminals.size===2&&[...terminals].every(z=>!free(z.x,z.y,0)),'terminals must use existing mirrored solids');
    for(const focus of neoOuterCenters(neo)){
     fail(neoCoverage(neo,focus,district)===1&&neoCoverage(neo,focus,'pilot')===0,'peripheral art boundary');
     const target=nearestFree(focus,19);
     for(const start of [paths[1][1],paths[1].at(-2)]){
      const end=findRoute(start,target).at(-1);
      fail((end&&D(end,target)<32)||D(start,target)<15,'peripheral route blocked');
     }
    }
    const {terrainCanvas}=await import('/terrain-canvas.mjs');
    const prev=terrainCanvas(neo,'pilot'),next=terrainCanvas(neo,district);
    const at=(canvas,p)=>[...canvas.getContext('2d').getImageData(
      Math.round(p.x*canvas.width/neo.size),Math.round(p.y*canvas.height/neo.size),1,1).data].join(',');
    fail(neoOuterCenters(neo).every(c=>at(prev,c)!==at(next,c)),'both peripheral atlas blocks must visibly change');
    for(const p of [center,outside,{x:neo.size*.85,y:neo.size*.85}]){
     fail(at(prev,p)===at(next,p),'out-of-scope atlas sample repainted');
    }
    prev.width=next.width=1;
    result.neoTokyo={overview:goals.length,approachCount:goals.length*2,terminals:terminals.size,peripheralApproaches:4};
    reset(0);




    const world=worldForRender(),old=makeValley(world,false),map=makeValley(world,false,'full');
    const same=(x,y)=>Math.abs(map.height(x,y)-old.height(x,y))<.03;
    for(const line of paths)for(let f=0;f<=1;f+=.01){const q=along(line,f);fail(same(q.x,q.y),'lane grade changed');}
    for(const a of camps.concat(bosses,towers,bases))fail(same(a.x,a.y),'objective grade changed');
    for(const q of map.bridges){
     const deck=battlegroundBridge(map,q);
     fail(deck.positions.every(Number.isFinite)&&deck.indices.every(i=>i*3+2<deck.positions.length),'invalid bridge geometry');
     for(let l=-70;l<=70;l+=10){
      const x=q.x+q.c*l,y=q.y+q.s*l;
      fail(!river.blocked(x,y)&&same(x,y),'bridge changed grade or walkability');
     }
    }
    let raised=0,maxBump=0;
    for(let y=36;y<S;y+=36)for(let x=36;x<S;x+=36){
     const delta=map.land(x,y)-old.land(x,y);
     if(delta>4)raised++;
     maxBump=Math.max(maxBump,delta);
    }
    fail(raised>35&&maxBump>10,'terrain relief not installed');
    result.battleground={unchangedLanes:3,unchangedObjectiveAnchors:camps.length+bosses.length+towers.length+bases.length,
      bridges:map.bridges.length,raisedSamples:raised,largestRise:Math.round(maxBump)};
   }
   for(const name of expected){
    reset(0);inMatch=true;paused=over=menuOpen=exitOpen=rotateBlocked=false;
    mode='classic';devBots=true;nextWave=Infinity;time=100;pendingHits=[];loot=[];
    const z=camps.concat(bosses).find(o=>o.name===name);
    fail(z,'no authoritative actor '+name);
    const home=z.home??=coord(z);
    // Bosses can spawn later when a match opens. This is the regular actor above;
    // give it a live starting state, then kill via the real game damage path.
    z.hp=z.max;z.x=home.x+9;z.y=home.y+9;
    const pXP=player.xp,pGold=player.gold,death=time;
    hit(player,z,z.max*100);
    const wait=z.kind==='camp'?24:75,xp=z.kind==='camp'?40:z.kind==='guardian'?125:200;
    // Sakura Scarab drops ten additional coins, never extra XP or immediate gold.
    const coins=xp+(!baseline&&name==='Скарабей'?10:0);
    fail(z.hp===0&&z.resp===death+wait,name+' died without exact timer');
    fail(loot.length===(z.kind==='camp'?5:10)&&loot.reduce((s,c)=>s+c.value,0)===coins,name+' loot regression');
    fail(player.gold===pGold&&player.xp===pXP+xp,name+' XP or direct gold regression');
    // An allied Lord is still the only living Lord. Destroy it here to isolate
    // the normal 75-second neutral respawn; the delayed case has its own test.
    if(name==='Лорд'&&lordSiege?.siegeLord){
     const rival=heroes.find(h=>h.team!==player.team);
     hit(rival,lordSiege,99999);
     fail(!alive(lordSiege),'allied Lord could not be defeated');
    }
    const initial=meter?.state(z,time);
    if(meter){
     fail(initial?.seconds===wait&&initial.fill===0,name+' initial display mismatch: '+JSON.stringify(initial));
     const c=document.createElement('canvas');c.width=240;c.height=180;
     const g=c.getContext('2d'),labels=[],original=g.fillText.bind(g);
     g.fillText=(str,...args)=>{labels.push(str);original(str,...args)};
     const v={project:(x,y,h)=>({x:120+(x-home.x)*.8,y:90+(y-home.y)*.55-h}),scale:.87,width:240,height:180,small:true};
     fail(meter.paint(g,z,time,v)&&labels.includes(wait+' с'),name+' mobile Canvas timer missing');
     fail(g.getImageData(0,0,240,180).data.some((v,i)=>(i%4===3)&&v>80),name+' empty timer render');
    }
    time=death+wait/2;update(0);
    fail(!z.hp&&z.resp===death+wait,name+' midway HP or scheduled timer changed');
    const half=meter?.state(z,time);
    if(meter)fail(half?.seconds===Math.ceil(wait/2)&&Math.abs(half.fill-.5)<.001,name+' midway display mismatch: '+JSON.stringify(half));
    time=z.resp-.02;update(.01);
    const final=meter?.state(z,time);
    fail(!z.hp,name+' respawned early');
    if(meter)fail(final?.seconds===1&&final.fill>.99,name+' last fractional second mismatch');
    // Use exact authoritative edge, not a wall-clock wait or a manual DEV revive.
    time=z.resp;update(0);
    fail(z.hp===z.max&&z.x===home.x&&z.y===home.y,name+' did not respawn at home at exact edge');
    if(meter)fail(!meter.state(z,time)&&meter.arrival(z,time),name+' timer should become arrival effect on respawn');
    time+=2;update(0);
    if(meter)fail(!meter.arrival(z,time),name+' lingering arrival effect');
    result.types.push({name,kind:z.kind,wait,coins,xp});
    inMatch=false;
   }
   reset(0);page='heroes';renderHub();
   result.roster=ROSTER.map((s,i)=>{const card=document.querySelector('.herocard[data-hero="'+i+'"]');return {i,name:s.name,role:s.role,hasCard:!!card,portrait:card?.querySelector('img')?.getAttribute('src')||null,vector:!!card?.querySelector('svg')}});
   return result;
  },{baseline:process.env.CLASSIC_BASELINE==='1'});
  assert.equal(snapshot.types.length,8);
  assert.equal(snapshot.roster.length,10);
  assert.deepEqual(issues,[]);
  console.log(JSON.stringify(snapshot,null,2));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
