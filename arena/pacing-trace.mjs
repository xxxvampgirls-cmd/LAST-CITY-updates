// Optional consumer of existing stallDetail stamps; never times draw itself.
// Interval is completion-to-completion, not GPU time or RAF presentation.
const engineFields=['engineBegin','setupEnd','resizeEnd','cameraEnd','distanceEnd','worldEnd','actorEnd','sceneEnd','engineEnd'];
const engineLabels=['setup','resize','camera','distanceHorizon','worldPrep','actorPrep','sceneRender','engineTail'];
const valid=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
export function createPacingTrace({threshold=50,maxRows=12}={}){
 let prevEnd=null,match=null,stalls=0,invalid=0,samples=0,active=false;const rows=[];
 let shaderOwners=null;
 function captureOwners(d,interval,context){
  if(!d)return;
  shaderOwners??={supported:d.supported===true,frames:0,before:0,after:0,overflow:0,reportOverflow:0,orphans:0,pending:0,errors:0,observerMismatch:0,incompleteFrames:0,rows:[]};
  const a=shaderOwners;a.frames++;if(d.supported!==true){a.supported=false;a.reason=d.reason||'unsupported';return;}
  for(const k of ['before','after','overflow','orphans','pending','errors'])a[k]+=Number.isInteger(d[k])?d[k]:0;if(d.matchedObserver!==true)a.observerMismatch++;if(d.complete!==true)a.incompleteFrames++;
  for(const r of d.rows||[]){if(a.rows.length>=48){a.reportOverflow++;continue}a.rows.push({...r,owner:r.owner?{...r.owner}:null,intervalMs:Number.isFinite(interval)?interval:null,context:context?{...context}:null})}
 }

 function observe(p,end,id,ready){
  if(match!==id){match=id;prevEnd=null;active=false;rows.length=0;stalls=invalid=samples=0;shaderOwners=null;}
  if(!p){prevEnd=null;active=false;return;}
  if(!ready||!Number.isFinite(end)||!Number.isFinite(p.begin)){prevEnd=null;return;}
  if(!active){active=true;prevEnd=null;rows.length=0;stalls=invalid=samples=0;shaderOwners=null;}
  const prev=prevEnd;prevEnd=end;captureOwners(p.renderDetail?.phoneShaderOwners,prev===null?null:end-prev,p.context);if(prev===null)return;
  const interval=end-prev;if(interval<0){invalid++;return;}samples++;
  if(interval<threshold)return;stalls++;
  if(!valid(p.begin,prev,end)||!valid(p.preEnd,p.begin,end)||!valid(p.simEnd,p.preEnd,end)||!valid(p.drawEnd,p.simEnd,end)){invalid++;return;}
  const parts={outsideLoop:p.begin-prev,pre:p.preEnd-p.begin,simulation:p.simEnd-p.preEnd};const d=p.renderDetail;
  let completeEngine=!!d,last=p.simEnd;
  if(completeEngine){for(const field of engineFields){if(!valid(d[field],last,p.drawEnd)){completeEngine=false;break;}last=d[field];}}
  if(completeEngine){parts.indexRenderPrep=d.engineBegin-p.simEnd;for(let i=0;i<engineLabels.length;i++)parts[engineLabels[i]]=d[engineFields[i+1]]-d[engineFields[i]];parts.overlayAndRestore=p.drawEnd-d.engineEnd;}
  else parts.drawUnsplit=p.drawEnd-p.simEnd;
  parts.ui=end-p.drawEnd;
  let dominant=null,max=-1;for(const k of Object.keys(parts))if(parts[k]>max){max=parts[k];dominant=k;}
  const shaderCompiles=Number.isInteger(d?.shaderCompiles)&&d.shaderCompiles>=0?d.shaderCompiles:null;
  const row={intervalMs:interval,dominant,completeEngine,parts,shaderCompiles,shaderCompileMs:Number.isFinite(d?.shaderCompileMs)?d.shaderCompileMs:null,context:p.context?{...p.context}:null};
  if(rows.length<maxRows)rows.push(row);else if(interval>rows[rows.length-1].intervalMs)rows[rows.length-1]=row;else return;
  rows.sort((a,b)=>b.intervalMs-a.intervalMs);
 }
 return{observe,report:()=>({metric:'completion-to-completion CPU wall time; outsideLoop includes cap/scheduling/browser/other work; sceneRender includes driver waits, not GPU execution',thresholdMs:threshold,samples,stalls,invalid,...(shaderOwners?{shaderOwners:{...shaderOwners,rows:shaderOwners.rows.map(r=>({...r,owner:r.owner?{...r.owner}:null,context:r.context?{...r.context}:null}))}}:{}),rows:rows.map(r=>({...r,parts:{...r.parts},context:r.context?{...r.context}:null}))})};
}
