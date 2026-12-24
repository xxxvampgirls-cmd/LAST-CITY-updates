/* Navigate to a real WebGL match; test automatic threat detection and fox response. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
   const issues=[];page.on('pageerror',e=>issues.push(e.message));
   if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
   });
   await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low&petDefault=fox',{waitUntil:'domcontentloaded'});
   await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
   const play=page.locator('#lobby [data-action="play"]');
   if(touch)await play.tap();else await play.click();
   await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:90000});
   const result=await page.evaluate(()=>{
    const id=heroes.indexOf(player);
    const enemy=heroes.find(h=>h.team!==player.team);
    let x,y,found=false;
    outer:for(y=160;y<S-160;y+=48)nextX:for(x=160;x<S-160;x+=48){
     for(let j=-96;j<=96;j+=12)for(let i=-108;i<=108;i+=12){
      if(!free(x+i,y+j,8))continue nextX;
     }
     if(!lineClear({x,y},{x:x-85,y}))continue;
     found=true;break outer;
    }
    if(!found)throw new Error('No controlled test clearing');
    for(const h of heroes)if(h!==player)h.hp=0;
    Object.assign(player,{x,y,angle:0,swing:0,strikeEnd:0,castUntil:0,lookAtThreatAt:0,visualEnemy:null});
    lockedTarget=null;classicFoxParty.reset();
    stepPartyFox(1/30);
    const f=classicFoxParty.foxes[id],before=f.x-x;
    Object.assign(enemy,{x:x-85,y,hp:enemy.max,revealUntil:time+5});
    let bad=0,clashes=0,fastest=0;
    for(let k=0;k<120;k++){
     time+=1/30;
     const from={x:f.x,y:f.y};
     stepPartyFox(1/30);
     bad+=Number(!free(f.x,f.y,6));
     clashes+=Number(D(f,player)<18||D(f,enemy)<20);
     fastest=Math.max(fastest,D(f,from)*30);
    }
    const after=f.x-x,atThreat=f.state,threatWasDetected=player.visualEnemy===enemy,pose=f.pose;
    enemy.hp=0;
    for(let k=0;k<8;k++){time+=1/30;stepPartyFox(1/30);}
    return {before,after,bad,clashes,fastest,atThreat,threatWasDetected,pose,end:f.state,foxes:classicFoxParty.foxes.length};
   });
   assert.equal(result.foxes,10);
   assert.equal(result.threatWasDetected,true);
   assert.ok(result.before<-10&&result.after>24,JSON.stringify(result));
   assert.equal(result.atThreat,'caution');
   assert.equal(result.pose,'crouch');
   assert.equal(result.end,'follow');
   assert.equal(result.bad,0);
   assert.equal(result.clashes,0);
   assert.ok(result.fastest<=319);
   assert.deepEqual(issues,[]);
   console.log({touch,rigs:10,...result});
   await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
