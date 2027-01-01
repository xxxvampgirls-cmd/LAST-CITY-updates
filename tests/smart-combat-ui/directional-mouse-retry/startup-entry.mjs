// Read-only actual page observation, installed before the single genuine Play
// click. Console relay delivers progress receipts even if a later task blocks
// the main thread; never call prepareMatch()/begin() or assign gameplay state.
export async function installStartupEntryWitness(p){
 return p.evaluate(()=>{
  if(window.__lcStartupEntryWitness)throw Error('duplicate startup entry witness');
  const timeNow=()=>performance.now();
  const snapshot=()=>{
   try{
    const timing=window.__lcMobileTerrainTiming??null,nature=window.naturePreviewInspect?.()?.status?.startupDetail??null,art=$('artScene'),loading=$('assetLoading');
    let rigs=null,rendered=null,rendererError=null;
    try{rigs=modernRenderer?.info()?.riggedHeroes??null;rendered=modernRenderer?.renderedFrames??null}catch(e){rendererError=String(e.message||e)}
    const predicates={inMatch:!!inMatch,active3D:!!active3D,notLoading:!assetLoading,matchTimeGt025:time>.25,tenRigs:rigs===10,canvasVisible:!!art&&!art.hidden};
    return {at:timeNow(),predicates,ready:Object.values(predicates).every(Boolean),state:{time,assetLoading,assetProgress,assetStep:$('assetStep')?.textContent??null,loadingHidden:loading?.hidden??null,preparedSerial,modernSerial,loadingSerial,backend:modernBackend,rendererPresent:!!modernRenderer,rendered,rigs,rendererError,want3D,babylonFailed,modernFailed,forceThree,over,paused,menuOpen,exitOpen,rotateBlocked,documentHidden:document.hidden,kickoff:kickoffActive(),orientation:innerWidth+'x'+innerHeight,bodyInMatch:document.body.classList.contains('inmatch'),lobbyVisible:!$('lobby')?.hidden,babylon:!!window.BABYLON,lcBabylon:!!window.LCBabylon},timing,nature};
   }catch(e){return {at:timeNow(),error:String(e.message||e)}}
  };
  const relay=(kind,event)=>console.log('LC_ENTRY_WITNESS '+JSON.stringify({kind,event:event?{type:event.type,trusted:event.isTrusted,pointerType:event.pointerType??null,target:event.target.closest?.('button')?.dataset?.action??null}:null,...snapshot()}));
  const listener=e=>{const b=e.target.closest?.('#lobby [data-action="play"]');if(!b)return;relay('play-capture',e);if(e.type==='click')queueMicrotask(()=>relay('play-handler-returned'))};
  for(const t of ['pointerdown','pointerup','click'])document.addEventListener(t,listener,true);
  const observer=new MutationObserver(()=>relay('loading-progress'));const box=$('assetLoading');if(box)observer.observe(box,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true,characterData:true});
  let ticks=0;const timer=setInterval(()=>{if(++ticks>300){stop();return}relay('heartbeat')},1000);
  function stop(){clearInterval(timer);observer.disconnect();for(const t of ['pointerdown','pointerup','click'])document.removeEventListener(t,listener,true)}
  window.__lcStartupEntryWitness={snapshot,stop};relay('before-play');return true;
 });
}
