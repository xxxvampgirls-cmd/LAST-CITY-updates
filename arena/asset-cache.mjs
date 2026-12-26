import {loadWinterAtlas,loadWinterMaps} from './ice-surface.mjs?v=frost8';
// Versioned browser cache of deterministic painted maps; browser storage is optional.
import {terrainCanvas} from './terrain-canvas.mjs?v=frost8';
const DB='last-city-assets-100',STORE='terrain',memory=new Map();
let dbPromise;
function db(){if(!('indexedDB' in globalThis))return Promise.resolve(null);if(!dbPromise)dbPromise=new Promise(resolve=>{let req;try{req=indexedDB.open(DB,1)}catch{return resolve(null)}req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=req.onblocked=()=>resolve(null);setTimeout(()=>resolve(null),1200)});return dbPromise}
async function read(key){try{const d=await db();if(!d)return null;return await new Promise(resolve=>{let q=d.transaction(STORE,'readonly').objectStore(STORE).get(key);q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>resolve(null);setTimeout(()=>resolve(null),1200)})}catch{return null}}
async function save(key,canvas){try{let d=await db();if(!d)return;let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)return;let tx=d.transaction(STORE,'readwrite');tx.objectStore(STORE).put({blob,water:canvas.lcWater||[]},key)}catch(e){console.debug('Terrain cache disabled',e)}}
// Non-Sakura layouts can change without changing the board size.
// Hash only paint-relevant static geometry, never HP, animation or match state.
function terrainLayoutKey(w){
 const point=p=>[p.x,p.y,p.r??0,p.kind??'',p.type??''];
 const input=JSON.stringify([w.paths.map(l=>l.map(point)),w.cross.map(l=>l.map(point)),...[w.bases,w.camps,w.bosses,w.rocks,w.bush].map(group=>group.map(point))]);
 let hash=2166136261;for(let i=0;i<input.length;i++)hash=Math.imul(hash^input.charCodeAt(i),16777619);
 return (hash>>>0).toString(16);
}
export async function preparedTerrain(w,neo='off'){const [atlas,maps]=w.ice?await Promise.all([loadWinterAtlas(),['High','Ultra'].includes(window.classicHUD?.quality)?loadWinterMaps():null]):[null,null];let key='100.1:'+w.index+':'+w.size+(w.index===0?'':':layout1797:'+terrainLayoutKey(w))+(neo==='off'?'':':neo5:'+neo)+(w.ice?':ice-highlands-frost8b'+(atlas?':painted':':fallback'):''),entry=memory.get(key);if(entry){entry.iceMaterialAtlas=atlas;entry.iceMaterialMaps=maps;return {canvas:entry,source:'RAM'}};
 let record=await read(key),c;if(record?.blob&&typeof createImageBitmap==='function'){try{let img=await createImageBitmap(record.blob);c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);img.close();c.lcWater=record.water||[];c.iceMaterialAtlas=atlas;c.iceMaterialMaps=maps;memory.clear();memory.set(key,c);return {canvas:c,source:'IndexedDB'}}catch{}}
 c=terrainCanvas(w,neo,atlas);c.iceMaterialAtlas=atlas;c.iceMaterialMaps=maps;memory.clear();memory.set(key,c);void save(key,c);return {canvas:c,source:'generated'}
}
