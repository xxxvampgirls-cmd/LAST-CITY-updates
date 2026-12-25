const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',companions:{1:'oreshek'}}))});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin+'/?nightHunt=1&gpu=0&quality=low',{waitUntil:'domcontentloaded',timeout:70000});
 await page.waitForFunction(()=>typeof nightHunt==='object'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});await page.locator('#lobby [data-action="play"]:visible').first().tap();
 await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:140000});
 const result=await page.evaluate(()=>{
 while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=100;renderClock=time;devBots=true;minions=[];nextWave=1e6;clearAttack();partyFoxOn=true;pet.summoned=false;nightHunt.reset();const h=player,f=classicFoxParty.foxes[heroStyle(h)];
 for(const e of heroes)if(e!==h){const q=spawnPoint(e);if(q)Object.assign(e,q,{spawnEnd:time+1000});}
 let chosen=null,ground=null;
 for(const rock of rocks){for(let i=0;i<12;i++){const a=i*Math.PI/6,owner={x:rock.x+Math.cos(a)*(rock.r+65),y:rock.y+Math.sin(a)*(rock.r+65)},comp={x:rock.x+Math.cos(a)*(rock.r+30),y:rock.y+Math.sin(a)*(rock.r+30)};
 if(!free(owner.x,owner.y,heroRadius(h))||!free(comp.x,comp.y,6)||inCover(owner)||inCover(comp)||!direct(owner,comp,6)||bases.some(b=>D(b,owner)<200))continue;
 const fixture={...owner,id:heroStyle(h),angle:a+Math.PI,species:'oreshek',scoutAllowed:true};
 const found=squirrelLookout(comp,fixture,[fixture]);if(found){const v={owner,comp,found,a};ground??=v;if(found.raised){chosen=v;break;}}}if(chosen)break;}
 if(!chosen)throw Error('No verified raised lookout on existing map: '+JSON.stringify(ground));
 Object.assign(h,chosen.owner,{hp:h.max,spawnEnd:0,revealUntil:time+1000,walk:0,angle:chosen.a+Math.PI,castUntil:0,strikeEnd:0,swing:0,lookAtThreatAt:time+1000,visualEnemy:null,flash:0,dashMotion:null});
 Object.assign(f,chosen.comp,{species:'oreshek',visible:true,ownerX:h.x,ownerY:h.y,ownerSpeed:0,ownerAlive:true,state:'follow',nightPanic:null,scout:null,scoutPose:null,nextScout:0,pose:'idle',nextHabit:1e6,goal:null,waypoint:null,path:[],nextDecision:0,nextProbe:0,nextMove:0});
 let jump=false,look=false,down=false,leash=0,groundSafe=true,orient=[],lookout=null;
 for(let i=0;i<170;i++){time+=1/30;renderClock=time;stepPartyFox(1/30);leash=Math.max(leash,D(h,f));groundSafe&&=free(f.x,f.y,6);if(f.scoutPose==='jump'){if(look)down=true;else jump=true}if(f.scoutPose==='look'){look=true;orient.push(f.angle);lookout??={x:f.x,y:f.y,ground:modernRenderer.height(f.x,f.y)};}}
 // Force a new quiet cycle then interrupt with actual owner attack.
 f.nextScout=0;for(let i=0;i<45&&!f.scout;i++){time+=1/30;stepPartyFox(1/30)}const started=!!f.scout;h.strikeEnd=time+.6;time+=1/30;stepPartyFox(1/30);const interrupted=!f.scout&&!f.scoutPose;
 h.strikeEnd=0;cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraGoal=cameraZoom=1;draw();return {chosen,jump,look,down,leash,groundSafe,orientation:Math.max(...orient)-Math.min(...orient),lookout,started,interrupted};
 });
 console.log('SCOUT',JSON.stringify(result));assert.ok(result.chosen.found.raised&&result.jump&&result.look&&result.down&&result.groundSafe&&result.leash<120&&result.orientation>.5&&result.started&&result.interrupted,JSON.stringify(result));// Inspect the exact new imported two-primitive mesh in the same real 3D match.
 await page.evaluate(({lookout})=>{const h=player,f=classicFoxParty.foxes[heroStyle(h)];Object.assign(f,{x:lookout.x,y:lookout.y,visible:true,species:'oreshek',state:'follow',angle:h.angle,pose:null,attack:false,scoutPose:'look',nightPanic:null,moving:false,speed:0});cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraGoal=cameraZoom=1;draw()},result);
 await page.waitForFunction(()=>modernRenderer.info().partyFoxStats?.companions?.some(c=>c.id==='fox-1'&&c.species==='oreshek')&&modernRenderer.info().partyFoxStats?.animated>0,null,{timeout:45000});
 const visual=await page.evaluate(()=>{
  const f=classicFoxParty.foxes[heroStyle(player)],B=BABYLON,scene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const root=scene.transformNodes.find(n=>n.name==='companion-oreshek'&&n.isEnabled()&&Math.hypot(n.position.x-f.x,n.position.z-f.y)<3);if(!root)throw Error('missing Oreshek rig');
  const parts=root.getChildMeshes().filter(m=>m.skeleton&&m.isEnabled()&&m.getTotalVertices()),tail=parts.find(m=>m.material?.name==='Oreshek — tail fur'),body=parts.find(m=>m!==tail);if(parts.length!==2||!tail||!body||!tail.material.albedoTexture?.isReady())throw Error('expected distinct body and tail: '+JSON.stringify(parts.map(m=>[m.name,m.material?.name])));
  const point=(m)=>{
   const vertices=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),inv=root.computeWorldMatrix(true).clone().invert(),v=new B.Vector3,w=new B.Vector3;let y=0,z=0,min=Infinity;
   for(let i=0;i<vertices.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(vertices[i],vertices[i+1],vertices[i+2],mat,v);min=Math.min(min,v.y-modernRenderer.height(v.x,v.z));B.Vector3.TransformCoordinatesToRef(v,inv,w);y+=w.y;z+=w.z;}return {y:y/(vertices.length/3),z:z/(vertices.length/3),min};
  };
  let rows=[];const step=(pose)=>{Object.assign(f,{scoutPose:pose,pose:null,attack:false,speed:0,moving:false});time+=1/30;renderClock=time;draw();scene.render();return {clip:modernRenderer.info().partyFoxStats.companions.find(c=>c.id==='fox-1')?.clip,tail:point(tail),body:point(body)}};
  for(let i=0;i<8;i++)step('look');for(let i=0;i<26;i++)rows.push(step('jump'));for(let i=0;i<8;i++)step('look');
  return {parts:parts.map(m=>[m.name,m.getTotalIndices()/3,m.material?.name]),scaling:root.scaling.x,rows};
 });
 console.log('TAIL',JSON.stringify(visual));assert.equal(visual.parts.length,2);assert.ok(visual.rows.every(r=>r.clip==='jump'&&Number.isFinite(r.tail.y)&&Number.isFinite(r.body.min)));const zs=visual.rows.map(r=>r.tail.z),ys=visual.rows.map(r=>r.tail.y);assert.ok(Math.max(...zs)-Math.min(...zs)>.25&&Math.max(...ys)-Math.min(...ys)>.15,'tail does not articulate');assert.ok(visual.rows.every(r=>r.body.min>=-1.2&&r.tail.min>=-1.2),'tail/body crosses actual terrain: '+JSON.stringify(visual.rows));
 assert.deepEqual(errs,[]);if(process.env.ORE_SHOT)await page.screenshot({path:process.env.ORE_SHOT,timeout:90000});console.log('PASS Oreshek terrain scout, actual two-part skin, jump and curled tail without terrain clipping');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
