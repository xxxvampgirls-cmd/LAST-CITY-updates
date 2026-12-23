/* Controlled poses of real night-hunt wolf rigs in a Classic WebGL match. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1&nightHunt=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:150000});

 const init=await page.evaluate(()=>{
 while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=100;renderClock=time;devBots=true;minions=[];nextWave=1e6;
 const h=player,c=nearestFree({x:480,y:2480},heroRadius(h));let pos;
 for(let i=0;i<50;i++){const p=nearestFree({x:c.x+(i%5)*22,y:c.y+Math.floor(i/5)*22},heroRadius(h));if(!inCover(p)&&free(p.x,p.y+27,10)){pos=p;break}}
 if(!pos)throw Error('no open local area');
 for(const e of heroes)if(e!==h)Object.assign(e,{x:100,y:100});Object.assign(h,pos,{angle:0,walk:0,hp:h.max,spawnEnd:0,revealUntil:0,swing:0,strikeEnd:0,castUntil:0,recoilUntil:0,recallOrigin:null,visualEnemy:null});ClassicHeroDrive.reset(h);clearAttack();joy={x:0,y:0};partyFoxOn=true;pet.summoned=false;cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraGoal=cameraZoom=1;draw();
 return {id:heroStyle(h),hidden:hidden(h),rig:modernRenderer.info().riggedHeroes};
 });assert.equal(init.hidden,false);assert.equal(init.rig,10);console.log('INIT',init);


 await page.evaluate(()=>{nightHuntExperimental=true;time=350;renderClock=time;nightHunt.wolves.length=0;for(let i=0;i<2;i++)nightHunt.wolves.push({id:'night-audit-'+i,i,packId:0,leader:i===0,commander:i===0,name:i===0?'Leader':'Hunter',kind:'nightWolf',team:2,bodyRadius:14,hp:110,max:110,x:player.x+i*65,y:player.y+65,angle:0,action:'Idle',actionAt:time,serial:0,exposed:true,travel:0,flash:0,windup:null});draw()});
 await page.waitForFunction(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).some(s=>s.getTransformNodeByName('night-wolf-night-audit-0')),null,{timeout:60000});
 const result=await page.evaluate(()=>{
 const B=BABYLON,scene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1')),wolves=nightHunt.wolves,rows=[];
 const inspect=w=>{const root=scene.getTransformNodeByName('night-wolf-'+w.id);let min=Infinity,max=-Infinity,meshes=0;for(const m of root.getChildMeshes()){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;meshes++;const p=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),v=new B.Vector3;for(let i=0;i<p.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(p[i],p[i+1],p[i+2],mat,v);const y=v.y-modernRenderer.height(v.x,v.z);min=Math.min(min,y);max=Math.max(max,y)}}return {id:w.id,min,max,meshes}};
 let tt=350;
 for(const [action,speed,frames] of [['Idle',0,24],['Walk',80,24],['Gallop',108,24],['Attack',0,24],['Gallop_Jump',0,24],['Death',0,24]]){
 for(const w of wolves){w.action=action;w.actionAt=tt;w.serial++;w.hp=action==='Death'?0:110;w.x=player.x+w.i*65;w.y=player.y+65;w.moving=speed>0}
 const samples=[];
 for(let k=0;k<frames;k++){tt+=1/30;time=tt;renderClock=time;for(const w of wolves){w.x+=speed/30;w.travel+=speed/30;}draw();scene.render();samples.push(wolves.map(inspect))}
 rows.push({action,samples,view:modernRenderer.info().nightHunt});
 }
 return rows;
 });
 if(process.env.WOLF_CONTACT_OUT)fs.writeFileSync(process.env.WOLF_CONTACT_OUT,JSON.stringify(result));for(const row of result)console.log(row.action,JSON.stringify([0,1].map(i=>({min:Math.min(...row.samples.map(s=>s[i].min)),max:Math.max(...row.samples.map(s=>s[i].max)),meshes:row.samples[0][i].meshes}))));
 if(process.env.WOLF_CONTACT_SHOT)await page.screenshot({path:process.env.WOLF_CONTACT_SHOT});
 assert.deepEqual(errors,[]);
 assert.equal(result.length,6);
 assert.ok(result.every(row=>row.view.visible===2&&!row.view.fallback&&row.view.actions.every(a=>a===row.action)&&row.samples.every(pair=>pair.length===2&&pair.every(v=>v.meshes===4&&Number.isFinite(v.min)&&v.min>=-.55))), 'Wolf geometry penetrates ground or wrong native clips');
 const leap=result.find(row=>row.action==='Gallop_Jump');
 assert.ok(Math.max(...leap.samples.map(s=>s[0].max))>45&&Math.max(...leap.samples.map(s=>s[1].max))>33,'Authored leap lift lost');console.log('WOLF AUDIT DONE');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
