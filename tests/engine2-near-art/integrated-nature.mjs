// LAST CITY Integrated Environment v1 — one focal grove, 12 reusable living-bed recipes.
// Existing immutable anchor layout and exact same paired decoration budget.
// No changes to collision, terrain height, strategy, visibility or actor position.
import {edgeBandClear} from './nature-edge-band.mjs';
export const RECIPES=Object.freeze([
 {id:'sakura-carpet',shape:'crescent',hint:[-118,28],span:62,depth:32,n:7,f:2,r:[13,20],h:[15,23],colors:['#324b2cbb','#6f884ca8','#a39365a0'],accent:'#e3a0a1b8'},
 {id:'moss-stone-shoulder',shape:'fan',hint:[45,-112],span:58,depth:33,n:7,f:0,r:[13,21],h:[12,22],colors:['#41503bbb','#788d4aa8','#856e49a0'],accent:'#b3bf7590'},
 {id:'bamboo-understory',shape:'ribbon',hint:[-180,-155],span:72,depth:30,n:7,f:0,r:[13,19],h:[17,25],colors:['#254934bb','#5d8759a8','#93895da0'],accent:'#adc58d90'},
 {id:'petal-wildflower-edge',shape:'ribbon',hint:[125,85],span:63,depth:35,n:5,f:2,r:[13,19],h:[12,20],colors:['#465a36bb','#859951aa','#b1a175a8'],accent:'#f6c0bcbb'},
 {id:'stone-scree-meadow',shape:'fan',hint:[226,-80],span:76,depth:43,n:6,f:0,r:[12,20],h:[9,18],colors:['#585e44bb','#7f8754a8','#aaa07caa'],accent:'#c6bd93a0'},
 {id:'woodland-glade',shape:'island',hint:[-252,75],span:66,depth:45,n:6,f:1,r:[15,22],h:[14,23],colors:['#345034bb','#6d9552aa','#9ea968a0'],accent:'#ccdca38c'},
 {id:'trail-bend-fern',shape:'crescent',hint:[-56,178],span:75,depth:29,n:7,f:0,r:[12,18],h:[14,24],colors:['#3c5534bb','#789759a8','#aea17aa0'],accent:'#becd8b94'},
 {id:'dry-maple-litter',shape:'island',hint:[235,140],span:71,depth:38,n:5,f:1,r:[11,18],h:[10,18],colors:['#51603abb','#818b4aa8','#b2986ca8'],accent:'#d6996098'},
 {id:'slope-grass-tufts',shape:'fan',hint:[-290,-25],span:63,depth:36,n:6,f:0,r:[14,21],h:[16,26],colors:['#3b5437bb','#65924caa','#a2a36ca0'],accent:'#b5c889a0'},
 {id:'orchard-low-flowers',shape:'crescent',hint:[105,-260],span:64,depth:42,n:5,f:2,r:[11,19],h:[12,20],colors:['#425f3abb','#78974da8','#b2ab78a0'],accent:'#f0b2b8b8'},
 {id:'shaded-root-pocket',shape:'island',hint:[-115,-260],span:56,depth:36,n:5,f:1,r:[13,20],h:[14,23],colors:['#30472cbb','#5c7b42a8','#8c8359a0'],accent:'#c0c87c90'},
 {id:'open-verge-bloom',shape:'ribbon',hint:[-245,200],span:80,depth:34,n:5,f:1,r:[11,19],h:[11,19],colors:['#4a6039bb','#78974ea8','#c3b28ca0'],accent:'#f2c6c0aa'}
].map(Object.freeze));
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),tau=2*Math.PI;
const mirror=(p,S)=>({...p,x:S-p.x,y:S-p.y,angle:p.angle+Math.PI,seed:(S-p.x)*.4+(S-p.y)*.25});
const inside=(p,c,R)=>dist(p,c)<=R;
const trees=/^(sakura|maple|pine|bamboo|cedar)/,stone=/^(crag|basalt|limestone|peak)$/;
export function composeIntegratedNature(w,v,layout,old,{radius=390}={}){
 const focus=layout.find(a=>a.asset==='sakura-landmark'||a.asset==='sakura'&&Math.hypot(a.x-1047.4931018714735,a.y-2279.8348831050707)<.001);
 if(!focus||old.length%2||w.size!==3000)return {decor:old.slice(),groups:[],moved:0};
 const S=w.size,c={x:focus.x,y:focus.y},other={x:S-c.x,y:S-c.y};
 const big=layout.filter(a=>trees.test(a.asset)||stone.test(a.asset));
 const candidates=[];
 for(let x=Math.ceil((c.x-radius)/12)*12;x<=c.x+radius;x+=12)for(let y=Math.ceil((c.y-radius)/12)*12;y<=c.y+radius;y+=12){
  const p={x,y,r:19};if(!inside(p,c,radius)||!edgeBandClear(w,v,p)||!edgeBandClear(w,v,mirror({...p,angle:0},S)))continue;
  const nearest=big.reduce((best,a)=>dist(p,a)<dist(p,best)?a:best,big[0]||c);
  const d=dist(p,nearest);if(d>175)continue;
  candidates.push({...p,nearest,d});
 }
 // All existing donors remain pairs; prefer those already close to either reference zone.
 const pools={grass:[],flower:[]};
 for(let i=0;i<old.length;i+=2){const [a,b]=old.slice(i,i+2);if(a.asset!==b.asset||!pools[a.asset]||Math.abs(a.x+b.x-S)>1e-5||Math.abs(a.y+b.y-S)>1e-5)continue;
  pools[a.asset].push({i,d:Math.min(dist(a,c),dist(b,c))});
 }
 for(const l of Object.values(pools))l.sort((a,b)=>a.d-b.d||a.i-b.i);
 const decor=old.slice(),groups=[],used=[],donors=new Set();
 for(let j=0;j<RECIPES.length;j++){
  const recipe=RECIPES[j],hint={x:c.x+recipe.hint[0],y:c.y+recipe.hint[1]};
  // Anchored groups should be well separated but form an irregular continuous ensemble.
  const options=candidates.filter(p=>groups.every(g=>dist(p,g)>55)).sort((a,b)=>
   (dist(a,hint)+.24*a.d)-(dist(b,hint)+.24*b.d));
  if(!options.length)continue;
  let best=null;
  for(const o of options.slice(0,26)){
   const r=rng(0x551cad+j*9871+Math.round(o.x*13+o.y)),ang=Math.atan2(o.y-o.nearest.y,o.x-o.nearest.x)+Math.PI*.5+(r()-.5)*.7,co=Math.cos(ang),si=Math.sin(ang),points=[];
   const target=recipe.n+recipe.f;
   for(let k=0;k<target;k++){
    const asset=k<recipe.f?'flower':'grass';if(pools[asset].length<=points.filter(p=>p.asset===asset).length)continue;
    for(let tries=0;tries<90;tries++){
     const u=(r()*2-1),side=r()*2-1,asym=u<0?.77:1.0;
     let along=u*recipe.span*.63*asym,across=side*recipe.depth*.52;
     if(recipe.shape==='crescent')across+=Math.abs(u)*recipe.depth*.65-recipe.depth*.12;
     else if(recipe.shape==='fan'){along*=.65+.35*(side+1)/2;across+=recipe.depth*.14;}
     else if(recipe.shape==='island'){along*=Math.sqrt(1-side*side);}
     const x=o.x+along*co-across*si,y=o.y+along*si+across*co;
     const p={asset,x,y,r:recipe.r[0]+r()*(recipe.r[1]-recipe.r[0]),height:recipe.h[0]+r()*(recipe.h[1]-recipe.h[0]),angle:ang+r()*tau,seed:x*.4+y*.25,decorative:true,integrated:recipe.id};
     if(asset==='flower'){p.r*=.84;p.height*=.85}
     const q=mirror(p,S);
     if(!inside(p,c,radius+25)||!edgeBandClear(w,v,{...p,r:p.r+2})||!edgeBandClear(w,v,{...q,r:q.r+2}))continue;
     if([...used,...points].some(a=>dist(a,p)<Math.max(7,(a.r+p.r)*.36)))continue;
     points.push(p);break;
    }
   }
   if(!best||points.length>best.points.length)best={id:recipe.id,x:o.x,y:o.y,angle:ang,anchor:{x:o.nearest.x,y:o.nearest.y,asset:o.nearest.asset},points};
   if(points.length===target)break;
  }
  if(!best||best.points.length<3)continue;
  for(const p of best.points){
   const donor=pools[p.asset].shift();if(!donor)throw Error('decor budget');donors.add(donor.i);
   decor[donor.i]=p;decor[donor.i+1]=mirror(p,S);used.push(p);
  }
  groups.push(best)
 }
 return {decor,groups,moved:donors.size*2,focus:c,mirror:other,version:'integrated-nature-v1'};
}
export function paintIntegratedNature(g,w,v,halo,plan){
 if(!plan.groups.length)return 0;
 for(const group of plan.groups){
  const recipe=RECIPES.find(q=>q.id===group.id);
  for(const mirrored of [false,true]){
   const c=mirrored?{x:w.size-group.x,y:w.size-group.y,angle:group.angle+Math.PI}:group,co=Math.cos(c.angle),si=Math.sin(c.angle),rand=rng(Math.round(c.x*71+c.y*33));
   // Overlapping feathered broad moss/litter beds connect the old rock/tree footprints with real plants.
   const [shade,moss,soil]=recipe.colors;
   const anchor=mirrored?{x:w.size-group.anchor.x,y:w.size-group.anchor.y}:group.anchor;
   const dx=c.x-anchor.x,dy=c.y-anchor.y,length=Math.hypot(dx,dy),dir=Math.atan2(dy,dx);
   // A continuous tapered contact bed joins the real stone/tree base to the new undergrowth.
   // Soft irregular lobes stay below the original lanes and baked path layer.
   if(length>5&&length<180)for(let j=0;j<6;j++){
    const t=j/5,offset=Math.sin(t*Math.PI)*(recipe.depth*.18)*(j%2?1:-1);
    halo(g,anchor.x+dx*t-Math.sin(dir)*offset,anchor.y+dy*t+Math.cos(dir)*offset,
      Math.max(19,length*.24+recipe.span*.19*(1-t)),recipe.depth*(.65+.45*t),
      j<2?shade:moss,dir+(rand()-.5)*.4);
   }
   halo(g,c.x,c.y,recipe.span*1.13,recipe.depth*1.47,soil,c.angle);
   for(let j=0;j<4;j++){
    const u=(j-1.5)*recipe.span*.31,d=(rand()-.5)*recipe.depth*.72;
    halo(g,c.x+u*co-d*si,c.y+u*si+d*co,recipe.span*(.46+rand()*.24),recipe.depth*(.91+rand()*.37),j===1?shade:moss,c.angle+(rand()-.5)*.6)
   }
   for(const p0 of group.points){
    const p=mirrored?mirror(p0,w.size):p0;
    halo(g,p.x,p.y,p.r*1.75,p.r*1.15,shade,p.angle);
   }
   // Painterly leaf litter, short blades, scattered petals: same diffuse atlas, no geometry.
   for(let k=0;k<190;k++){
    const u=(rand()*2-1)*recipe.span*.84,d=(rand()*2-1)*recipe.depth*.97;
    if(u*u/(recipe.span*.84)**2+d*d/(recipe.depth*.97)**2>1)continue;
    const x=c.x+u*co-d*si,y=c.y+u*si+d*co;
    if(!edgeBandClear(w,v,{x,y,r:1}))continue;
    const h=1+rand()*3.4,r=.55+rand()*1.55;
    g.save();g.translate(x,y);g.rotate(c.angle+(rand()-.5)*2.8);g.fillStyle=k%7===0?recipe.accent:k%3===0?'#aab77299':'#425d357d';
    g.beginPath();g.ellipse(0,0,r,h,.2,0,tau);g.fill();g.restore();
   }
  }
 }
 return plan.groups.length;
}
// C: establish a deliberate silhouette hierarchy, not a new rock or tree model.
// Keep every original x/z footprint and source mesh; only visual vertical scale
// around the reference grove's existing solid anchor. Terrain/nav stay exact.
export function integratedHierarchy(w,v,layout,plan,{radius=415,includeInnerCanyon=false}={}){
 if(!plan.focus)return layout.slice();
 const c=plan.focus,S=w.size,opposite={x:S-c.x,y:S-c.y},roles=[];
 for(const a of layout){
  const near=dist(a,c)<radius||dist(a,opposite)<radius;
  if(!near||a.decorative||a.shoreToken||a.base!=null||(!/^crag$/.test(a.asset)&&!trees.test(a.asset))||a.asset==='sakura-landmark'||a.asset==='sakura'&&dist(a,c)<.001||Math.abs(v.bank(a.x,a.y))<a.r+65){roles.push(a);continue}
  let anchor=null;for(const r of w.rocks||[])if(!anchor||dist(a,r)<dist(a,anchor))anchor=r;
  if(!anchor||anchor.zone==='canyon'&&!includeInnerCanyon||dist(a,anchor)>anchor.r*1.45){roles.push(a);continue}
  // Paired seed: counterpart preserves the same weight without repeating every tree.
  const seed=(Math.round(Math.min(a.x,S-a.x)*89)^Math.round(Math.min(a.y,S-a.y)*137))>>>0,r=rng(seed);
  let factor,role;
  if(a.asset==='crag'){
   const primary=dist(a,anchor)<2||a.r>anchor.r*.82;
   factor=anchor.zone==='canyon'?(primary?.70+r()*.13:.45+r()*.19):(primary?.65+r()*.18:.43+r()*.19);
   role=primary?'broad-anchor-stone':'lower-rock-ledge';
  }else{
   // A few crowns dominate the skyline; other trees retain their own silhouettes.
   if(r()>.38){roles.push(a);continue}
   factor=1.08+r()*.13;role='canopy-accent';
  }
  roles.push({...a,integratedHeightScale:factor,integratedRole:role});
 }
 return roles
}

