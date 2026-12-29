// Optional replacement of the ONE obscured pine reference. Existing tree
// transform fixed; only prior pine composition donors may be re-seated.
import {treeMatrix,clearTreeGround} from './tree-ground-integration.mjs';
import {edgeBandClear} from './nature-edge-band.mjs';
export const ALT_PINE={x:1739.7665007954424,y:757.456519718496};
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),key=a=>a.asset??a.key,rOf=a=>a.authoredRadius??a.r;
const near=(p,qs)=>qs.reduce((a,b)=>!a||d(p,b)<d(p,a)?b:a,null);
export function planAlternativePineReference(w,v,layout,decor,art){
 const out={version:'pine-reference-alternative-v1',decor:decor.slice(),site:null,changes:[],moved:0,reason:null};
 const model=layout.find(a=>key(a)==='pine'&&d(a,ALT_PINE)<.001),mesh=art.pine?.data||art.pine;
 if(!model||!mesh?.positions){out.reason='actual reference unavailable';return out}
 const matrix=treeMatrix(v,model,mesh),p=mesh.positions,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){const k=i%3;min[k]=Math.min(min[k],p[i]);max[k]=Math.max(max[k],p[i])}
 const radius=Math.max(max[0]-min[0],max[2]-min[2])*Math.hypot(matrix[0],matrix[2])*.5,anchor=near(model,w.rocks||[]),site={species:'pine',key:'pine',x:model.x,y:model.y,radius,angle:model.angle,seed:Math.round(model.x*71+model.y*31),matrix,anchor:anchor&&d(model,anchor)<=anchor.r?anchor:null,roots:[],patches:[],existingPlants:[]};
 const cs=[],seen=new Set;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2],id=x.toFixed(4)+','+z.toFixed(4);if(y-min[1]>(max[1]-min[1])*.055||seen.has(id))continue;seen.add(id);
  const xx=matrix[0]*x+matrix[8]*z+matrix[12],yy=matrix[2]*x+matrix[10]*z+matrix[14],worldY=matrix[5]*y+matrix[13],terrainY=v.land(xx,yy),gap=worldY-terrainY,radial=Math.hypot(xx-site.x,yy-site.y),q={x:xx,y:yy,worldY,terrainY,gap,radial,localX:x,localY:y,localZ:z,sourceIndex:i/3};if(!Number.isFinite(gap)||gap>6||gap<-5||radial<.75||!clearTreeGround(w,v,q,3,site))continue;
  cs.push({...q,angle:Math.atan2(yy-site.y,xx-site.x),score:radial*.85-Math.abs(gap)*.8-(y-min[1])*matrix[5]*.35})
 }
 cs.sort((a,b)=>b.score-a.score||a.sourceIndex-b.sourceIndex);for(const a of cs){if(site.roots.length>=5)break;if(site.roots.some(q=>d(a,q)<4.5||Math.cos(a.angle-q.angle)>.92))continue;let r=Math.min(8,Math.max(4,a.radial*.3+3));while(r>2.5&&!clearTreeGround(w,v,a,r,site))r-=.5;if(r<2.5)continue;site.roots.push({...a,radius:r,contactRadius:r});site.patches.push({x:a.x,y:a.y,r,rx:r,ry:r*.48,angle:a.angle,kind:site.roots.length%2?'needles':'moss',species:'pine',seed:site.seed+site.roots.length*713,sourceIndex:a.sourceIndex})}
 if(site.roots.length<2){out.reason='fewer than 2 legal source roots';return out}
 const oldPine=decor.map((a,i)=>({...a,i})).filter(a=>a.treeCompositionSpecies==='pine'&&a.treeComposition),fixed=decor.filter(a=>!(a.treeCompositionSpecies==='pine'&&a.treeComposition));
 for(let i=0;i<decor.length;i++){const a=decor[i];if(['grass','flower'].includes(key(a))&&d(a,site)<site.radius+45&&edgeBandClear(w,v,{...a,r:rOf(a)+2}))site.existingPlants.push({index:i,asset:key(a),x:a.x,y:a.y,r:rOf(a),distance:Math.min(...site.roots.map(t=>d(a,t)))})}
 site.existingPlants.sort((a,b)=>a.distance-b.distance);site.existingPlants=site.existingPlants.slice(0,8);
 const axis=site.anchor?Math.atan2(site.y-site.anchor.y,site.x-site.anchor.x):site.roots[0].angle,grid=[];
 const safe=(q,r)=>d(q,site)<78&&edgeBandClear(w,v,{...q,r:r+2});
 for(let x=Math.ceil((site.x-78)/4)*4;x<=site.x+78;x+=4)for(let y=Math.ceil((site.y-78)/4)*4;y<=site.y+78;y+=4){const q={x,y},rd=Math.min(...site.roots.map(a=>d(a,q)));if(d(q,site)<radius*.5||d(q,site)>77||rd>58||!safe(q,7.5))continue;grid.push({...q,rd,score:rd*.95+d(q,site)*.15+(1-Math.cos(Math.atan2(y-site.y,x-site.x)-axis))*7})}
 const used=[];for(const a of oldPine.sort((a,b)=>a.treeCompositionLayer-b.treeCompositionLayer||rOf(a)-rOf(b)||a.i-b.i)){
  const origR=rOf(a),want=Math.min(origR,a.treeCompositionLayer===0?10.5:a.treeCompositionLayer===1?14:17);let best=null,score=Infinity;
  for(let r=want;r>=Math.max(7,Math.min(want,8));r-=.75){for(const q of grid){if(!safe(q,r)||fixed.some(p=>d(p,q)<(rOf(p)+r)*.36)||used.some(p=>d(p,q)<(p.r+r)*.50))continue;
   if(used.length&&!used.some(p=>d(p,q)<(p.r+r)*.98+5))continue;
   const z=q.score+(used.length?d(q,used[0])*.2:0)+(want-r)*2.6;if(z<score){score=z;best={...q,r}}}
   if(best&&best.r>=want-.01)break}
  if(!best)continue;
  const src=decor[a.i],b={...src,x:best.x,y:best.y,r:best.r,angle:Math.atan2(best.y-site.y,best.x-site.x),seed:best.x*.4+best.y*.25,pineReferenceAlternative:true,pineReferenceSourceX:src.x,pineReferenceSourceY:src.y,pineReferenceSourceR:origR};if(src.authoredRadius!==undefined)b.authoredRadius=best.r;
  out.decor[a.i]=b;used.push(b);out.changes.push({index:a.i,from:{x:src.x,y:src.y,r:origR},to:{x:b.x,y:b.y,r:b.r},rootDistance:best.rd})
 }
 site.compositionPoints=used;site.compositionCount=used.length;out.site=site;out.moved=used.length;return out
}
