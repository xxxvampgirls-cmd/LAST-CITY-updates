// Explicit test-preview diagnostics only. No upload, no new service, no gameplay changes.
export const PART_BYTES=4*1024*1024, RAW_BYTES=2048*2048*4;
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
export function terrainMeta(capture){
 const m=capture?.meta?.();
 if(!m||m.version!==1||m.origin!=='canonical-native-worker'||m.W!==2048||m.H!==2048||!hash(m.rgbaSHA)||!hash(m.identitySHA)||!hash(m.paintSHA)||typeof m.identityCanonical!=='string'||!Array.isArray(m.identityInputs?.sources))return null;
 return m;
}
export function terrainSummary(capture,startupWorld=null){
 const m=terrainMeta(capture),b=startupWorld?.groundBake;
 if(!m&&!b?.staticPrebake&&!startupWorld?.prebakeCaptureRequested&&!startupWorld?.prebakeRequested)return null;
 const p=m?.identityInputs?.profile;
 return {captureReady:!!m,staticPrebake:b?.staticPrebake===true,identitySHA:m?.identitySHA??b?.identitySHA??startupWorld?.prebakeIdentity??null,captureError:startupWorld?.prebakeReject??startupWorld?.prebakeCaptureError??null,rgbaSHA:m?.rgbaSHA??b?.rgbaSHA??null,paintSHA:m?.paintSHA??null,sourceCount:m?.identityInputs?.sources?.length??null,dimensions:[2048,2048],
  profile:p?{ua:p.ua,platform:p.platform,renderer:p.renderer,vendor:p.vendor,webGL:p.webGL,dpr:p.dpr,canvasSHA:p.canvasSHA,cores:p.cores,memory:p.memory}:null,
  worldMs:startupWorld?.totalNatureMs??null,groundBakeMs:startupWorld?.groundBakeAwaitMs??null,prebakeCheckMs:startupWorld?.prebakeCheckMs??null,
  note:'Capture mode includes extra diagnostics; do not compare it as a normal FPS run. Metadata stays on your device unless you choose to download/share.'};
}
export function terrainPart(capture,index){
 const m=terrainMeta(capture);if(!m||!Number.isInteger(index)||index<0||index>=4)throw Error('canonical capture not ready');
 const out=new Uint8Array(PART_BYTES),begin=index*PART_BYTES;
 for(let off=0;off<PART_BYTES;off+=196608){const size=Math.min(196608,PART_BYTES-off),s=capture.chunk(begin+off,size);if(typeof s!=='string')throw Error('bad chunk');const raw=atob(s);if(raw.length!==size)throw Error('capture chunk length mismatch');for(let i=0;i<size;i++)out[off+i]=raw.charCodeAt(i);}
 return {bytes:out,name:'LC-Sakura-'+m.rgbaSHA.slice(0,12)+'-rgba-part'+(index+1)+'of4.bin'};
}
export function installDeviceTerrainExport(panel,getCapture){
 const params=new URLSearchParams(location.search);if(params.get('terrainPrebakeCapture')!=='1')return null;
 const box=document.createElement('div');box.hidden=true;box.style.cssText='display:none;margin-top:4px';
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{try{fn()}catch(e){b.textContent='Ошибка: '+String(e.message||e).slice(0,40)}});box.append(b);return b}
 function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 button('Текстура: метаданные',()=>{const m=terrainMeta(getCapture());if(!m)throw Error('capture unavailable');download(new Blob([JSON.stringify(m,null,2)],{type:'application/json'}),'LC-Sakura-'+m.rgbaSHA.slice(0,12)+'-metadata.json')});
 const details=document.createElement('details'),label=document.createElement('summary');label.textContent='При необходимости: RGBA (4 части)';details.append(label);box.append(details);
 for(let i=0;i<4;i++){const b=button('Часть '+(i+1),()=>{const p=terrainPart(getCapture(),i);download(new Blob([p.bytes],{type:'application/octet-stream'}),p.name)});details.append(b)}
 panel.append(box);let lastCapture=null,lastReady=false;return {refresh(){const cap=getCapture();if(cap===lastCapture)return;lastCapture=cap;const yes=!!terrainMeta(cap);if(yes===lastReady)return;lastReady=yes;box.hidden=!yes;box.style.display=yes?'block':'none'}};
}
