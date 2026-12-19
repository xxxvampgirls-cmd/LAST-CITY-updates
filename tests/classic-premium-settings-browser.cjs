/* Verifies rendered lobby and match controls, not just storage setters. */
const assert=require('node:assert/strict');
module.exports=async function verifyRenderMode(browser,base){
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/?gpu=0',{waitUntil:'domcontentloaded'});
  await page.evaluate(mobile=>{
   // Old profile without a render preference; a malformed profile is also safe.
   localStorage.setItem('last-city-profile-v03',mobile?'{invalid':JSON.stringify({hero:1,map:0,coins:924}));
   localStorage.setItem('last-city.classic.render-mode',mobile?'corrupt':'');
  },mobile);
  const press=locator=>mobile?locator.tap():locator.click();
  const openSettings=async()=>{
   await press(page.locator('#lobby [data-page="settings"]:visible').first());
   await page.locator('#lobbyGraphics').waitFor();
  };
  const sound=()=>page.locator('#lobbyMusic');
  await page.reload({waitUntil:'domcontentloaded'});
  await openSettings();
  assert.equal(await page.locator('#lobbyGraphics').innerText(),'Графика: 3D');
  await page.locator('#lobbyQuality').selectOption('Low');
  await page.locator('#lobbyFPS').selectOption('60');
  // Keyboard interaction uses the real native range input and its event.
  await sound().press('Home');await sound().press('ArrowRight');
  assert.equal(Number(await sound().inputValue()),.01);
  await press(page.locator('#lobbyGraphics'));
  assert.equal(await page.locator('#lobbyGraphics').innerText(),'Графика: 2D');
  await page.reload({waitUntil:'domcontentloaded'});
  await openSettings();
  assert.equal(await page.locator('#lobbyGraphics').innerText(),'Графика: 2D','reload restored 3D instead of keeping the user’s 2D mode');
  assert.equal(await page.locator('#renderMode').textContent(),'Графика: 2D');
  assert.equal(await page.locator('#lobbyQuality').inputValue(),'Low');
  assert.equal(await page.locator('#lobbyFPS').inputValue(),'60');
  assert.equal(Number(await sound().inputValue()),.01);
  await press(page.locator('.lc-settings [data-page="home"]'));
  await press(page.locator('#lobby [data-action="play"]'));
  await page.waitForFunction(()=>inMatch&&time>.3&&!assetLoading&&!active3D);
  // Use the real toolbar/confirmation overlay to leave, then restore 3D.
  await press(page.locator('#quickMenu'));
  await press(page.locator('#exitMatch'));
  await press(page.locator('#confirmLeave'));
  await openSettings();
  assert.equal(await page.locator('#lobbyGraphics').innerText(),'Графика: 2D');
  await press(page.locator('#lobbyGraphics'));
  await page.reload({waitUntil:'domcontentloaded'});
  await openSettings();
  assert.equal(await page.locator('#lobbyGraphics').innerText(),'Графика: 3D');
  assert.deepEqual(errors,[]);
  console.log(mobile?'touch':'desktop','kept 2D on reload and in a match, then restored 3D; quality/FPS/music unchanged');
  await page.close();
 }
};
