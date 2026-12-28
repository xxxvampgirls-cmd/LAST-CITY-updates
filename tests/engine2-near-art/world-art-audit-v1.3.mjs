import {auditWorldArtV12} from './world-art-audit-v1.2.mjs';
// Position motif and visual-transform signature are separate. The latter
// is a proxy for variety, not aesthetic approval. Deliberate mirrored pairs
// may retain matching signatures.
export function auditWorldArtV13(s){
 const r=auditWorldArtV12(s),N=s.bank?.width,values=s.bank?.values,S=s.w.size;
 if(!N||!values)return {...r,version:'1.3.0'};
 const bank=a=>{const x=Math.max(0,Math.min(N-1,Math.round(a.x/S*(N-1)))),y=Math.max(0,Math.min(N-1,Math.round(a.y/S*(N-1))));return values[y*N+x]};
 const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),t=2*Math.PI;
 const compositeMotifs=r.compositeMotifs.map(q=>{
  const sig=[];
  for(const anchor of q.anchors){
   const a=s.items.find(b=>b.key===anchor.key&&D(b,anchor)<1.01);if(!a)continue;
   const near=s.items.filter(b=>b.key==='grass'&&b.x>=0&&b.y>=0&&b.x<=S&&b.y<=S&&Math.abs(bank(b))<48&&bank(a)*bank(b)>0&&D(a,b)<=38).sort((a0,b)=>D(a,a0)-D(a,b));
   if(near.length!==anchor.gaps.length)continue;
   sig.push([a,...near].map(b=>[Math.round(b.h),Math.round(b.r),Math.round((((b.angle-a.angle)%t+t)%t)/.3)].join(':')).join('|'));
  }
  return {...q,visualSignatures:sig.length,visualSignatureCount:new Set(sig).size,visualSignatureRatio:sig.length?new Set(sig).size/sig.length:null};
 });
 return {...r,version:'1.3.0',compositeMotifs};
}
