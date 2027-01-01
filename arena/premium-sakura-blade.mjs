// PR230 real endpoint / two-band stroke adapted to the EXISTING weapon trail.
// One ribbon, one original-style material, six reused samples, no gameplay writes.
const COUNT=6,COLS=3,life=.29,clamp=v=>Math.max(0,Math.min(1,v)),dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
export function createBladeHistory(){
 const rows=Array.from({length:COUNT},()=>({base:new Float32Array(3),top:new Float32Array(3),time:0}));let count=0,cursor=0,prior=-Infinity;
 const clear=()=>{count=0;cursor=0;prior=-Infinity};
 const at=i=>rows[(cursor+COUNT-1-Math.min(i,count-1))%COUNT];
 return {clear,at,get count(){return count},get time(){return prior},sample(base,top,time){
   if(!Number.isFinite(time)||!base||!top||base.length!==3||top.length!==3||!base.every(Number.isFinite)||!top.every(Number.isFinite)){clear();return false}
   if(time<prior||time-prior>.36||count&&dist(at(0).top,top)>6400)clear();if(time===prior)return false;
   const row=rows[cursor];row.base.set(base);row.top.set(top);row.time=time;cursor=(cursor+1)%COUNT;count=Math.min(COUNT,count+1);prior=time;return true;
 },movement(){let sum=0;for(let i=1;i<count;i++)sum+=Math.sqrt(dist(at(i-1).top,at(i).top))+Math.sqrt(dist(at(i-1).base,at(i).base));return sum;},
 snapshot(){return Array.from({length:count},(_,i)=>({base:Array.from(at(i).base),top:Array.from(at(i).top),time:at(i).time}))}};
}
export function bladeIndices(premium){const out=[];for(let i=1;i<COUNT;i++){const a=(i-1)*COLS,b=i*COLS;for(const [x,y] of premium?[[0,1],[1,2]]:[[0,2]])out.push(a+x,a+y,b+x,b+x,a+y,b+y)}return out}
export function writeBladeRibbon(h,P,C,accent,premium){
 if(h.count<2)return false;
 for(let i=0;i<COUNT;i++){const q=h.at(i),age=Math.max(0,h.time-q.time),fade=clamp(1-age/life),taper=premium?Math.min(.38,age*.9):0;
  for(let j=0;j<COLS;j++){const k=i*COLS+j,f=j===0?taper:j===1?.84:1;for(let a=0;a<3;a++)P[k*3+a]=q.base[a]+(q.top[a]-q.base[a])*f;
   const a=premium?(j===0?.025:j===1?.64:.94)*fade:j===0?.05:j===1?0:.74*(1-i/COUNT);
   for(let c=0;c<3;c++)C[k*4+c]=j===0?accent[c]:1;C[k*4+3]=clamp(a);
  }
 }
 return true;
}
export function installPremiumSakuraTrail(B,scene,weapon,owner){
 const history=createBladeHistory(),ribbon=new B.Mesh('edge-'+weapon.spec.id,scene),P=new Float32Array(COUNT*COLS*3),C=new Float32Array(COUNT*COLS*4),base=new Float32Array(3),top=new Float32Array(3);
 const color=B.Color3.FromHexString(weapon.spec.accent),accent=color.asArray(),indices=[bladeIndices(false),bladeIndices(true)];
 ribbon.setVerticesData('position',P,true);ribbon.setVerticesData('color',C,true);ribbon.setIndices(indices[0]);ribbon.hasVertexAlpha=true;ribbon.isPickable=false;ribbon.alwaysSelectAsActiveMesh=true;
 const material=new B.StandardMaterial('edge light '+weapon.spec.id,scene);material.disableLighting=true;material.emissiveColor=color;material.backFaceCulling=false;material.alphaMode=B.Engine.ALPHA_ADD;material.disableDepthWrite=true;ribbon.material=material;ribbon.setEnabled(false);
 let state=null,time=0,last=-Infinity,ready=false,enabled=false,preview=true,locked=false,mode=false,sampled=0,disposed=false;
 function draw(){const next=enabled&&preview;if(next!==mode){mode=next;ribbon.setIndices(indices[mode?1:0]);}if(!writeBladeRibbon(history,P,C,accent,mode)){ribbon.setEnabled(false);return false}ribbon.updateVerticesData('position',P);ribbon.updateVerticesData('color',C);ribbon.setEnabled(true);return true}
 const obs=scene.onBeforeRenderObservable.add(()=>{if(locked)return;
  if(!ready||!state||state.dead||Number.isFinite(state.stealthAlpha)&&state.stealthAlpha<.999||!(state.strike>0||state.cast)||!owner.isEnabled()||!weapon.mesh.isEnabled()){history.clear();ribbon.setEnabled(false);return}
  const now=performance.now();if(now-last<13)return;last=now;
  const sockets=weapon.endpoints;sockets.top.computeWorldMatrix(true);sockets.base.computeWorldMatrix(true);sockets.top.getAbsolutePosition().toArray(top);sockets.base.getAbsolutePosition().toArray(base);
  if(history.sample(base,top,time))sampled++;draw();
 });
 const dispose=()=>{if(disposed)return;disposed=true;ready=false;state=null;history.clear();scene.onBeforeRenderObservable.remove(obs);ribbon.dispose();material.dispose();};
 owner.onDisposeObservable.addOnce(dispose);
 const update=(h,t)=>{state=h;if(Number.isFinite(t))time=t;};
 update.prepare=async()=>{if(disposed)return false;await material.forceCompilationAsync(ribbon);if(disposed)return false;ready=true;return true};
 update.dispose=dispose;
 update.setEnabled=on=>{enabled=on===true;if(locked)draw();return enabled};
 update.setPreview=on=>{preview=on===true;if(locked)draw();return preview};
 update.lockHistory=on=>{if(on){if(!ribbon.isEnabled()||history.count<2||history.movement()<.05)return false;locked=true;draw();return true}locked=false;history.clear();ribbon.setEnabled(false);return true};
 update.inspect=()=>({ready,enabled,preview,locked,active:ribbon.isEnabled(),count:history.count,movement:history.movement(),sampled,time,sourceSockets:[weapon.endpoints.base.name,weapon.endpoints.top.name],mesh:ribbon.name,material:material.name,indices:ribbon.getTotalIndices(),vertices:ribbon.getTotalVertices(),rows:history.snapshot()});
 return update;
}

// One bounded preparation attempt. A late compiler completion cannot re-enable a disposed trail.
export async function preparePremiumTrail(trail,timeoutMs=4000){
 let timer;try{const ok=await Promise.race([Promise.resolve().then(()=>trail.prepare()),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeoutMs)})]);if(ok===true){trail.setEnabled(true);return true;}}catch(error){console.warn('Sakura premium trail warmup failed',error)}finally{clearTimeout(timer)}
 trail.dispose();return false;
}
