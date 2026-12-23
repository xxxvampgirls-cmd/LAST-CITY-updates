/* Checks confirmed tower/minion events and matching Audio Studio previews on desktop and touch. */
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
  const issues=[];page.on('pageerror',e=>issues.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.addInitScript(()=>{
    window.frontProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.frontAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.frontAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const ms=Math.round((this.buffer?.duration??0)*1000);
      if(this.buffer?.sampleRate===24000&&[134,224,260,860].includes(ms))frontProbe.push(ms);
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:90000});
  const towerResult=await page.evaluate(()=>{
    const tower=towers.find(x=>x.team!==side&&alive(x)&&!towerProtected(x));
    tower.x=player.x+55;tower.y=player.y;tower.cd=0;
    player.shield=0; player.hp=player.max;
    const start=frontProbe.length, shots=tower.shotCount||0;
    attack(tower,player,20);
    attack(tower,player,20);
    const hp=player.hp;time+=.22;resolveHits();const damage=hp-player.hp;
    tower.hp=12;hit(player,tower,500);hit(player,tower,500);
    return {sounds:frontProbe.slice(start),damage,shots:(tower.shotCount||0)-shots,dead:tower.hp===0};
  });
  assert.deepEqual(towerResult,{sounds:[260,860],damage:20,shots:1,dead:true});
  const robotResult=await page.evaluate(()=>{
    const robot=minions.find(x=>x.team!==side&&alive(x));
    robot.x=player.x+35;robot.y=player.y;robot.cd=0;
    const start=frontProbe.length;
    attack(robot,player,10);attack(robot,player,10);
    const hp=player.hp;time+=.22;resolveHits();const damage=hp-player.hp;
    robot.hp=10;hit(player,robot,500);hit(player,robot,500);
    return {sounds:frontProbe.slice(start),damage,dead:robot.hp===0};
  });
  assert.deepEqual(robotResult,{sounds:[134,224],damage:10,dead:true});
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1500;
    let max=0;
    function sample(){
      const probe=window.frontAnalyser;
      if(probe){
        probe.getFloatTimeDomainData(block);
        for(const magnitude of block)max=Math.max(max,Math.abs(magnitude));
      }
      if(performance.now()<until)setTimeout(sample,8);else resolve(max);
    }
    sample();
  }));
  await page.getByRole('button',{name:'Разрушение башни',exact:true}).click();
  await page.waitForFunction(()=>frontProbe.includes(860));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.93,'post-mixer collapse peak '+studioPeak);
  assert.deepEqual(issues,[]);console.log({touch,towerResult,robotResult,rigs:10,studioPeak});
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
