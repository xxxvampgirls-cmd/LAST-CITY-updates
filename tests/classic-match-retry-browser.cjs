/* Real outcome and retry handler regression, with 3D disabled for repeatable UI/profile checks. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined});
 const mismatches=[];
 try{
 for(const fixture of [
  {width:390,height:844,win:false,guided:true,map:2,hero:5},
  {width:844,height:390,win:true,map:1,hero:1},
  {width:390,height:720,win:true,challenge:true,map:4,hero:6},
  {width:1280,height:760,win:false,map:3,hero:3},
 ]){
  const {width,height,win,guided,challenge,map,hero}=fixture,touch=width<1000,portrait=height>width;
  const page=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,ignoreHTTPSErrors:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // No expensive 3D assets needed: fixtures use actual simulation/DOM/inputs and profile storage.
  await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@/,r=>r.abort());
  await page.goto(origin+'/?v=repeat-match1',{waitUntil:'domcontentloaded',timeout:50000});
  await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
  await page.evaluate(({map,hero})=>{want3D=false;mapPick=map;selected=hero;renderHub();},fixture);
  const press=(el)=>touch?el.tap():el.click();
  if(challenge){
   await press(page.locator('#lobby [data-page="challenge"]:visible').first());
   await press(page.locator('#lobby [data-tier="1"]').first());
  }else await press(page.locator('#lobby [data-action="'+(guided?'guide':'play')+'"]:visible').first());
  if(portrait)await press(page.locator('#portraitPlay'));
  const snapshot=()=>page.evaluate(()=>({mode,map:idx,hero:selected,side,tier:challengeTier,guide:!!guide,rotateBlocked,portraitAllowed,coins:profile.coins,eggs:profile.eggs,over,settled,match:profile.matches,wins:profile.wins,stage:$('stage').dataset.guideStage??null}));
  const start=await snapshot();assert.equal(start.guide,!!guided);assert.equal(start.rotateBlocked,false);assert.equal(start.map,map);
  const conclude=()=>page.evaluate(({win,challenge})=>{
   const ally=heroes.find(h=>h.team===side),enemy=heroes.find(h=>h.team!==side),winner=win?ally:enemy;
   if(challenge){const lord=bosses.find(b=>b.kind==='lord');time=lord.resp-.05;update(.07);if(win)hit(ally,lord,lord.hp+100);else{time=299.99;update(.05);}}
   else {const opposing=bases[1-winner.team];hit(winner,opposing,opposing.hp+100);if(opposing.hp!==opposing.max)throw Error('base immunity regression');for(const t of towers.filter(t=>t.team===opposing.team&&t.lane===1).sort((a,b)=>b.rank-a.rank))hit(winner,t,t.hp+100);hit(winner,opposing,opposing.hp+100);}
  },fixture);
  await conclude();const end=await snapshot();assert.equal(end.over&&end.settled,true);assert.equal(end.coins-start.coins,win?150:45);assert.equal(end.eggs-start.eggs,challenge&&win?1:0);assert.equal(end.match-start.match,1);assert.equal(end.wins-start.wins,win?1:0);
  await page.evaluate(v=>finish(v),win);assert.deepEqual(await snapshot(),end,'duplicate result may not reward twice');
  const recap=page.locator('#result'),retry=recap.getByRole('button',{name:'Повторить',exact:true});
  await recap.getByRole('region',{name:'Ключевые цели'}).waitFor({state:'visible'});
  await press(retry);
  await page.waitForFunction(()=>inMatch&&!over&&!settled&&$('result').hidden,null,{timeout:10000});
  let next=await snapshot();assert.equal(next.mode,start.mode);assert.equal(next.map,start.map);assert.equal(next.hero,start.hero);assert.equal(next.side,start.side);assert.equal(next.tier,start.tier);
  assert.equal(next.coins,end.coins);assert.equal(next.eggs,end.eggs);assert.equal(next.match,end.match);
  if(next.guide!==start.guide||next.rotateBlocked||next.portraitAllowed!==start.portraitAllowed)mismatches.push({fixture,start,next});
  console.log(JSON.stringify({fixture,start,end,next}));
  if(next.rotateBlocked)await press(page.locator('#portraitPlay'));
  await conclude();const again=await snapshot();assert.equal(again.coins-end.coins,win?150:45);assert.equal(again.eggs-end.eggs,challenge&&win?1:0);assert.equal(again.match-end.match,1);
  await press(recap.getByRole('button',{name:'В ЛОББИ',exact:true}));
  await page.locator('#lobby').waitFor({state:'visible'});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof profile==='object');
  const restored=await page.evaluate(()=>[profile.coins,profile.matches,profile.eggs]);
  assert.deepEqual(restored,[again.coins,again.match,again.eggs]);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 assert.deepEqual(mismatches,[],'Повторить должно сохранять настройки матча и разрешение играть вертикально');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
