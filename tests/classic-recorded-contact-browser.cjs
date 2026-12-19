/* Checks confirmed contact events and matching Audio Studio previews on desktop and touch. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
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
  const fallback=[];
  if(touch){
    await page.route('**/audio/classic/contact/*.ogg',r=>r.abort());
    page.on('response',r=>{if(r.ok()&&/contact\/[^/]+\.mp3$/.test(r.url()))fallback.push(r.url());});
  }
  const issues=[];page.on('pageerror',e=>issues.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.addInitScript(()=>{
    window.contactProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.contactAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.contactAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate!==24000&&this.buffer?.duration>.27&&this.buffer.duration<1.2)contactProbe.push(this.buffer.duration);
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  await page.locator('#lobbyAudio').click();
  await page.evaluate(()=>window.ClassicRecordedContacts.preload(audioCtx));
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:90000});
  const first=await page.evaluate(()=>{
    const enemy=heroes.find(h=>h.team!==player.team);
    enemy.x=player.x+20;enemy.y=player.y;enemy.hp=340;player.cd=0;enemy.shield=0;
    const count=contactProbe.length;
    attack(player,enemy,36);
    const swing=contactProbe.slice(count);
    const hp=enemy.hp;
    time+=.37;resolveHits();
    return {swing,damaged:enemy.hp<hp,hit:contactProbe.slice(count+swing.length)};
  });
  assert.ok(first.damaged&&first.swing.length===1&&first.hit.length===1,JSON.stringify(first));
  assert.ok(first.swing[0]<.4&&first.hit[0]>.45,JSON.stringify(first));
  await page.waitForTimeout(190);
  const block=await page.evaluate(()=>{
    const enemy=heroes.find(h=>h.team!==player.team);
    enemy.x=player.x+20;enemy.y=player.y;enemy.hp=340;enemy.shield=time+2;
    const count=contactProbe.length;hit(player,enemy,100);
    return [enemy.hp,contactProbe.slice(count)];
  });
  assert.equal(block[0],302);assert.ok(block[1].length===1&&block[1][0]<.4);
  if(touch)assert.equal(new Set(fallback).size,5,'all five fallback files decoded');
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1500;
    let max=0;
    function sample(){
      const probe=window.contactAnalyser;
      if(probe){
        probe.getFloatTimeDomainData(block);
        for(const magnitude of block)max=Math.max(max,Math.abs(magnitude));
      }
      if(performance.now()<until)setTimeout(sample,8);else resolve(max);
    }
    sample();
  }));
  await page.getByRole('button',{name:'Щит',exact:true}).click();
  await page.waitForFunction(()=>contactProbe.some(x=>x>.30&&x<.36));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.93,'post-mixer shield peak '+studioPeak);
  assert.deepEqual(issues,[]);console.log({touch,first,block,rigs:10,studioPeak});
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
