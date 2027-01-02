/* Real Chromium CSS bounds; no game simulation, GLB or media fetch.
 * Mount the actual stage markup, HUD template and local stylesheets in source order.
 * This targets the observed Phase9 notice/objective overlap independently of terrain. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..'));
const arena=path.join(repo,'arena');
const index=fs.readFileSync(path.join(arena,'index.html'),'utf8');
const hudSource=fs.readFileSync(path.join(arena,'classic-hud.js'),'utf8');
const hudTemplate=hudSource.match(/hud\.innerHTML\s*=\s*`([\s\S]*?)`;/)?.[1];
assert.ok(hudTemplate,'actual HUD template is required');
const links=[...index.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css)(?:\?[^"']*)?["'][^>]*>/gi)].map(m=>m[1]);
assert.ok(links.includes('classic-hud.css'),'actual stylesheet link is required');
const styles=Object.fromEntries(links.map(name=>[name,fs.readFileSync(path.join(arena,name),'utf8')]));
// Fast source/geometry regression guard; not a substitute for Chromium.
const hudCSS=styles['classic-hud.css'];
const compactRule=hudCSS.match(/body\.inmatch #stage:has\(#classicHUD #lcLordObjective:not\(\[hidden\]\)\):not\(:has\(#lcGuide:not\(\[hidden\]\)\)\) #battleNotice:not\(\.lc-battlefield-notice\)\s*\{([^}]+)\}/);
assert.ok(compactRule,'missing compact Lord-aware notice rule');
assert.match(compactRule[1],/top:\s*calc\(var\(--top\) \+ clamp\(34px,6vmin,48px\) \+ 14px\)/);
assert.match(compactRule[1],/left:\s*auto/);
assert.match(compactRule[1],/right:\s*calc\(50% - 60px\)/);
assert.match(compactRule[1],/transform:\s*none/);
assert.match(compactRule[1],/max-width:\s*min\(36vw,\s*calc\(50vw - 76px\)\)/);
assert.match(hudCSS,/#lcLordObjective\{[^}]*left:calc\(50% \+ 68px\)/,'objective column geometry changed: reconsider notice inset');
for(const [w,h] of [[667,320],[844,390],[915,412]]){
 // In the existing full width stage the anchored notice right edge is
 // 50%+60, while fixed Lord column starts at 50%+68. Width cannot erase gap.
 const lordX=w/2+68,noticeRight=w/2+60;
 assert.equal(lordX-noticeRight,8);
 const contentMax=Math.min(.36*w,.5*w-76);
 const minNoticeLeft=noticeRight-contentMax-28; // conservative even if border-box
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const mapRight=clamp(.0115*w,8,19)+(h<=335?76:clamp(.23*h,84,124));
 assert.ok(minNoticeLeft-mapRight>0,'notice can cover minimap');
 const top=clamp(.014*h,7,15);
 const noticeTop=top+clamp(.06*h,34,48)+14;
 const scoreBottom=top+clamp(.06*h,34,48);
 const portraitBottom=top+clamp(.10*h,35,49);
 assert.ok(noticeTop>scoreBottom&&noticeTop>portraitBottom,'notice overlaps score/portrait row');
 // Actual hero text and camera extents still need browser regression below.
 console.log(`${w}x${h}: conservative minimap gap ${(minNoticeLeft-mapRight).toFixed(2)}px; score gap ${(noticeTop-scoreBottom).toFixed(2)}px; portrait gap ${(noticeTop-portraitBottom).toFixed(2)}px`);
}
if(process.argv.includes('--source-only')){
 console.log('CSS scope and 8px edge separation arithmetic PASS (not Chromium layout)');
 process.exit(0);
}
const evidence=process.env.QA_UI_OUT;
if(evidence)fs.mkdirSync(evidence,{recursive:true});
const samples=[[667,320],[844,390],[915,412]];
const rows=[];
function intersects(a,b) { return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top; }
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
 try {
  for(const [width,height] of [...samples,[414,896],[1280,720]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1});
   await page.route('**/*',route=>route.abort()); // layout-only; do not request game assets/fonts/music
   await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>');
   await page.evaluate(({index,hudTemplate,styles})=>{
    const source=new DOMParser().parseFromString(index,'text/html');
    // Inline actual linked CSS in the original order, preserving cascade and media queries.
    for(const node of source.querySelectorAll('style,link[rel=stylesheet]')){
     const href=(node.getAttribute('href')||'').split('?')[0];
     if(node.tagName==='LINK'&&!Object.prototype.hasOwnProperty.call(styles,href))continue;
     const style=document.createElement('style');style.textContent=node.tagName==='STYLE'?node.textContent:styles[href];
     document.head.append(style);
    }
    const main=document.createElement('main');
    const stage=document.importNode(source.getElementById('stage'),true);
    main.append(stage);document.body.append(main);document.body.classList.add('inmatch');
    const hud=document.createElement('div');hud.id='classicHUD';hud.innerHTML=hudTemplate;stage.append(hud);
    const q=id=>document.getElementById(id);
    q('lcStatus').append(q('classicQuickOffer'));
    q('lcLordObjective').hidden=false;q('lcLordTitle').textContent='Лорд через 0:50';q('lcLordDetail').textContent='Осадная волна за захват';
    q('lcHero').hidden=false;q('lcName').textContent='Они';q('lcHP').textContent='320 / 320';q('lcBlue').textContent='0';q('lcRed').textContent='0';q('lcClock').textContent='0:15';
    q('petBattleHud').hidden=false;q('petBattleLabel').textContent='Буран · 1/7 · 0/4';
    q('petBattleUltimate').hidden=false;q('petBattleUltimate').textContent='Ульта питомца';
    q('battleNotice').className='visible';q('battleNotice').textContent='Нет цели рядом · подойди к врагу';
   },{index,hudTemplate,styles});
   const snapshot=async()=>page.evaluate(()=>{
    const q=id=>document.getElementById(id);
    const box=id=>{const n=q(id),r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,display:getComputedStyle(n).display};};
    const notice=box('battleNotice'),lord=box('lcLordObjective');
    return {notice,lord,pet:box('petBattleHud'),petUlt:box('petBattleUltimate'),map:box('lcCartography'),scores:box('lcScores'),hero:box('lcHero'),camera:box('cameraControls'),
     stage:box('stage'),style:{pointerEvents:getComputedStyle(q('battleNotice')).pointerEvents,top:getComputedStyle(q('battleNotice')).top,left:getComputedStyle(q('battleNotice')).left,right:getComputedStyle(q('battleNotice')).right,transform:getComputedStyle(q('battleNotice')).transform},
     lordHit:q('lcLordObjective').contains(document.elementFromPoint((lord.left+lord.right)/2,(lord.top+lord.bottom)/2))};
   });
   const normal=await snapshot();
   if(evidence&&width===844)await page.screenshot({path:path.join(evidence,'hud-844-normal.png')});
   await page.evaluate(()=>document.getElementById('battleNotice').textContent='Слишком далеко от цели · подойди ближе к ближайшему врагу и повтори удар');
   const long=await snapshot();
   await page.evaluate(()=>{document.getElementById('lcLordObjective').hidden=true;document.getElementById('battleNotice').textContent='Нет цели рядом · подойди к врагу'});
   const hidden=await snapshot();
   await page.evaluate(()=>{document.getElementById('lcLordObjective').hidden=false;document.getElementById('battleNotice').classList.add('lc-battlefield-notice');document.getElementById('battleNotice').textContent='Сад Сакуры'});
   const special=await snapshot();
   await page.evaluate(()=>{
    document.getElementById('battleNotice').classList.remove('lc-battlefield-notice');
    const guide=document.createElement('aside');guide.id='lcGuide';document.getElementById('stage').append(guide);
    document.getElementById('battleNotice').textContent='Учебная подсказка';
   });
   const tutorial=await snapshot();
   rows.push({width,height,normal,long,hidden,special,tutorial});
   await page.close();
  }
 }finally{await browser.close();}
 if(evidence)fs.writeFileSync(path.join(evidence,'bounds.json'),JSON.stringify(rows,null,2));
 const compact=rows.filter(r=>samples.some(([w,h])=>r.width===w&&r.height===h));
 const failures=[];
 for(const {width,height,normal,long,hidden,special,tutorial} of compact){
  for(const [mode,s] of [['normal',normal],['long',long]]){
   if(intersects(s.notice,s.lord))failures.push(`${width}x${height} ${mode}: notice intersects Lord objective`);
   if(s.petUlt.display!=='none'&&intersects(s.notice,s.petUlt))failures.push(`${width}x${height} ${mode}: notice intersects pet ultimate`);
   for(const control of ['map','scores','hero','camera']){
    if(s[control].display!=='none'&&intersects(s.notice,s[control]))failures.push(`${width}x${height} ${mode}: notice intersects ${control}`);
   }
   if(s.notice.left<s.stage.left||s.notice.right>s.stage.right)failures.push(`${width}x${height} ${mode}: notice outside stage`);
   assert.equal(s.style.pointerEvents,'none');
  }
  if(!normal.lordHit)failures.push(`${width}x${height}: Lord objective not touch-accessible`);
  // When no objective exists, and for the explicit special battlefield notice,
  // existing center alignment must remain. It is not part of this correction.
  for(const s of [hidden,special,tutorial]){
   const centre=(s.notice.left+s.notice.right)/2;
   assert.ok(Math.abs(centre-(s.stage.left+s.stage.right)/2)<1.5,`${width} ${height} original alignment changed`);
   assert.equal(s.style.pointerEvents,'none');
  }
  console.log(`${width}x${height}`,JSON.stringify({notice:normal.notice,lord:normal.lord,long:long.notice,hidden:hidden.notice,special:special.notice,lordHit:normal.lordHit}));
 }
 for(const r of rows.filter(x=>!compact.includes(x))){
  const s=r.normal;assert.ok(Math.abs((s.notice.left+s.notice.right)/2-(s.stage.left+s.stage.right)/2)<1.5,`unscoped viewport ${r.width} changed`);
 }
 assert.deepEqual(failures,[],'battle notice overlaps existing HUD');
})().catch(e=>{console.error(e);process.exitCode=1});
