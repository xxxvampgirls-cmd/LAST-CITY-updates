/* Current browser UI: fresh player priority, in-world guide and separate combat feedback. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu']});
 try{for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  const chooser=page.locator('.lc-v2-menu button');
  assert.equal(await chooser.first().getAttribute('data-action'),'guide');
  assert.match(await chooser.nth(1).innerText(),/Без подсказок/);
  await page.locator('.lc-map-choices [data-map="1"]').click();
  assert.match(await chooser.first().innerText(),/Нео-Токио/);
  await page.evaluate(()=>{want3D=false;});
  await chooser.first()[touch?'tap':'click']();
  await page.locator('#lcGuideTarget').waitFor({state:'visible'});
  assert.equal(await page.locator('#lcGuideTarget').getAttribute('data-label'),'Линия');
  // Place the real projected target under the guide card as happens at Sakura's opening.
  const overlap=await page.evaluate(()=>{
   const card=$('lcGuide').getBoundingClientRect(),field=$('stage').getBoundingClientRect();
   const u=((card.left+card.right)/2-field.left)*CW/field.width;
   const v=((card.top+card.bottom)/2-field.top)*CH/field.height;
   guideAimAt=time+1;
   guideAim={at:{x:(u-proj.ox)/proj.s,y:(v+23-proj.oy)/proj.s},label:'Линия'};
   placeGuideTarget(false);
   const m=$('lcGuideTarget').getBoundingClientRect();
   return {visible:m.top>=card.bottom||m.bottom<=card.top||m.left>=card.right||m.right<=card.left,
    arrow:$('lcGuideTarget').classList.contains('off-field')};
  });
  assert.deepEqual(overlap,{visible:true,arrow:true});
  if(touch){
   const c=await page.context().newCDPSession(page),r=await page.locator('#stick').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+30,y:y-30,id:1}]});
   await page.waitForFunction(()=>$('stage').dataset.guideStage==='attack');
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await page.keyboard.down('w');
   await page.waitForFunction(()=>$('stage').dataset.guideStage==='attack');
   await page.keyboard.up('w');
  }
  await page.waitForFunction(()=>['Вперёд по линии','Первая цель'].includes($('lcGuideTarget').dataset.label));
  const fallbackAhead=await page.evaluate(()=>{
   if($('lcGuideTarget').dataset.label!=='Вперёд по линии')return null;
   const lane=paths[player.lane??1]||paths[1];
   return (closestF(guideAim.at,lane)-closestF(player,lane))*(side?-1:1)*pathlen(lane);
  });
  if(fallbackAhead!==null)assert.ok(fallbackAhead>28,'first target fallback should point up the lane');
  const separation=await page.evaluate(()=>{
   say('Нет цели рядом · подойди к врагу');
   const g=$('lcGuide').getBoundingClientRect(),n=$('battleNotice').getBoundingClientRect();
   return {guideBottom:g.bottom,noticeTop:n.top,marker:$('lcGuideTarget').dataset.label};
  });
  assert.ok(separation.guideBottom<separation.noticeTop,JSON.stringify(separation));
  assert.match(separation.marker,/^(Вперёд по линии|Первая цель)$/);
  await page.locator('#lcGuideDismiss').click();
  assert.equal(await page.locator('#lcGuideTarget').isVisible(),false);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('.lc-v2-menu button').first().getAttribute('data-action'),'play');
  assert.deepEqual(errors,[]);
  console.log({touch,separation});
  await page.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exitCode=1});
