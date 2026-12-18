/* Actual Classic drone simulation: stationary victim versus a bot reacting to the warning. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.join(__dirname,'..','arena'),base=process.env.CLASSIC_ASSETS;
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const rel='.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html');
 const files=[root,base].filter(Boolean).map(dir=>[path.resolve(dir),path.resolve(dir,rel)]);
 const match=files.find(([dir,f])=>f.startsWith(dir+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile());
 if(!match){res.writeHead(404);return res.end()}
 const f=match[1];res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}}),issues=[];
  p.on('pageerror',e=>issues.push(String(e)));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});
  const out=await p.evaluate(()=>{
   if(!window.ClassicBotThreat)throw Error('Bot threat module not installed');
   function fixture(dodge){
    reset(0);inMatch=true;paused=over=menuOpen=exitOpen=rotateBlocked=false;devBots=true;
    const z=camps.find(o=>o.species==='hunterdrone'),h=heroes.find(x=>x!==player&&x.team===1),home={x:z.x,y:z.y};
    const spots=Array.from({length:12},(_,i)=>i*Math.PI/6).map(a=>({x:home.x+Math.cos(a)*45,y:home.y+Math.sin(a)*45}));
    const p=spots.find(x=>free(x.x,x.y,heroRadius(h))&&lineClear(home,x)&&!crossesWater(home,x));
    if(!p)throw Error('fixture needs a valid pad approach');
    Object.assign(h,p,{hp:h.max,shield:0,cd:999,ult:999,aiPlan:{type:'fight',target:z},aiNext:999});
    ClassicHunterDrone.reset(z,time,false);
    for(let i=0;i<300&&!z.attackTelegraph;i++)update(.02);
    const l=z.attackTelegraph;if(!l)throw Error('no native Drone telegraph');
    const hp=h.hp,at={x:h.x,y:h.y};let evasive=0;
    while(time<l.fire+.06){
     if(dodge&&safeBotDodge(h,.02))evasive++;
     update(.02);
    }
    return {delta:hp-h.hp,step:D(h,at),evasive,legal:free(h.x,h.y,heroRadius(h))&&!crossesWater(at,h)};
   }
   return {frozen:fixture(false),ai:fixture(true)};
  });
  assert.equal(out.frozen.delta,14);
  assert.equal(out.ai.delta,0);assert.ok(out.ai.evasive>0&&out.ai.step>15&&out.ai.legal);
  assert.deepEqual(issues,[]);console.log('bot dodge integration',JSON.stringify(out));
 }finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exit(1)});
