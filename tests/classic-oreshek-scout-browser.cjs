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
 console.log('SCOUT',JSON.stringify(result));assert.ok(result.chosen.found.raised&&result.jump&&result.look&&result.down&&result.groundSafe&&result.leash<120&&result.orientation>.5&&result.started&&result.interrupted,JSON.stringify(result));assert.deepEqual(errs,[]);console.log('PASS Oreshek real terrain lookout, hops, scans, returns and interrupts on combat');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
