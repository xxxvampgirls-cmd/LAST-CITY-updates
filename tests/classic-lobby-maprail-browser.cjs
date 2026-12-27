/* Checks the real landing page + Babylon match plus an offline peak test. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg'};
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
 const errors=[];
 for(const [width,height,mobile] of [[320,568,true],[360,640,true],[667,375,true],[844,390,true],[1280,720,false]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  page.on('pageerror',e=>errors.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  const rail=page.locator('.lc-map-choices'),stage=page.locator('.lc-v2-scene'),roster=page.locator('.lc-roster-strip'),play=page.locator('#lobby [data-action="play"]');
  await rail.waitFor();
  assert.deepEqual(await page.evaluate(()=>[bridgeExperimental,duelExperimental]),[true,true],'fresh Classic must enable approved experiments');
  const [a,b,c,d]=await Promise.all([rail.boundingBox(),stage.boundingBox(),roster.boundingBox(),play.boundingBox()]);
  assert.equal(await rail.getByRole('button').count(),5);
  assert.deepEqual(await rail.getByRole('button').evaluateAll(bs=>bs.map(b=>+b.dataset.map)),[0,3,1,2,4]);
  assert.deepEqual(await page.evaluate(()=>{const box=document.createElement('div');box.innerHTML=mapCards();return [...box.querySelectorAll('button[data-map]')].map(b=>+b.dataset.map)}),[0,3,1,2,4]);
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#maps button[data-map]')].map(b=>+b.dataset.map)),[0,3,1,2,4]);
  const expand=await page.locator('#lobbyFull').boundingBox();assert.ok(expand&&expand.x+expand.width<=width,'fullscreen control clipped');
  assert.equal(await roster.getByRole('button').count(),10);
  assert.ok(a&&b&&c&&d&&a.y+a.height<b.y+1&&c.y>b.y&&b.height>100&&d.y+d.height<height&&c.y+c.height<height,[width,height,JSON.stringify({a,b,c,d})].join(' '));
  await page.evaluate(()=>{window.oldLobbyPreview=document.querySelector('.lc-v2-scene');});
  if(!mobile){
    await rail.getByRole('button',{name:'Сад сакуры',exact:true}).focus();
    await page.keyboard.press('End');
    assert.equal(await rail.getByRole('button',{name:'Последний город',exact:true}).getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Home');
    assert.equal(await rail.getByRole('button',{name:'Сад сакуры',exact:true}).getAttribute('aria-pressed'),'true');
    await page.keyboard.press('ArrowRight');
    assert.equal(await rail.getByRole('button',{name:'Ледяная цитадель',exact:true}).getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>profile.map),3,'stable winter map ID remains 3');
  }
  for(const [i,name] of [[1,'Нео-Токио'],[3,'Ледяная цитадель'],[4,'Последний город'],[1,'Нео-Токио']]){
    await rail.getByRole('button',{name,exact:true}).click();
    assert.equal(await rail.locator('[aria-pressed=true]').count(),1);
    assert.ok((await stage.evaluate(e=>getComputedStyle(e,'::before').backgroundImage)).includes('/lobby-art/'+['sakura','tokyo','chimera','citadel','last-city'][i]+'.svg'),'selected map art must remain visible under the lobby glow');
    assert.ok(await page.evaluate(([k,title])=>mapPick===k&&profile.map===k&&document.querySelector('[data-selected-map]').textContent.includes(title)&&window.oldLobbyPreview===document.querySelector('.lc-v2-scene'),[i,name]));
  }
  if(width===667||width===844){
   await roster.locator('[data-hero="8"]').click();
   const framing=await stage.evaluate(s=>{
    const figure=s.querySelector('.lc-fullbody'),canvas=figure.querySelector('canvas');
    const model=s.querySelector('h2'),style=getComputedStyle(model);
    return {zoom:canvas.getBoundingClientRect().height/figure.clientHeight,canvasHeight:canvas.getBoundingClientRect().height,figureHeight:figure.clientHeight,transform:getComputedStyle(canvas).transform,line:parseFloat(style.lineHeight),
     title:model.clientHeight,padding:parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)};
   });
   // clientHeight is integer-rounded while a CSS bounding rect preserves subpixels.
   assert.ok(Math.abs(framing.canvasHeight-framing.figureHeight)<=1&&framing.transform==='none','Lava Golem must use an uncropped full-body canvas: '+JSON.stringify(framing));
   assert.ok(framing.title<=framing.line+framing.padding+1,'title should leave space for the Lava Golem’s feet');
   await roster.locator('[data-hero="5"]').click();
   assert.equal(await stage.locator('h2').evaluate(h=>{
    const css=getComputedStyle(h);
    return h.clientHeight<=parseFloat(css.lineHeight)+parseFloat(css.paddingTop)+parseFloat(css.paddingBottom)+1;
   }),true,'long hero title should not push into the preview');
   const ninja=stage.locator('.lc-fullbody.model-ready canvas[data-hero-id="5"]');
   await ninja.waitFor({state:'visible',timeout:90000});
   assert.equal(await ninja.evaluate(el=>getComputedStyle(el).transform),'none','Silver Ninja should be framed from head to feet');
   assert.ok(await page.evaluate(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).some(s=>{
    const blade=s.getMeshByName('classic-weapon-oni');
    return blade?.parent?.name==='hand1'&&blade.isEnabled()&&blade.getTotalIndices()>300;
   })), 'Silver Ninja should display the real battle blade on the original main hand');
  }
  if(width===844){
    await roster.locator('[data-hero="6"]').click();
    const guardian=stage.locator('.lc-fullbody.model-ready canvas[data-hero-id="6"]');
    await guardian.waitFor({state:'visible',timeout:90000});
    assert.ok(await page.evaluate(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).some(s=>{
      const sickle=s.getMeshByName('classic-weapon-zhnec');
      return sickle?.parent?.name==='hand1'&&sickle.isEnabled()&&sickle.getTotalIndices()>1100;
    })), "Forest Guardian must show his actual battle sickle in the lobby");
    await roster.locator('[data-hero="3"]').click();
    const oni=stage.locator('.lc-fullbody.model-ready canvas[data-hero-id="3"]');
    await oni.waitFor({state:'visible',timeout:90000});
    assert.equal(await oni.evaluate(el=>getComputedStyle(el).transform),'none','Oni must not use the generic crop');
    const mounted=await page.evaluate(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).some(s=>{
      const prop=s.getMeshByName('classic-weapon-voron');
      return prop?.parent?.name==='hand-1'&&prop.isEnabled()&&prop.getTotalIndices()>0;
    }));
    assert.ok(mounted,'Show the actual battle resonator, attached to Oni’s existing hand bone');
  }
  await roster.getByRole('button',{name:'Кицунэ',exact:true}).click();
  assert.equal(await roster.getByRole('button',{name:'Кицунэ',exact:true}).getAttribute('aria-pressed'),'true');
  if(width===844||width===1280){
    const kitsune=stage.locator('.lc-fullbody.model-ready canvas[data-hero-id="7"]');
    await kitsune.waitFor({state:'visible',timeout:90000});
    assert.equal(await kitsune.evaluate(el=>getComputedStyle(el).transform),'none','Kitsune should be shown head to feet');
    const hammer=await kitsune.evaluate(el=>{
      const eng=BABYLON.EngineStore.Instances.find(e=>e.getRenderingCanvas()===el);
      const scene=eng?.scenes[0], mesh=scene?.getMeshByName('classic-weapon-nexia');
      if(!mesh?.isEnabled())return null;
      const width=eng.getRenderWidth(),height=eng.getRenderHeight(),identity=BABYLON.Matrix.Identity();
      const vp=scene.activeCamera.viewport.toGlobal(width,height);
      mesh.computeWorldMatrix(true);
      const points=mesh.getBoundingInfo().boundingBox.vectorsWorld.map(p=>BABYLON.Vector3.Project(p,identity,scene.getTransformMatrix(),vp));
      return {hand:mesh.parent?.name,triangles:mesh.getTotalIndices()/3,
        inFrame:points.every(p=>p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height)};
    });
    assert.ok(hammer?.hand==='hand1'&&hammer.triangles>=300&&hammer.inFrame,
      'Kitsune must show the actual prism hammer on her original main hand within the 3D canvas: '+JSON.stringify(hammer));
    await page.screenshot({path:'kitsune-lobby-'+width+'.jpg',quality:91});
  }
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await rail.getByRole('button',{name:'Нео-Токио',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await roster.getByRole('button',{name:'Кицунэ',exact:true}).getAttribute('aria-pressed'),'true');
  if(width===844){
    await play.tap();
    await page.waitForFunction(()=>inMatch&&!assetLoading&&idx===1&&player.spec.name==='Кицунэ'&&modernRenderer?.info().riggedHeroes===10,null,{timeout:90000});
    const face=page.locator('#lcFace');
    await face.waitFor({state:'visible'});
    await page.waitForFunction(()=>{const face=document.querySelector('#lcFace');return face?.complete&&face.naturalWidth>0&&new URL(face.src).pathname.endsWith('/hero-portraits/hero-7.webp');});
    assert.ok(await page.evaluate(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).some(scene=>{
      const weapon=scene.getMeshByName('classic-weapon-nexia');
      return weapon?.parent?.name==='hand1'&&weapon.isEnabled()&&weapon.getTotalIndices()>300;
    })),'Kitsune retains her actual combat hammer in a fully loaded 5×5');
    await page.screenshot({path:'kitsune-match-844.jpg',quality:91});
    // One shared production HUD, exercised as each playable hero on Sakura Garden.
    // The former centre-distance cutoff hid the button from ranged heroes already in reach.
    await page.evaluate(()=>{window.bridgeTestTick=update;update=()=>{};want3D=false;active3D=false;bridgeExperimental=true;});
    const bridge=page.locator('#bridgeDirectControl');
    for(let id=0;id<10;id++){
      const setup=await page.evaluate(id=>{selected=id;side=current().side;$('side').value=String(side);reset(0);time=181;renderClock=time;devBots=true;nextWave=time+100;minions=[];fx=[];pendingHits=[];const b=river.bridgeState.bridges[1];for(const h of heroes){if(h!==player)Object.assign(h,nearestFree(along(paths[h.lane],h.team?.94:.06),heroRadius(h)))}Object.assign(player,nearestFree(bridgeNearBank(b,side,83+Math.min(player.spec.range-5,235)),heroRadius(player)));player.cd=time;syncBridgeDirect();return {hero:player.spec.name,hp:b.hp,edge:D(player,bridgeAim(player,b))};},id);
      assert.ok(await bridge.isVisible(),'Bridge action missing: '+JSON.stringify(setup));assert.ok(await bridge.isEnabled());
      await bridge.tap();assert.equal(await page.evaluate(()=>lockedTarget?.kind),'bridge');
      const hit=await page.evaluate(()=>{const b=river.bridgeState.bridges[1];for(let i=0;i<480&&b.hp===b.max;i++)window.bridgeTestTick(1/60);syncBridgeDirect();return {hp:b.hp,actor:b.lastHitName};});
      assert.ok(hit.hp<setup.hp&&hit.actor===setup.hero,JSON.stringify({setup,hit}));
      await bridge.tap();assert.equal(await page.evaluate(()=>lockedTarget),null);
    }
    const limits=await page.evaluate(()=>{const b=river.bridgeState.bridges[1];time=179;syncBridgeDirect();const early=bridgeDirect.hidden;time=181;syncBridgeDirect();const ready=!bridgeDirect.hidden;b.immuneUntil=999;syncBridgeDirect();const immune=bridgeDirect.hidden;return {early,ready,immune}});
    assert.deepEqual(limits,{early:true,ready:true,immune:true});
    console.log('All ten heroes: contextual bridge touch, damage and cancellation; gate and immunity.');
    // A deliberate opt-out must not silently hide the reason for the missing control.
    await page.evaluate(()=>{bridgeExperimental=false;saveExperimentPreference('bridges',false);reset(0);time=340;renderClock=time;const b=river.bridges[2];Object.assign(player,nearestFree({x:b.x-b.c*115,y:b.y-b.s*115},heroRadius(player)));syncBridgeDirect()});
    assert.equal(await bridge.getAttribute('data-mode'),'opt-in');assert.ok(await bridge.isVisible());await bridge.tap();
    assert.deepEqual(await page.evaluate(()=>[!!river.bridgeState,bridgeExperimental,localStorage.getItem('classic.experiment.bridges.v2')]),[false,true,'1']);
    await page.evaluate(()=>{reset(0);time=340;renderClock=time;const b=river.bridgeState.bridges[2];Object.assign(player,nearestFree({x:b.x-b.c*115,y:b.y-b.s*115},heroRadius(player)));syncBridgeDirect()});
    assert.equal(await bridge.getAttribute('data-mode'),'attack');assert.ok(await bridge.isEnabled());
    console.log('Fresh experiments default on; opt-out contextual hint enables the next match only.');


  }
  console.log(width,height,'five maps, ten heroes, no clipping, map persistence');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

