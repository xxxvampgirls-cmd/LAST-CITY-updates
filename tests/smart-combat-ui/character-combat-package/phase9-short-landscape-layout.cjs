/* Chromium exact source-DOM layout only. Does not load a match, buy an item,
 * render any 3D game assets, or measure mobile GPU performance. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),arena=path.join(repo,'arena');
const index=fs.readFileSync(path.join(arena,'index.html'),'utf8'),hud=fs.readFileSync(path.join(arena,'classic-hud.js'),'utf8'),readability=fs.readFileSync(path.join(arena,'classic-combat-readability.js'),'utf8');
function span(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j);}
const hudTemplate=hud.match(/hud\.innerHTML\s*=\s*`([\s\S]*?)`;/)?.[1];assert.ok(hudTemplate&&hudTemplate.includes('id="lcLordObjective"'));
const cssLinks=[...index.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css)(?:\?[^"']*)?["'][^>]*>/gi)].map(m=>m[1]);
const styles=Object.fromEntries(cssLinks.map(f=>[f,fs.readFileSync(path.join(arena,f),'utf8')]));
assert.ok(styles['classic-hud.css']&&styles['classic-shop-tray.css']);
const itemCode=[span(index,'const ITEMS=','const availableStrategyItems='),span(index,'const SHOP_ITEM_ART=','// One purchased item authority'),span(index,'function syncQuickProgress()','// A secondary touch')].join('\n');
const commandCode=[span(hud,'const glyphs =','function hudPreference'),span(hud,'const commands =','// Mouse/touch already starts an attack')].join('\n');
const variants=[[640,320],[667,320],[719,360],[844,390],[915,412],[360,800]].flatMap(([width,height])=>[false,true].flatMap(en=>[3,4].map(id=>({width,height,en,id}))));
assert.equal(variants.length,24);assert.match(itemCode,/compactPassive=shopItemPassive\(item,en,true\)/);
assert.match(commandCode,/block:\[/);assert.match(commandCode,/dodge:\[/);assert.match(commandCode,/heavy:\[/);
assert.match(index,/#classicQuickOffer \.lc-quick-offer-copy \.lc-quick-offer-stats\{[^}]*overflow-wrap:anywhere/);
assert.match(styles['classic-hud.css'],/max-width:719px\) and \(max-height:360px\)[\s\S]*right:calc\(var\(--right\) \+ 146px\);top:calc\(var\(--top\) \+ 90px\);width:140px/);
if(process.argv.includes('--source-only')){console.log('24 exact source-DOM scenarios present; Chromium layout NOT executed');process.exit(0);}
const {chromium}=require('playwright-core'),out=process.env.QA_UI_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
const failed=[],records=[];
const overlaps=(a,b)=>a&&b&&a.visible&&b.visible&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
 try{
  for(const v of variants){
   const {width,height,en,id}=v,page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1});
   await page.route('**/*',r=>r.abort()); // original CSS inline, no media/assets/fonts/network
   await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body></body></html>');
   const result=await page.evaluate(({index,hudTemplate,styles,itemCode,commandCode,en,id})=>{
    const src=new DOMParser().parseFromString(index,'text/html'),$=id=>document.getElementById(id);
    for(const n of src.querySelectorAll('style,link[rel=stylesheet]')){
     const href=(n.getAttribute('href')||'').split('?')[0],style=document.createElement('style');
     style.textContent=n.tagName==='STYLE'?n.textContent:styles[href];document.head.append(style);
    }
    document.documentElement.lang=en?'en':'ru';document.body.classList.add('inmatch');
    const main=document.createElement('main'),stage=document.importNode(src.getElementById('stage'),true);
    main.append(stage);document.body.append(main);stage.dataset.hudSize='normal';stage.dataset.hudOpacity='85';
    const h=document.createElement('div');h.id='classicHUD';h.innerHTML=hudTemplate;stage.append(h);
    $('lcStatus').append($('classicQuickOffer'));$('lcLordObjective').hidden=false;
    const set=(id,t)=>{$(id).textContent=t};
    set('lcLordTitle',en?'Lord in 0:50':'Лорд через 0:50');set('lcLordDetail',en?'Siege wave on capture':'Осадная волна за захват');
    set('lcName',en?'Oni':'Они');set('lcHP','320 / 320');set('lcLv','5');set('lcBlue','1');set('lcRed','1');set('lcClock','2:15');
    $('petBattleHud').hidden=false;set('petBattleLabel',en?'Buran · 5/7 · 0/4':'Буран · 5/7 · 0/4');
    // Match controls recorded from actual HUD command construction. No handlers invoked.
    new Function('$','stage','cameraInputAllowed',`const skills=stage.querySelector('.skills'),selected=0;window.axeNinja=false; ${commandCode}`)($,stage,()=>false);
    // Actual match shop wallet DOM and representative 250-gold state, not a purchase.
    $('quickShop').innerHTML='<span id="lcGold"></span>';set('lcGold','250');
    const camera=document.createElement('button');camera.id='cameraToggle';camera.type='button';camera.textContent=en?'Camera':'Камера';$('cameraControls').prepend(camera);
    const util=$('combatUtility'),home=document.importNode(src.getElementById('home'),true);util.append(home);
    for(const [id,t] of [['thirdPersonCamera','Camera'],['tacticButton','⚑'],['module','Module'],['targetMode','Target']]){const b=document.createElement('button');b.id=id;b.textContent=t;util.append(b);}
    // The existing offer renderer consumes controlled recommendation id / player gold.
    // This fixture is layout coverage, not a recommendation or transaction test.
    const item=new Function('$','id','en',`let quickOfferCacheKey='',quickOfferCache=null,quickOfferShown=null,quickOfferEpoch=0,quickOfferPointer=null,quickBranchPanel=null,modernSerial=1,nextControls=true,player={gold:250};const quickOfferKey=()=>String(id),quickOfferDecision=()=>({id,preferred:id,fallback:false}),quickProgressAllowed=()=>true,evolutionReady=()=>true;
    ${itemCode}
    syncQuickProgress();return {name:shopItemName(ITEMS[id],en),price:ITEMS[id].price,stats:shopItemStats(ITEMS[id],en),passive:shopItemPassive(ITEMS[id],en),compact:shopItemPassive(ITEMS[id],en,true)};`)($,id,en);
    const box=n=>{if(!n)return null;const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,visible:s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0,pointerEvents:s.pointerEvents};};
    const offer=$('classicQuickOffer'),ob=box(offer),controls={};
    for(const k of ['lcLordObjective','lcHero','lcCartography','lcScores','petBattleHud','petBattleUltimate','quickShop','quickMenu','matchClose','cameraControls','combatUtility','stick','classicQuickEvolution'])controls[k]=box($(k));
    for(const n of stage.querySelectorAll('.skills [data-command]'))controls[n.dataset.command]=box(n);
    const textBoxes=[...offer.querySelectorAll('b,.lc-quick-offer-copy span')].map(n=>{
     const r=document.createRange();r.selectNodeContents(n);
     return {text:n.textContent,box:box(n),rects:[...r.getClientRects()].map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height})),scrollWidth:n.scrollWidth,clientWidth:n.clientWidth,scrollHeight:n.scrollHeight,clientHeight:n.clientHeight};
    });
    const hit=document.elementFromPoint((ob.left+ob.right)/2,(ob.top+ob.bottom)/2),wallet=$('lcGold');
    return {item,offer:ob,stage:box(stage),controls,textBoxes,hit:offer===hit||offer.contains(hit),text:offer.innerText,aria:offer.getAttribute('aria-label'),title:offer.title,icon:offer.querySelector('svg')?.dataset.itemArt,wallet:{text:wallet.innerText,box:box(wallet)},upgrade:$('classicQuickEvolution').textContent,skillCount:stage.querySelectorAll('.skills [data-command]').length};
   },{index,hudTemplate,styles,itemCode,commandCode,en,id});
   const tag=`${width}x${height}-${en?'en':'ru'}-item${id}`,err=m=>failed.push(tag+': '+m);
   records.push({tag,...result});
   if(!result.offer?.visible||!result.hit||result.offer.pointerEvents==='none')err('offer not touch accessible');
   if(result.offer.height<44)err('offer below existing 44px minimum');
   if(result.offer.left<result.stage.left-.5||result.offer.right>result.stage.right+.5||result.offer.top<result.stage.top-.5||result.offer.bottom>result.stage.bottom+.5)err('offer outside stage');
   for(const [k,b] of Object.entries(result.controls))if(overlaps(result.offer,b))err('offer overlaps '+k);
   if(result.skillCount!==7)err('not all seven actual commands mounted');
   if(!result.icon||!result.text.includes(result.item.name)||!result.text.includes(String(result.item.price))||!result.text.includes(result.item.stats)||!result.text.includes(result.item.compact))err('visible real item stat/name/price/passive/icon missing');
   if(!result.aria?.includes(result.item.passive)||!result.title?.includes(result.item.passive))err('full passive absent from ARIA/title');
   if(result.wallet.text!=='250'||!result.wallet.box?.visible)err('wallet amount not visible');
   if(!result.controls.classicQuickEvolution?.visible)err('available skill upgrade not visible');
   for(const t of result.textBoxes){
    if(t.scrollWidth>t.clientWidth+1||t.scrollHeight>t.clientHeight+1)err('text overflow: '+t.text);
    for(const r of t.rects)if(r.width&&r.height&&(r.left<result.offer.left-1||r.right>result.offer.right+1||r.top<result.offer.top-1||r.bottom>result.offer.bottom+1))err('text fragment clipped: '+t.text);
   }
   if(out)await page.screenshot({path:path.join(out,tag+'.png')});await page.close();console.log(tag,failed.filter(x=>x.startsWith(tag+':')).length?'FAIL':'PASS',JSON.stringify(result.offer));
  }
 }finally{await browser.close();}
 if(out)fs.writeFileSync(path.join(out,'source-short-landscape-layout.json'),JSON.stringify({scope:'CSS/source-DOM fixture only; NOT gameplay or hardware FPS',records,failed},null,2));
 assert.deepEqual(failed,[], 'Short landscape fixture layout failures');
 console.log('24 compact DOM cases PASS; NOT a match, purchase or physical phone test');
})().catch(e=>{console.error(e);process.exitCode=1});
