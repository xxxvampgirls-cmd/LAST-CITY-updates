const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.glb':'model/gltf-binary','.webp':'image/webp','.woff':'font/woff','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 for(const [w,h,touch] of [[1280,720,false],[844,390,true],[320,568,true],[390,844,true]]){
  console.log('loading',w,h);
  const page=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  const click=(l)=>touch?l.tap({timeout:20000}):l.click({timeout:20000});
  await page.addInitScript(()=>{
    if(localStorage.getItem('last-city-profile-v03'))return;
    localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:7,map:0,coins:995,eggs:1,wins:1}));
  });
  const url='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const home=page.locator('.lc-cinema-home'),stage=home.locator('.lc-v2-scene');
  const map=home.locator('.lc-map-choices'),roster=home.locator('.lc-roster-strip'),hero=stage.locator('.model-ready .lc-model');
  await hero.waitFor({timeout:50000});
  await page.waitForFunction(()=>lobbyViewer[0]?.scene?.getMeshByName('companion contact')?.isEnabled(),null,{timeout:45000});
  assert.equal(await page.evaluate(()=>lobbyViewer[0].scene.skeletons.length>0),true);
  assert.equal(await roster.locator('[aria-pressed=true]').getAttribute('aria-label'),'Кицунэ');
  const bb=async l=>{const q=await l.boundingBox();assert.ok(q&&q.width>0&&q.height>0);return q};
  const a=await bb(map),b=await bb(stage),c=await bb(roster),d=await bb(home.locator('[data-action=guide]'));
  assert.ok(a.y+a.height<b.y+1&&b.height>=100&&c.y>b.y,[w,h,JSON.stringify({a,b,c,d})].join(' '));
  for(const x of [a,b,c,d,await bb(page.locator('#lobbyFull')),await bb(home.locator('[data-page=tasks]')),await bb(home.locator('[data-page=settings]'))]){
   assert.ok(x.x>=0&&x.y>=0&&x.x+x.width<=w+.5&&x.y+x.height<=h+.5,[w,h,JSON.stringify(x)].join(' '));
  }
  const before=await bb(home.locator('.lc-cinema-cycle').first()),after=await bb(home.locator('.lc-cinema-cycle').last());
  if(w<h){
   const selected=await bb(roster.locator('[aria-pressed=true]'));
   assert.ok(selected.width>=42&&selected.height>=42&&selected.x+selected.width<=c.x+c.width+1,'active touch portrait should fit the scrolling rail');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  }
  assert.ok(before.x+before.width<=c.x+1&&after.x>=c.x+c.width-1&&before.y<c.y+c.height&&after.y<c.y+c.height,'carousel arrows should flank the portraits');
  assert.equal(await map.locator('button').count(),5);
  assert.equal(await roster.locator('button').count(),10);
  assert.equal(await home.locator('.lc-v2-links button').count(),6);
  assert.equal(await page.evaluate(()=>$('hub').scrollHeight<=$('hub').clientHeight+2),true);
  if(process.env.CINEMA_SHOTS)await page.screenshot({path:process.env.CINEMA_SHOTS+'/menu-'+w+'x'+h+'.jpg',type:'jpeg',quality:83});
  if(w>=844){
   const panels={heroes:'Герои',pets:'Спутник для',chests:'Талисманы Сакуры',challenge:'Испытания кланов',setup:'Подготовка к бою',tasks:'Задания',settings:'Настройки'};
   for(const [key,title] of Object.entries(panels)){
    await click(home.locator('[data-page='+key+']').first());
    await page.locator('#hub h2').filter({hasText:title}).first().waitFor({timeout:12000});
    if(key==='tasks')assert.equal(await page.locator('#hub [data-action=guide]').count(),1);
    await click(page.locator('#lobby nav [data-page=home]'));
   }
   await click(map.getByRole('button',{name:'Нео-Токио',exact:true}));
   assert.match(await stage.evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/tokyo\.svg/);
   assert.match(await home.locator('[data-action=guide]').innerText(),/Нео-Токио/);
   await click(home.locator('.lc-cinema-cycle').last());
   assert.equal(await roster.locator('[aria-pressed=true]').count(),1);
   if(!touch){
    await click(map.getByRole('button',{name:'Сад сакуры',exact:true}));
    await click(roster.getByRole('button',{name:'Кицунэ',exact:true}));
    await click(home.locator('.lc-v2-links [data-page=pets]'));
    await click(page.locator('#hub [data-companion=cat]'));
    await click(page.locator('#lobby nav [data-page=home]'));
    await hero.waitFor({timeout:50000});
    await page.waitForFunction(()=>lobbyViewer[0]?.scene?.getMeshByName('companion contact')?.isEnabled(),null,{timeout:45000});
    assert.match(await home.locator('.lc-v2-companion').innerText(),/Пельмешек/);
    await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('last-city-profile-v03'));p.tutorial='complete';localStorage.setItem('last-city-profile-v03',JSON.stringify(p))});
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await home.locator('[data-action=guide]').count(),0);
    assert.match(await home.locator('[data-action=play]').innerText(),/В БОЙ/);
    await hero.waitFor({timeout:50000});
    await page.waitForFunction(()=>lobbyViewer[0]?.scene?.getMeshByName('companion contact')?.isEnabled(),null,{timeout:45000});
    if(process.env.CINEMA_SHOTS)await page.screenshot({path:process.env.CINEMA_SHOTS+'/menu-returning-'+w+'x'+h+'.jpg',type:'jpeg',quality:83});
   }
  }
  assert.deepEqual(errors,[]);
  console.log(w,h, 'five maps, ten portraits, three-dimensional hero and selected companion, no clipping');
  await page.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