// Final integrated study: a coherent ground foundation at every existing stone
// and tree group's anchor in the reference corridor, not isolated decorative dots.
// Existing terrain height, world collision and road texture layer never change.
export function paintGroveFoundation(g,w,v,halo,plan){
 if(!plan.focus)return 0;
 const c=plan.focus,S=w.size,m={x:S-c.x,y:S-c.y};let n=0;
 for(const a of w.rocks||[]){
  if(Math.min(dist(a,c),dist(a,m))>415||Math.abs(v.bank(a.x,a.y))<a.r+62)continue;
  const r=a.r,seed=(Math.round(Math.min(a.x,S-a.x)*881)^Math.round(Math.min(a.y,S-a.y)*317))>>>0,rand=rng(seed);
  const near=plan.groups.map(q=>dist(q,c)<dist(q,m)&&dist(a,m)<dist(a,c)?{x:S-q.x,y:S-q.y}:q).reduce((best,p)=>!best||dist(a,p)<dist(a,best)?p:best,null);
  const dir=near?Math.atan2(near.y-a.y,near.x-a.x):rand()*tau,co=Math.cos(dir),si=Math.sin(dir);
  const canyon=a.zone==='canyon',blossom=a.zone==='blossom',shade=canyon?'#344135aa':'#304d32b8',moss=canyon?'#719456b2':'#6d9654bd',soil=canyon?'#8d8c67a0':blossom?'#87966ab0':'#88a269a8';
  // Broad asymmetrical soft beds rejoin base vegetation and ground contours.
  halo(g,a.x,a.y,r*2.5,r*1.95,soil,dir);
  for(let j=0;j<5;j++){
   const t=j/4,u=(.15+t*1.5)*r,off=(rand()-.5)*r*(1.6-t*.4);
   halo(g,a.x+u*co-off*si,a.y+u*si+off*co,r*(1.08+rand()*.42),r*(.84+rand()*.52),j===0?shade:moss,dir+(rand()-.5)*.7);
  }
  halo(g,a.x,a.y,r*1.4,r*1.19,shade,dir);
  // Substantial quiet moss color at bases, with little leaf/petal breaks; no hard borders.
  for(let k=0;k<150;k++){
   const theta=rand()*tau,rad=Math.sqrt(rand())*r*1.8,x=a.x+Math.cos(theta)*rad,y=a.y+Math.sin(theta)*rad*.8;
   if(Math.abs(v.bank(x,y))<65)continue;
   g.save();g.translate(x,y);g.rotate(theta+dir);
   g.fillStyle=blossom&&k%9===0?'#de9ea499':k%4===0?'#b7b67e70':'#48633b70';
   g.beginPath();g.ellipse(0,0,.65+rand()*2.15,1.1+rand()*2.7,.4,0,tau);g.fill();g.restore();
  }
  n++;
 }
 return n;
}
