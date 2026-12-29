// Optional coherent understory/bedding pass for exactly the two existing
// NATURAL WORLD FINAL grove outcrops. No gameplay state or models modified.
import {edgeBandClear} from './nature-edge-band.mjs';
import {NATURAL_FINAL_CENTER as CENTER,NATURAL_FINAL_ANCHORS as ANCHORS} from './natural-world-final.mjs';
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)},key=a=>a.asset??a.key,r=a=>a.authoredRadius??a.r;
const hash=(x,y)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^193273;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
const limit=170;
// Artist-directed landscape lobes: large maple bed and smaller offset pine
// bed, two off-axis tongues. Broad continuous ground, not rings around rocks.
export const GROVE_BEDS=[
 {id:'maple-primary',x:2512,y:694,rx:68,ry:55,a:-.77,type:'maple'},
 {id:'maple-outwash',x:2526,y:731,rx:48,ry:27,a:.72,type:'maple'},
 {id:'shared-neck',x:2476,y:735,rx:55,ry:24,a:-.86,type:'mixed'},
 {id:'pine-low',x:2429,y:778,rx:59,ry:47,a:-.82,type:'pine'},
 {id:'pine-tongue',x:2452,y:803,rx:59,ry:25,a:.38,type:'pine'},
];
const field=(p,b)=>{const dx=p.x-b.x,dy=p.y-b.y,c=Math.cos(b.a),s=Math.sin(b.a);return Math.hypot((dx*c+dy*s)/b.rx,(-dx*s+dy*c)/b.ry)};
export function clearGrovePaint(w,v,p,rad=0){return D(p,CENTER)+rad<=limit&&edgeBandClear({...w,rocks:(w.rocks||[]).filter(q=>ANCHORS.every(a=>D(a,q)>.001))},v,{...p,r:rad})}
const validWorld=w=>w.size===3000&&(w.index===undefined||w.index===0)&&ANCHORS.every(a=>(w.rocks||[]).some(q=>D(a,q)<.001));
export function planGroveComposition(w,v,layout,decor,{maxInstances=52}={}){
 const out={version:'natural-final-grove-composition-v1',layout:layout.slice(),decor:decor.slice(),added:[],beds:GROVE_BEDS,center:CENTER,budget:{grass:0,flower:0,maxInstances,estimatedMaxTriangles:0,extraDraws:0,extraTextures:0}};
 if(!validWorld(w))return out;
 const fixed=[...layout,...decor],plants=fixed.filter(a=>D(a,CENTER)<limit&&['grass','flower','bush','vermilion','cedar'].includes(key(a))),trees=layout.filter(a=>D(a,CENTER)<150&&/^(maple|pine)/.test(key(a)));
 const specs=[['maple-primary',14],['maple-outwash',8],['shared-neck',12],['pine-low',9],['pine-tongue',9]];
 for(const [id,n] of specs){const bed=GROVE_BEDS.find(b=>b.id===id),candidates=[];
  for(let x=bed.x-bed.rx-12;x<=bed.x+bed.rx+12;x+=4)for(let y=bed.y-bed.rx-12;y<=bed.y+bed.rx+12;y+=4){
   const q={x:x+(hash(x+37,y)-.5)*3.6,y:y+(hash(x,y+71)-.5)*3.6},f=field(q,bed);if(f>.90||D(q,CENTER)>limit-15||!edgeBandClear(w,v,{...q,r:8}))continue;
   const p=plants.reduce((a,b)=>Math.min(a,D(b,q)),Infinity),t=trees.reduce((a,b)=>Math.min(a,D(b,q)),Infinity);
   const seed=hash(x+bed.x,y+bed.y),noiseTerm=noise(x/21,y/16);if(p<3.5||t<6)continue;
   candidates.push({...q,f,seed,rank:2.3*(1-f)+.8*noiseTerm+1.2*Math.exp(-Math.abs(p-14)/13)+.7*Math.exp(-Math.abs(t-27)/20)+seed*.25})
  }
  for(let j=0;j<n&&out.added.length<maxInstances;j++){
   const flower=(bed.type==='maple'&&j%4===1)||(id==='shared-neck'&&j%7===3)||(bed.type==='pine'&&j===3),rr=flower?5.7+j%3*.8:7.4+j%4*1.45;
   const opts=candidates.filter(q=>edgeBandClear(w,v,{...q,r:rr+2})&&plants.every(p=>D(p,q)>Math.max(4,(r(p)+rr)*.32))&&out.added.every(p=>D(p,q)>(rr+p.r)*.45)&&(!out.added.length||[...plants,...out.added].some(p=>D(p,q)<31)));
   if(!opts.length)break;
   // Variation: adjacent clusters, not a regular line or uniform grid.
   opts.sort((a,b)=>b.rank-a.rank);const q=opts[0],angle=bed.a+(q.seed-.5)*2.45,asset=flower?'flower':'grass',height=flower?4.8+q.seed*3.2:5.8+q.seed*5.5;
   const item={asset,x:q.x,y:q.y,r:rr,height,angle,seed:q.x*.4+q.y*.25,decorative:true,naturalGroveComposition:true,naturalGroveBed:id,naturalGroveOrdinal:out.added.length,naturalGroveRole:flower?'scattered-seasonal-flowers':'low-understory'};
   out.added.push(item);out.decor.push(item);out.budget[asset]++;
  }
 }
 // Conservative upper bound: old assets 16/26 at LOD0; allowance 24/40 conservatively.
 out.budget.estimatedMaxTriangles=out.budget.grass*24+out.budget.flower*40;
 return out;
}
function atlasPixels(atlas,ids){const c=document.createElement('canvas');c.width=96*ids.length;c.height=96;const g=c.getContext('2d',{willReadFrequently:true}),w=(atlas.naturalWidth||atlas.width)/4,h=(atlas.naturalHeight||atlas.height)/2;ids.forEach((i,j)=>g.drawImage(atlas,i%4*w+w*.05,Math.floor(i/4)*h+h*.05,w*.9,h*.9,j*96,0,96,96));return g.getImageData(0,0,c.width,96).data}
function sample(tex,num,i,x,z,p){const f=x=>{const q=((x%2)+2)%2;return Math.floor(clamp(1-Math.abs(q-1),0,.999999)*96)},u=f(x/p+i*.13),v=f(z/p-i*.23),k=(v*96*num+i*96+u)*4;return [tex[k],tex[k+1],tex[k+2]]}
export function groveBeddingField(x,y){let total=0,maple=0,pine=0,rock=0;
 const p={x,y},n=noise(x/10,y/13),edge=noise(x/4,y/5);
 for(const b of GROVE_BEDS){const u=field(p,b)+(n-.5)*.25+(edge-.5)*.08,a=1-smooth(.49,1,u);total=Math.max(total,a);if(b.type!=='pine')maple=Math.max(maple,a*(b.type==='mixed'?.67:1));if(b.type!=='maple')pine=Math.max(pine,a*(b.type==='mixed'?.8:1));}
 for(const a of ANCHORS){const dx=x-a.x,dy=y-a.y,dist=Math.hypot(dx,dy);rock=Math.max(rock,1-smooth(a.r*.60,a.r*1.24,dist+(n-.5)*13))}
 return {total,maple,pine,rock};
}
export function paintGroveComposition(canvas,w,v,plan,stoneAtlas,terrainAtlas){
 const start=performance.now(),g=canvas.getContext('2d',{willReadFrequently:true}),sx=canvas.width/w.size,sy=canvas.height/w.size,ix=Math.floor((CENTER.x-limit)*sx),iy=Math.floor((CENTER.y-limit)*sy),width=Math.min(canvas.width-ix,Math.ceil((CENTER.x+limit)*sx)-ix),height=Math.min(canvas.height-iy,Math.ceil((CENTER.y+limit)*sy)-iy),im=g.getImageData(ix,iy,width,height),a=im.data,terrain=atlasPixels(terrainAtlas,[1,2,4]),stone=atlasPixels(stoneAtlas,[4,5]),px=.5*Math.hypot(1/sx,1/sy);let count=0,maxRadius=0,absolute=0;
 if(!validWorld(w)||!plan?.beds?.length)return {paintedPixels:0,extraTextures:0,extraDraws:0};
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(ix+i+.5)/sx,y=(iy+j+.5)/sy,{total,maple,pine,rock}=groveBeddingField(x,y);if(total<.015||!clearGrovePaint(w,v,{x,y},px))continue;
  const n=noise(x/9,y/13),n2=noise(x/2.4,y/3.7),rank=noise(x/23,y/18),k=(j*width+i)*4,moss=sample(terrain,3,0,x,y,17),soil=sample(terrain,3,1,x,y,22),grit=sample(terrain,3,2,x,y,13),strata=sample(stone,2,n>.49?0:1,x,y,16);
  // Higher contrast broad earth and moss bedding. Maple side carries russet
  // litter with clustered flecks; pine side deeper muted green/needle mulch.
  const wtStone=rock*(.20+.33*n),wtMoss=(1-wtStone)*(.41+.28*n+.10*pine),wtSoil=(1-wtStone-wtMoss)*(.55+.30*rank),wtGrit=Math.max(0,1-wtStone-wtMoss-wtSoil);
  const leaf=maple*(.13+.45*smooth(.53,.86,noise(x/2.2+43,y/1.45))*smooth(.24,.62,rank)),needle=pine*(.10+.36*smooth(.60,.86,noise(x/1.3,y/3.9+18))),alpha=total*(.77+.18*n2),leafRGB=[148,78,34],needleRGB=[87,78,48],mossTint=[.75,.89,.68];
  for(let c=0;c<3;c++){let value=moss[c]*mossTint[c]*wtMoss+soil[c]*.83*wtSoil+grit[c]*.90*wtGrit+strata[c]*wtStone;value=value*(1-leaf)+leafRGB[c]*leaf;value=value*(1-needle)+needleRGB[c]*needle;const next=Math.round(clamp(a[k+c]*(1-alpha)+value*alpha,0,255));absolute+=Math.abs(next-a[k+c]);a[k+c]=next}
  count++;maxRadius=Math.max(maxRadius,D({x,y},CENTER)+px);
 }
 g.putImageData(im,ix,iy);return {version:plan.version,paintedPixels:count,maxRadius,meanAbsoluteRGB:count?absolute/count/3:0,temporaryBytes:a.byteLength+terrain.byteLength+stone.byteLength,ms:performance.now()-start,extraTextures:0,extraDraws:0};
}
