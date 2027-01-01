// WESTERN PRECINCT GARDEN — one cohesive site, source architecture and
// strategy unchanged, existing 83 west village donors only, mirror unchanged.
import {RECIPES} from './integrated-nature.mjs';
import {clearVillageGround} from './village-precinct.mjs';
import {paintPremiumVillageCourtyard as paintOriginal} from './village-courtyard-premium-mosaic.mjs';
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),r=a=>a.authoredRadius??a.r,key=a=>a.asset??a.key,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
export const WEST_GARDEN_BOUNDS={minX:1000,maxX:1400,minY:690,maxY:1020};
export const WEST_GARDEN_DOORS=[
 {id:'shrine',anchor:{x:1090,y:743},threshold:{x:1070.31065,y:759.73363},landing:{x:1062.823,y:766.105},out:{x:-.762,y:.648},radius:38},
 {id:'ruin-smart',anchor:{x:1230,y:816},threshold:{x:1223.4,y:841.2},landing:{x:1223.4,y:841.2},out:{x:-.214,y:.977},radius:32},
 {id:'ruin-architect',anchor:{x:1322.2254839696195,y:914.641624241664},threshold:{x:1332.8,y:937.5},landing:{x:1332.8,y:937.5},out:{x:.420,y:.908},radius:42},
];
const ROOTS=[{x:1061.97,y:770.86},{x:1118.03,y:715.14},{x:1231.56,y:782.76},{x:1228.44,y:849.24},{x:1294.26,y:881.08},{x:1350.19,y:948.20},{x:1179.67,y:1035.19}];
const H={x:1176,y:864};
const route=(id,points,width)=>({id,points:points.map((a,i)=>({...a,w:i===0?9:i===1?12:width+(i%3===2?2:0)}))});
const ROUTES=[
 route('shrine',[WEST_GARDEN_DOORS[0].landing,{x:1073,y:779},{x:1082,y:791},{x:1095,y:807},{x:1108,y:820},{x:1130,y:839},{x:1150,y:857},H],17),
 route('ruin-smart',[WEST_GARDEN_DOORS[1].landing,{x:1217,y:855},{x:1211,y:867},{x:1197,y:876},H],15),
 route('ruin-architect',[WEST_GARDEN_DOORS[2].landing,{x:1338,y:949},{x:1333,y:961},{x:1310,y:967},{x:1280,y:958},{x:1252,y:942},{x:1226,y:912},{x:1198,y:890},H],16),
];
const GROUP_SPECS=[
 {recipe:'shaded-root-pocket',x:1071,y:830,angle:1.12,span:51,depth:26,root:ROOTS[0],n:16,f:1},
 {recipe:'dry-maple-litter',x:1090,y:882,angle:.81,span:48,depth:27,root:ROOTS[0],n:14,f:0},
 {recipe:'moss-stone-shoulder',x:1164,y:768,angle:-.25,span:52,depth:27,root:ROOTS[1],n:15,f:1},
 {recipe:'trail-bend-fern',x:1297,y:833,angle:.90,span:51,depth:28,root:ROOTS[2],n:14,f:1},
 {recipe:'woodland-glade',x:1240,y:945,angle:-.45,span:52,depth:31,root:ROOTS[4],n:13,f:1},
 {recipe:'sakura-carpet',x:1147,y:966,angle:.34,span:50,depth:29,root:ROOTS[6],n:11,f:1},
];
function hash(x,y){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^12823;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
export function inWestGarden(p,rad=0){const b=WEST_GARDEN_BOUNDS;return p.x-rad>=b.minX&&p.x+rad<=b.maxX&&p.y-rad>=b.minY&&p.y+rad<=b.maxY}
function segment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1));return {d:Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy),w:(a.w||0)*(1-t)+(b.w||0)*t,t}}
function routeMetric(p,q){let d=Infinity,w=0,r=Infinity;for(let i=1;i<q.points.length;i++){const v=segment(p,q.points[i-1],q.points[i]);if(v.d<d){d=v.d;w=v.w}r=Math.min(r,v.d/Math.max(1,v.w))}return {d,w,r}}
function routeClear(p,routes,pad=0){return routes.every(q=>{const z=routeMetric(p,q);return z.d>z.w+pad})}
function ownThreshold(p){for(let i=0;i<WEST_GARDEN_DOORS.length;i++){const e=WEST_GARDEN_DOORS[i],q=ROUTES[i],d=D(p,e.anchor),f=routeMetric(p,{points:q.points.slice(0,5)}),out=(p.x-e.threshold.x)*e.out.x+(p.y-e.threshold.y)*e.out.y;if(d<e.radius+27&&f.d<Math.max(16,f.w+3)&&out>-3)return e}return null}
export function clearWestGardenPigment(w,v,p,rr=0){if(!inWestGarden(p,rr))return false;if(ROOTS.some(a=>D(a,p)<4.2+rr))return false;const own=ownThreshold(p);return clearVillageGround(own?{...w,rocks:(w.rocks||[]).filter(a=>D(a,own.anchor)>.001)}:w,v,p,rr)}
function ellipse(p,g){const dx=p.x-g.x,dy=p.y-g.y,c=Math.cos(g.angle),s=Math.sin(g.angle);return Math.hypot((dx*c+dy*s)/g.span,(-dx*s+dy*c)/g.depth)}
function eligible(a){return a.decorative&&a.village&&a.x<1500&&inWestGarden(a)&&['grass','flower'].includes(key(a))&&!a.gardenRole&&!a.integrated&&!a.treeComposition}
export function planWesternPrecinctGarden(w,v,layout,village){
 const start=performance.now(),decor=village?.decor||[],out={version:'western-precinct-garden-v1',bounds:WEST_GARDEN_BOUNDS,doors:WEST_GARDEN_DOORS,routes:[],groups:[],decor:decor.slice(),layout,oldVillage:village,changes:[],moved:0,added:0};
 if(w.size!==3000||(w.index!==undefined&&w.index!==0)||!village?.focus||D(village.focus,H)>1||!WEST_GARDEN_DOORS.every(e=>(w.rocks||[]).some(a=>D(a,e.anchor)<.001)))return out;
 const actual=WEST_GARDEN_DOORS.map(e=>layout.find(a=>D(a,e.anchor)<.001));if(actual.some(a=>!a))return out;
 out.routes=ROUTES;
 const donors=decor.map((a,index)=>({a,index})).filter(q=>eligible(q.a)),pool={grass:donors.filter(q=>key(q.a)==='grass'),flower:donors.filter(q=>key(q.a)==='flower')};
 const frozen=decor.filter(a=>!eligible(a)),fixed=layout.filter(a=>inWestGarden(a)&&['grass','flower','bush','vermilion','cedar','pine','maple','sakura','maple-rich','sakura-rich'].includes(key(a)));
 const used=[],assigned=new Set();
 for(const g0 of GROUP_SPECS){const recipe=RECIPES.find(a=>a.id===g0.recipe),g={...g0,points:[],shape:recipe.shape,palette:recipe.colors};
  const grid=[];for(let x=g.x-g.span-12;x<=g.x+g.span+12;x+=4)for(let y=g.y-g.span-12;y<=g.y+g.span+12;y+=4){const p={x:x+(hash(x,y+9)-.5)*3,y:y+(hash(x+41,y)-.5)*3},e=ellipse(p,g);if(e>.94||!inWestGarden(p,14)||ROOTS.some(a=>D(a,p)<7)||!clearVillageGround(w,v,p,8)||!routeClear(p,ROUTES,10))continue;
   const cluster=noise(p.x/14,p.y/18),rank=(1-e)*.95+cluster*.53-.1*Math.abs(D(p,g.root)-45)/45;grid.push({...p,rank,e})}
  for(let j=0;j<g.n;j++){const species=j<g.f?'flower':'grass',avail=pool[species].filter(q=>!assigned.has(q.index)).sort((a,b)=>D(a.a,g)-D(b.a,g));if(!avail.length)continue;let chosen=null;
   // Fit actual existing authored radius; no enlargement or new instances.
   for(const src of avail.slice(0,15)){const rr=r(src.a),opts=grid.filter(p=>clearVillageGround(w,v,p,rr+2)&&routeClear(p,ROUTES,rr*.66+2)&&fixed.every(a=>D(a,p)>Math.max(5,(r(a)+rr)*.28))&&frozen.every(a=>D(a,p)>Math.max(5,(r(a)+rr)*.30))&&used.every(a=>D(a,p)>(r(a)+rr)*.42)&&(!g.points.length||g.points.some(a=>D(a,p)<26)));
    if(!opts.length)continue;opts.sort((a,b)=>b.rank-a.rank);chosen={src,p:opts[0]};break
   }
   if(!chosen)continue;const {src,p}=chosen,a=src.a,angle=g.angle+(hash(p.x,p.y)-.5)*2.8,h=a.height??a.h??14,scale=clamp((.80+.14*hash(p.y,p.x))*(p.e<.49?1:.78),.55,Math.min(1,14.5/h)),next={...a,asset:species,x:p.x,y:p.y,angle,seed:p.x*.4+p.y*.25,integratedHeightScale:scale,westGarden:true,westGardenRecipe:g.recipe,westGardenRole:p.e<.5?'inner-understory':'soft-edge',westGardenSourceX:a.x,westGardenSourceY:a.y,westGardenSourceR:r(a),westGardenSourceKey:species,westGardenSourceHeightScale:a.integratedHeightScale??1};
   out.decor[src.index]=next;assigned.add(src.index);used.push(next);g.points.push(next);out.changes.push({index:src.index,key:species,from:{x:a.x,y:a.y,r:r(a),heightScale:a.integratedHeightScale??1},to:{x:next.x,y:next.y,r:r(next),heightScale:scale},recipe:g.recipe});
  }
  if(g.points.length)out.groups.push(g);
 }
 out.moved=out.changes.length;out.donorCount=donors.length;out.counts={grass:out.changes.filter(a=>a.key==='grass').length,flower:out.changes.filter(a=>a.key==='flower').length};out.planMs=performance.now()-start;
 // Every bed is physically connected to a real root via pigment rather than
 // adding floating platforms or opaque circles. Canonical existing root
 // anchors remain intact even if their canopy is beyond this visual mask.
 out.rootBeds=ROOTS.filter(a=>inWestGarden(a)).map(a=>({x:a.x,y:a.y,angle:.42+(a.x%3),span:22,depth:15}));
 return out;
}
function atlasPixels(atlas,ids){const c=document.createElement('canvas');c.width=96*ids.length;c.height=96;const g=c.getContext('2d',{willReadFrequently:true}),w=(atlas.naturalWidth||atlas.width)/4,h=(atlas.naturalHeight||atlas.height)/2;ids.forEach((i,j)=>g.drawImage(atlas,i%4*w+w*.05,Math.floor(i/4)*h+h*.05,w*.9,h*.9,j*96,0,96,96));return g.getImageData(0,0,c.width,96).data}
function sample(tex,num,i,x,z,p){const f=x=>{const q=((x%2)+2)%2;return Math.floor(clamp(1-Math.abs(q-1),0,.999999)*96)},u=f(x/p+i*.13),v=f(z/p-i*.23),k=(v*96*num+i*96+u)*4;return [tex[k],tex[k+1],tex[k+2]]}
export function westGardenField(plan,p){let trail=0,stone=0,bed=0,leaf=0;
 const n=noise(p.x/13,p.y/11),fine=noise(p.x/3.1,p.y/2.9);
 for(const q of plan.routes){const z=routeMetric(p,q),alpha=1-smooth(.56,1.05,z.r+(n-.5)*.19);trail=Math.max(trail,alpha);stone=Math.max(stone,alpha*(q.id==='shrine'?1:.84))}
 const hub=1-smooth(.25,1,Math.hypot((p.x-H.x)/32,(p.y-H.y)/24)+(n-.5)*.18);trail=Math.max(trail,hub);stone=Math.max(stone,hub*.83);
 for(const g of plan.groups){const e=ellipse(p,g),a=1-smooth(.37,1.02,e+(n-.5)*.24);bed=Math.max(bed,a);if(g.recipe==='dry-maple-litter'||g.recipe==='sakura-carpet')leaf=Math.max(leaf,a);
  // Root-specific tapered organic contact streak, never circular platforms.
  const root={...g.root,w:13},t=segment(p,root,{...g,w:Math.min(21,g.depth*.70)}),b=t.d/Math.max(1,t.w);if(D(g,g.root)<115)bed=Math.max(bed,.65*(1-smooth(.3,1,b+(n-.5)*.28)))
 }
 for(const r of plan.rootBeds||[])bed=Math.max(bed,.85*(1-smooth(.28,1,ellipse(p,r)+(n-.5)*.21)));
 // Soft texture from actual plant clusters and a deliberate clear trail core.
 bed*=1-trail*.90;return {trail,stone,bed,leaf,n,fine};
}
function paver(p){const pitch=14,i=Math.floor(p.x/pitch),j=Math.floor(p.y/pitch);let a=Infinity,b=Infinity,choice=0;
 for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const x=i+u,y=j+v,px=(x+.12+.76*hash(x+17,y))*pitch,py=(y+.12+.76*hash(x,y+92))*pitch,d=Math.hypot(p.x-px,p.y-py);if(d<a){b=a;a=d;choice=hash(x-31,y+57)}else if(d<b)b=d}
 return {alpha:choice<.20?0:smooth(.5,1.9,b-a)*(1-smooth(6.4,9.2,a)),choice}
}
export function paintWesternPrecinctGarden(canvas,w,v,plan,stoneAtlas,terrainAtlas,clear=clearVillageGround){
 if(!plan?.routes?.length)return paintOriginal(canvas,w,v,plan.oldVillage,stoneAtlas,terrainAtlas,clear);
 const start=performance.now(),g=canvas.getContext('2d',{willReadFrequently:true}),sx=canvas.width/w.size,sy=canvas.height/w.size,b=plan.bounds,ix=Math.ceil(b.minX*sx-.5),iy=Math.ceil(b.minY*sy-.5),ex=Math.floor(b.maxX*sx-.5)+1,ey=Math.floor(b.maxY*sy-.5)+1,width=ex-ix,height=ey-iy;
 // Preserve original mirrored and all non-west pixels exactly. Existing
 // village painter executed once; canonical precinct replaced, never layered.
 g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(0,0,canvas.width,canvas.height);g.rect(ix,iy,width,height);g.clip('evenodd');const legacy=paintOriginal(canvas,w,v,plan.oldVillage,stoneAtlas,terrainAtlas,clear);g.restore();
 const im=g.getImageData(ix,iy,width,height),data=im.data,terrain=atlasPixels(terrainAtlas,[0,1,2,4]),rock=atlasPixels(stoneAtlas,[3,4,5]),px=.5*Math.hypot(1/sx,1/sy);let count=0,trails=0,paved=0,beds=0,absolute=0;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const p={x:(ix+i+.5)/sx,y:(iy+j+.5)/sy},f=westGardenField(plan,p);if(Math.max(f.trail,f.bed)<.015||!clearWestGardenPigment(w,v,p,px))continue;
  const {x,y}=p,k=(j*width+i)*4,green=sample(terrain,4,0,x,y,18),moss=sample(terrain,4,1,x,y,17),earth=sample(terrain,4,2,x,y,22),grit=sample(terrain,4,3,x,y,14),q=paver(p),stone=sample(rock,3,Math.floor(q.choice*3),x,y,15);
  // Robust broad trail, with actual material contrast not a hairline.
  const st=f.stone*q.alpha*(.78+.20*f.fine),baseEarth=[1.02,.94,.83],trailRGB=earth.map((a,c)=>(a*.60+grit[c]*.40)*baseEarth[c]*(1-st)+stone[c]*st),mul=[.76,.92,.70],leaf=f.leaf*.36*smooth(.60,.88,noise(x/1.8+21,y/1.3)),bedRGB=moss.map((a,c)=>(a*.78+green[c]*.22)*mul[c]*(1-leaf)+[147,83,50][c]*leaf),af=f.trail*(.86+.11*f.fine),ab=f.bed*(.82+.13*f.n);
  for(let c=0;c<3;c++){const old=data[k+c],value=old*(1-ab)+bedRGB[c]*ab,next=Math.round(clamp(value*(1-af)+trailRGB[c]*af,0,255));absolute+=Math.abs(next-old);data[k+c]=next}
  count++;if(f.trail>.25)trails++;if(st>.3)paved++;if(f.bed>.25)beds++;
 }
 g.putImageData(im,ix,iy);return {version:plan.version,bounds:b,paintedPixels:count,trailPixels:trails,pavedPixels:paved,bedPixels:beds,meanAbsoluteRGB:count?absolute/count/3:0,oldPainterClipped:true,mirrorPreserved:true,moved:plan.moved,added:0,groups:plan.groups.map(g=>({recipe:g.recipe,x:g.x,y:g.y,points:g.points.length})),legacy,extraDraws:0,extraTextures:0,temporaryBytes:data.byteLength+terrain.byteLength+rock.byteLength,ms:performance.now()-start};
}
