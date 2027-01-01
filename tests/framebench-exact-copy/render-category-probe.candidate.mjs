export function makeRenderCategoryProbe(readDraws,{everyMs=1000,capacity=64}={}){
 let next=-Infinity,active=null,ring=[],open=null;
 const count=()=>{const n=readDraws();return Number.isFinite(n)&&n>=0?n:null};
 return {
  clear(){next=-Infinity;active=null;ring=[];open=null},
  begin(frame,now,{shadowExpected=false,shadowObserved=false}={}){active=null;open=null;if(!Number.isFinite(now)||now<next)return false;next=now+everyMs;active={frame,now,resetSeen:0,resetValid:false,shadow:0,shadowPasses:0,invalid:shadowExpected&&!shadowObserved};return true},
  // SceneInstrumentation resets the engine counter inside onBeforeAnimations,
  // not before scene.render(). Observe that reset exactly once.
  frameReset(){if(!active)return;active.resetSeen++;active.resetValid=active.resetSeen===1&&count()===0;},
  shadowBegin(){if(!active)return;if(!active.resetValid){active.invalid=true;return;}if(open!==null){active.invalid=true;return}const n=count();if(n===null){active.invalid=true;return}open=n},
  shadowEnd(){if(!active)return;if(!active.resetValid){active.invalid=true;return;}const n=count();if(open===null||n===null||n<open)active.invalid=true;else{active.shadow+=n-open;active.shadowPasses++}open=null},
  end(fields){if(!active)return;const n=count(),q=active;
   // SceneInstrumentation.drawCallsCounter is an alias of engine._drawCalls;
   // equality is a consistency check, not an independent hardware measurement.
   const total=q.resetValid&&q.resetSeen===1&&n!==null&&n===fields.meterDraws&&!(n===0&&fields.activeIndices>0)?n:null;
   const shadow=total!==null&&!q.invalid&&open===null&&q.shadow<=total?q.shadow:null;
   ring.push({...fields,frame:q.frame,now:q.now,counterReset:q.resetValid&&q.resetSeen===1,totalDraws:total,shadowDraws:shadow,shadowPasses:q.shadowPasses,nonShadowDraws:shadow===null?null:total-shadow});if(ring.length>capacity)ring.shift();active=null;open=null;},
  between(start,end){return ring.filter(q=>q.now>=start&&q.now<=end)}
 };
}
const METRICS=['meterDraws','totalDraws','shadowDraws','nonShadowDraws','shadowPasses','activeIndices','rigTriangles','poseTriangles','rawTriangles','sceneWallMs'];
export function summarizeRenderCategories(rows){
 const groups=new Map();
 for(const r of rows){const context={cameraMode:r.cameraMode,simulationSpeed:r.simulationSpeed,quality:r.quality,resolution:r.resolution,renderScale:r.renderScale,frameCap:r.frameCap,shadows:r.shadows};const key=JSON.stringify(context);if(!groups.has(key))groups.set(key,{context,rows:[]});groups.get(key).rows.push(r);}
 return {sampledFrames:rows.length,note:'Sampled last up to 64 seconds only; draw split null unless actual scene reset witnessed; meter is the engine counter alias; non-shadow includes other passes; activeIndices and category triangles are not additive; CPU wall time, not GPU completion.',groups:[...groups.values()].map(({context,rows})=>({context,sampledFrames:rows.length,zoomMin:Math.min(...rows.map(r=>r.zoom)),zoomMax:Math.max(...rows.map(r=>r.zoom)),metrics:Object.fromEntries(METRICS.map(k=>{const a=rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b),sum=a.reduce((s,x)=>s+x,0);return [k,a.length?{validSamples:a.length,sampledTotal:sum,mean:sum/a.length,p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1)}:{validSamples:0,sampledTotal:null,mean:null,p95:null,max:null}]}))}))};
}
