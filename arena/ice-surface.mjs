import {iceSnowDriftPlan,iceTreeSnowSites} from './ice-snowdrift-art.mjs?v=8';
/* Original procedural alpine atlas: no external artwork, one existing terrain texture. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function rng(seed){let n=seed>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function hash(x,y){let n=Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n>>>0)/4294967295}
function noise(x,y){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),a=hash(i,j)*(1-u)+hash(i+1,j)*u,b=hash(i,j+1)*(1-u)+hash(i+1,j+1)*u;return a*(1-v)+b*v}
function fbm(x,y){return .49*noise(x,y)+.27*noise(x*2.13,y*2.13)+.15*noise(x*4.27,y*4.27)+.09*noise(x*8.51,y*8.51)}
function trace(g,ps){g.beginPath();ps.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y))}
function stroke(g,p,width,col){trace(g,p);g.lineWidth=width;g.strokeStyle=col;g.stroke()}
function shape(g,x,y,rx,ry,rot,col,seed){g.save();g.translate(x,y);g.rotate(rot);g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,n=.88+.10*Math.sin(i*2.3+seed)+.05*Math.cos(i*5.5-seed);const X=Math.cos(a)*rx*n,Y=Math.sin(a)*ry*n;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath();g.fillStyle=col;g.fill();g.restore()}
function pointSegment(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/l,0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)}
// Reference-only material splat, continuous radial mask, no gameplay effect.
export function iceMaterialReference(w,x,y){
 const d=Math.min(...w.bases.map(b=>Math.hypot(x-b.x,y-b.y)));
 return 1-smooth((d-155)/190);
}
export function iceMaterialWeights(road,slope){
 const r=smooth(clamp(road,0,1)),rock=smooth((slope-.12)/.46);
 return [(1-r)*(1-rock),r,(1-r)*rock];
}
let winterLoad;
export function loadWinterAtlas(){
 if(!winterLoad)winterLoad=new Promise(resolve=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{winterLoad=null;resolve(null)};im.src=new URL('./winter-albedo.webp?v=reference1',import.meta.url).href;});
 return winterLoad;
}
export const winterMaterialRepeat=Object.freeze({snow:150,pack:130,ice:136,rock:110});
const cells={snow:0,pack:1,ice:2,rock:3};
const brightness={snow:.94,pack:.77,rock:.92,ice:.94};
export function iceWorldMaterialPlan(w){
 const segments=w.paths.concat(w.cross).flatMap((ps,i)=>ps.slice(1).map((b,j)=>[ps[j],b,i<w.paths.length?68:31]));
 const sample=(x,y)=>{
  let rd=0;
  const q=fbm(x/97,y/97);
  for(const [a,b,rr] of segments){if(x<Math.min(a.x,b.x)-rr-28||x>Math.max(a.x,b.x)+rr+28||y<Math.min(a.y,b.y)-rr-28||y>Math.max(a.y,b.y)+rr+28)continue;
   rd=Math.max(rd,1-smooth((pointSegment(x,y,a,b)-rr*.57+12*(q-.5))/(rr*.45+11)));}
  const slope=Math.hypot((w.ice.land(x+8,y)-w.ice.land(x-8,y))/16,(w.ice.land(x,y+8)-w.ice.land(x,y-8))/16);
  // Wide organic windows of exposed stone on slopes only. Does not alter land.
  return iceMaterialWeights(rd,Math.max(0,slope+(q-.45)*.13));
 };
 return {sample,segments};
}
const mk=(n)=>{const c=document.createElement('canvas');c.width=c.height=n;return c;};
let masks=new WeakMap();
function materialMasks(w){
 let old=masks.get(w);if(old)return old;
 const n=384,plan=iceWorldMaterialPlan(w),rock=mk(n),pack=mk(n),r=rock.getContext('2d'),p=pack.getContext('2d'),rm=r.createImageData(n,n),pm=p.createImageData(n,n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const q=plan.sample((i+.5)*w.size/n,(j+.5)*w.size/n),k=4*(j*n+i);
  rm.data[k]=rm.data[k+1]=rm.data[k+2]=255;rm.data[k+3]=Math.round(q[2]/Math.max(1e-5,1-q[1])*255);
  pm.data[k]=pm.data[k+1]=pm.data[k+2]=255;pm.data[k+3]=Math.round(q[1]*255);
 }
 r.putImageData(rm,0,0);p.putImageData(pm,0,0);old={rock,pack};masks.set(w,old);return old;
}
let winterMapsPromise;
export function loadWinterMaps(){
 if(!winterMapsPromise)winterMapsPromise=Promise.all(['normal','orm'].map(kind=>new Promise(resolve=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=new URL('./winter-'+kind+'.webp?v=full4',import.meta.url).href}))).then(([normal,orm])=>{if(!normal||!orm){winterMapsPromise=null;return null;}return {normal,orm};});
 return winterMapsPromise;
}
function winterPattern(g,atlas,slot,world=120,scale=1){
 const c=mk(512),h=c.getContext('2d'),x=slot%2,y=slot>1?1:0;
 if(scale!==1)h.filter='brightness('+scale+')';
 h.drawImage(atlas,x*atlas.width/2,y*atlas.height/2,atlas.width/2,atlas.height/2,0,0,512,512);
 const q=g.createPattern(c,'repeat');if(q&&typeof DOMMatrix==='function')q.setTransform(new DOMMatrix().scale(world/512));return q;
}
function materialPattern(g,atlas,kind,isData){
 return winterPattern(g,atlas,cells[kind],winterMaterialRepeat[kind],isData?1:brightness[kind]);
}
// Readable slippery core and an irregular feathered frost skirt. Exact
// iceAt boundary stays in the simulation. Only source material weights change.
export function icePatchVisualPlan(w,p){
 const sample=(x,y)=>{
  const a=x/p.rx,b=y/p.ry,ang=Math.atan2(b,a),d=Math.hypot(a,b)/w.ice.iceEdge(p,ang),
   q=fbm(x/13+21+(p.id||0)*3,y/12+31);
  const start=.70+.055*(q-.5),core=.98*(1-smooth((d-start)/(1-start)));
  const frost=.50*(.60+.40*q)*smooth((d-.69)/.17)*(1-smooth((d-.91)/.22));
  return [core,frost];
 };
 return {sample,rx:p.rx*1.38,ry:p.ry*1.38};
}
function paintIcePatchMaterials(g,w,atlas,isData){
 for(const p of w.ice.icePatches){
   const plan=icePatchVisualPlan(w,p),X=plan.rx,Y=plan.ry;
   const n=Math.ceil(2*Math.max(X,Y)),mask=mk(n),h=mask.getContext('2d'),layer=mk(n),l=layer.getContext('2d'),A=h.createImageData(n,n),B=h.createImageData(n,n);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const [ice,frost]=plan.sample((i+.5)*2*X/n-X,(j+.5)*2*Y/n-Y),k=(j*n+i)*4;
     A.data[k]=A.data[k+1]=A.data[k+2]=255;A.data[k+3]=Math.round(ice*255);
     B.data[k]=B.data[k+1]=B.data[k+2]=255;B.data[k+3]=Math.round(frost*255);
   }
   g.save();g.translate(p.x,p.y);g.rotate(p.angle);
   for(const [kind,data] of [['ice',A],['snow',B]]){
     h.putImageData(data,0,0);l.setTransform(n/(2*X),0,0,n/(2*Y),n/2,n/2);
     l.clearRect(-X,-Y,2*X,2*Y);l.globalCompositeOperation='source-over';
     l.fillStyle=atlas?materialPattern(l,atlas,kind,isData):(kind==='ice'?'#78afc4':'#dce6ee');
     l.fillRect(-X,-Y,2*X,2*Y);l.globalCompositeOperation='destination-in';l.drawImage(mask,-X,-Y,2*X,2*Y);
     l.globalCompositeOperation='source-over';g.drawImage(layer,-X,-Y,2*X,2*Y);
   }
   g.restore();mask.width=mask.height=layer.width=layer.height=1;
 }
}
// Pure visual wear mask for the already existing two cave entrances. No
// changes to navigation, physics, monster positions or collision circles.
export function iceGrottoTrailPlan(w,cave){
 const extent=cave.r+76, ca=Math.cos(cave.angle),sa=Math.sin(cave.angle),
   obstacles=(w.rocks||cave.posts||[]).filter(q=>Math.hypot(q.x-cave.x,q.y-cave.y)<extent+55).map(q=>{const dx=q.x-cave.x,dy=q.y-cave.y;return {x:dx*ca+dy*sa,y:-dx*sa+dy*ca,r:q.r||0};});
 const center=u=>5.8*Math.sin(u*.041)*Math.sin((Math.abs(u)-cave.r)*.025);
 const sample=(u,v)=>{
   const t=Math.abs(u),n=fbm(u/17+37,v/15+21),tail=1-smooth((t-(cave.r+26))/50);
   if(t>=extent)return [0,0];
   const width=20+3*Math.cos(u*.037)+3.2*Math.sin(u*.085)-5*smooth((t-(cave.r+24))/48);
   const dist=Math.abs(v-center(u));let coverage=tail*(1-smooth((dist-width*.43+(n-.5)*7)/(width*.82)));
   for(const o of obstacles)coverage*=smooth((Math.hypot(u-o.x,v-o.y)-o.r)/6);
   // Less wear near the center of the monster arena, naturally crushed snow
   // and intermittent stone; both sides flow into the same continuous lane.
   const wear=.70+.28*smooth(t/58),a=clamp(coverage*wear,0,1);
   // Irregular exposed slabs at intervals, broken and partly buried; no
   // rectangular steps or hard edge. The mask is shared by all channels.
   const cell=Math.floor((u+extent)/24),seed=hash(cell,917),uc=-extent+24*(cell+.28+.36*seed),vc=center(uc)+(hash(cell,431)-.5)*14;
   const slab=Math.hypot((u-uc)/(4.8+seed*6),(v-vc)/(8+hash(cell,678)*7));
   const stone=clamp((.26*smooth((n-.41)/.43)+.60*(1-smooth((slab-.45+(n-.5)*.3)/.65)))*smooth(1-dist/Math.max(width,1)),0,.72);
   return [a*(1-stone),a*stone];
 };
 return {extent,center,sample};
}
function paintGrottoTrails(g,w,atlas,isData){
 for(const cave of w.ice.grottoes){
  const plan=iceGrottoTrailPlan(w,cave),E=plan.extent,n=Math.ceil(2*E),mask=mk(n),h=mask.getContext('2d'),A=h.createImageData(n,n),B=h.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=(x+.5)*2*E/n-E,v=(y+.5)*2*E/n-E,[pack,rock]=plan.sample(u,v),i=4*(y*n+x);
   A.data[i]=A.data[i+1]=A.data[i+2]=255;A.data[i+3]=Math.round(pack/Math.max(1e-6,1-rock)*255);
   B.data[i]=B.data[i+1]=B.data[i+2]=255;B.data[i+3]=Math.round(rock*255);
  }
  const layer=mk(n),l=layer.getContext('2d'),k=n/(2*E);
  g.save();g.translate(cave.x,cave.y);g.rotate(cave.angle);
  for(const [kind,data] of [['pack',A],['rock',B]]){
   h.putImageData(data,0,0);
   l.setTransform(k,0,0,k,n/2,n/2);l.clearRect(-E,-E,2*E,2*E);l.globalCompositeOperation='source-over';
   l.fillStyle=atlas?materialPattern(l,atlas,kind,isData):(kind==='pack'?'#949fa3':'#788892');l.fillRect(-E,-E,2*E,2*E);
   l.globalCompositeOperation='destination-in';l.drawImage(mask,-E,-E,2*E,2*E);l.globalCompositeOperation='source-over';g.drawImage(layer,-E,-E,2*E,2*E);
  }
  g.restore();mask.width=mask.height=layer.width=layer.height=1;
 }
}
// Feathered snow pigment uses the same field as the rounded drift geometry.
function paintSnowDriftBlend(g,w,atlas,isData){
 for(const z of [...w.bush,...iceTreeSnowSites(w)]){
  const p=iceSnowDriftPlan(z,w.size),E=z.r*1.29,n=Math.ceil(E*2),mask=mk(n),ctx=mask.getContext('2d'),im=ctx.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=(x+.5)*2*E/n-E,dy=(y+.5)*2*E/n-E,a=p.blend(dx,dy),i=(y*n+x)*4;
   im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=Math.round(a*255);
  }
  ctx.putImageData(im,0,0);
  const layer=mk(n),h=layer.getContext('2d'),k=n/(2*E);
  // Source grain shares world origin and period with surrounding snow,
  // not a separate white polygon or decal.
  h.setTransform(k,0,0,k,(E-z.x)*k,(E-z.y)*k);
  h.fillStyle=atlas?materialPattern(h,atlas,'snow',isData):'#d6e3e9';h.fillRect(z.x-E,z.y-E,2*E,2*E);
  h.globalCompositeOperation='destination-in';h.drawImage(mask,z.x-E,z.y-E,2*E,2*E);h.globalCompositeOperation='source-over';
  g.drawImage(layer,z.x-E,z.y-E,2*E,2*E);
  mask.width=mask.height=layer.width=layer.height=1;
 }
}
function featureMaterial(g,w,atlas,isData){
 // Actual base and camp plaza/terrace surfaces; mask matches color pass below.
 for(const z of [...w.bases,...w.camps,...w.bosses]){
   if(w.ice.grottoes.some(q=>Math.hypot(q.x-z.x,q.y-z.y)<.1))continue;
   const radius=z.kind==='base'?167:z.kind==='camp'?53:94;
   g.save();g.translate(z.x,z.y);g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.clip();
   g.fillStyle=materialPattern(g,atlas,'rock',isData);g.fillRect(-radius,-radius,2*radius,2*radius);g.restore();
 }
 // Genuine cut slopes get textured mineral rock in same world frame.
 for(const b of w.ice.bridges){
   g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.s,b.c));
   g.beginPath();g.ellipse(0,0,b.cutLength*.93,b.cutWidth*.93,0,0,Math.PI*2);g.clip();
   g.fillStyle=materialPattern(g,atlas,'rock',isData);g.fillRect(-b.cutLength,-b.cutWidth,2*b.cutLength,2*b.cutWidth);g.restore();
 }
 paintSnowDriftBlend(g,w,atlas,isData);
 paintGrottoTrails(g,w,atlas,isData);
 paintIcePatchMaterials(g,w,atlas,isData);
}
export function composeWinterField(w,atlas,res,isData=false){
 if(!atlas)return null;
 const c=mk(res),g=c.getContext('2d'),S=w.size,k=res/S,{rock,pack}=materialMasks(w);
 g.scale(k,k);g.fillStyle=materialPattern(g,atlas,'snow',isData);g.fillRect(0,0,S,S);
 const layer=mk(res),h=layer.getContext('2d');h.scale(k,k);
 for(const [kind,mask] of [['rock',rock],['pack',pack]]){
   h.clearRect(0,0,S,S);h.globalCompositeOperation='source-over';h.fillStyle=materialPattern(h,atlas,kind,isData);h.fillRect(0,0,S,S);
   h.globalCompositeOperation='destination-in';h.drawImage(mask,0,0,S,S);h.globalCompositeOperation='source-over';
   g.drawImage(layer,0,0,S,S);
 }
 layer.width=layer.height=1;
 if(isData)featureMaterial(g,w,atlas,true);
 return c;
}
// The approved base and healing ring geometry is unchanged. A continuous
// stone plaza surface, drawn into the shared terrain texture (zero extra meshes).
export function icePlazaBlend(r){return 1-smooth((r-143)/24);}
function paintIcePlaza(w,g,atlas){
 if(!atlas)return;
 for(const b of w.bases){
   const C=document.createElement('canvas');C.width=C.height=512;const cx=C.getContext('2d'),R=167,K=256/R,random=rng(18443);
   cx.translate(256,256);cx.scale(K,K);cx.fillStyle='#62717a';cx.fillRect(-R,-R,R*2,R*2);
   // Mirrored arcs of individually cut ashlar paving. The mask powders the
   // natural exposed outer rim, not the gameplay ring.
   for(let tier=0;tier<7;tier++){
     const lo=tier*22,hi=(tier+1)*22,n=Math.max(7,Math.round(Math.PI*2*(lo+hi)*.5/24)),step=Math.PI*2/n;
     for(let j=0;j<n;j++){
       const a=(j+.5*(tier%2))*step,delta=.018+random()*.008;
       cx.beginPath();cx.arc(0,0,hi-.8,a+delta,a+step-delta);if(lo)cx.arc(0,0,lo+.8,a+step-delta,a+delta,true);else cx.lineTo(0,0);cx.closePath();
       const shade=96+Math.floor(random()*27);cx.fillStyle='rgb('+shade+','+(shade+15)+','+(shade+20)+')';cx.fill();
       cx.strokeStyle='rgba(195,210,208,.29)';cx.lineWidth=.8;cx.stroke();
     }
   }
   // Reuse the verified stone atlas for geological variation over the cuts.
   const pat=winterPattern(cx,atlas,3,54);if(pat){cx.save();cx.globalCompositeOperation='soft-light';cx.globalAlpha=.72;cx.fillStyle=pat;cx.fillRect(-R,-R,2*R,2*R);cx.restore();}
   for(const rad of [91,118,140]){cx.beginPath();cx.arc(0,0,rad,0,Math.PI*2);cx.strokeStyle=rad===118?'rgba(188,168,126,.70)':'rgba(52,75,86,.72)';cx.lineWidth=rad===118?2.2:2.5;cx.stroke();}
   // Restrained geometric frost medallions in the periphery.
   for(let i=0;i<12;i++){let a=i*Math.PI/6;cx.save();cx.rotate(a);cx.translate(0,-128);cx.beginPath();cx.moveTo(-8,0);cx.lineTo(0,-9);cx.lineTo(8,0);cx.lineTo(0,9);cx.closePath();cx.fillStyle='rgba(175,193,196,.75)';cx.fill();cx.strokeStyle='rgba(64,84,90,.76)';cx.lineWidth=1;cx.stroke();cx.restore();}
   for(let i=0;i<32;i++){let a=random()*Math.PI*2,r=132+random()*30,x=Math.cos(a)*r,y=Math.sin(a)*r;cx.save();cx.translate(x,y);cx.rotate(a);cx.scale(8+random()*17,4+random()*9);let gr=cx.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(238,246,251,.82)');gr.addColorStop(.6,'rgba(220,235,248,.36)');gr.addColorStop(1,'rgba(220,235,248,0)');cx.fillStyle=gr;cx.fillRect(-1,-1,2,2);cx.restore();}
   cx.setTransform(1,0,0,1,0,0);const m=cx.createRadialGradient(256,256,143*K,256,256,167*K);m.addColorStop(0,'rgba(255,255,255,1)');m.addColorStop(.5,'rgba(255,255,255,.5)');m.addColorStop(1,'rgba(255,255,255,0)');cx.globalCompositeOperation='destination-in';cx.fillStyle=m;cx.fillRect(0,0,512,512);g.drawImage(C,b.x-R,b.y-R,R*2,R*2);
 }
}
export function paintIceSurface(w,c,atlas=null){const S=w.size,k=c.width/S,g=c.getContext('2d'),r=rng(80031),N=480,small=document.createElement('canvas');small.width=small.height=N;const sg=small.getContext('2d'),data=sg.createImageData(N,N),G=data.data;const seg=w.paths.concat(w.cross).flatMap((ps,i)=>ps.slice(1).map((b,j)=>[ps[j],b,i<3?68:31]));
 if(!atlas){for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*S/(N-1),y=j*S/(N-1),dx=(w.ice.land(x+8,y)-w.ice.land(x-8,y))/16,dy=(w.ice.land(x,y+8)-w.ice.land(x,y-8))/16,slope=Math.hypot(dx,dy),v=fbm(x/135,y/135),grain=fbm(x/18,y/18),band=noise(x/36,y/70);let road=0;for(const [a,b,rr] of seg){if(x<Math.min(a.x,b.x)-rr-24||x>Math.max(a.x,b.x)+rr+24||y<Math.min(a.y,b.y)-rr-24||y>Math.max(a.y,b.y)+rr+24)continue;road=Math.max(road,1-smooth((pointSegment(x,y,a,b)-rr*.57+12*(v-.5))/(rr*.45+11)))}
 let rock=smooth((slope-.13+(v-.5)*.25)/.39);const dark=smooth((.46-v)/.30),strata=noise(x/25+y/105,y/19),frost=noise(x/10,y/10);let snow=[185+36*v+21*grain-20*dark,201+29*v+19*grain-16*dark,213+24*v+15*grain-11*dark],stone=[77+69*v+24*band+13*strata,92+62*v+22*band+12*strata,106+51*v+18*band+10*strata],mud=[139+38*v+18*grain+7*frost,143+34*v+17*grain+6*frost,140+30*v+15*grain+6*frost];const p=(j*N+i)*4;for(let q=0;q<3;q++)G[p+q]=snow[q]*(1-rock)*(1-road)+stone[q]*rock*(1-road)+mud[q]*road;G[p+3]=255;}
 sg.putImageData(data,0,0);g.drawImage(small,0,0,c.width,c.height);}if(atlas){const painted=composeWinterField(w,atlas,c.width);g.drawImage(painted,0,0,c.width,c.height);painted.width=painted.height=1;}g.scale(k,k);g.lineJoin='round';g.lineCap='round';
 // Packed snow and dirt vary along each path: smaller tracks, scuffed stone, and snow tongues at the edges.
 for(const [a,b,rr] of seg){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy),c=dx/L,s=dy/L,ang=Math.atan2(dy,dx);if(!L)continue;
   for(let t=0;t<L;t+=4+r()*7){let x=a.x+c*t,y=a.y+s*t,v=(r()-.5)*rr*1.35;shape(g,x-s*v,y+c*v,2.5+r()*7,.9+r()*3,ang+(r()-.5)*.7,r()<.35?(atlas?'rgba(237,243,242,.12)':'rgba(237,243,242,.38)'):(atlas?'rgba(94,104,109,.09)':'rgba(94,104,109,.21)'),t)}
   for(const sign of [-1,1])for(let t=8;t<L;t+=14+r()*25){let v=sign*(rr*.56+r()*rr*.36),x=a.x+c*t-s*v,y=a.y+s*t+c*v;const sx=10+r()*23,sy=3+r()*11,dir=ang+(r()-.5)*.35;const near=atlas?1:0;
     if(near>.01){ // soft local snow banks; preserve RNG and old path art elsewhere
       g.save();g.translate(x,y);g.rotate(dir);g.scale(sx,sy);const bank=g.createRadialGradient(0,0,0,0,0,1);
       bank.addColorStop(0,'rgba(236,246,251,'+(.54*near)+')');bank.addColorStop(.62,'rgba(231,241,247,'+(.25*near)+')');bank.addColorStop(1,'rgba(230,240,249,0)');g.fillStyle=bank;g.fillRect(-1,-1,2,2);g.restore();
       if(near<.99){g.save();g.globalAlpha*=1-near;shape(g,x,y,sx,sy,dir,'rgba(235,242,243,.70)',t*.1);g.restore();}
     }else shape(g,x,y,sx,sy,dir,'rgba(235,242,243,.70)',t*.1);
     if(r()<.4)shape(g,x-s*sign*7,y+c*sign*7,3+r()*7,2+r()*4,ang,'rgba(122,135,141,.33)',t)}
 }
 // Native-resolution details: wind-sculpted snow streaks and exposed rock foliation.
 // Everything is painted into the existing terrain atlas; no extra draw calls.
 const onRoad=(x,y)=>seg.some(([a,b,rr])=>x>=Math.min(a.x,b.x)-rr&&x<=Math.max(a.x,b.x)+rr&&y>=Math.min(a.y,b.y)-rr&&y<=Math.max(a.y,b.y)+rr&&pointSegment(x,y,a,b)<rr*.78);
 for(let i=0;i<1750;i++){
   const x=r()*S,y=r()*S;
   if(onRoad(x,y)||[...w.bases,...w.camps,...w.bosses].some(z=>Math.hypot(z.x-x,z.y-y)<76))continue;
   const dx=(w.ice.land(x+8,y)-w.ice.land(x-8,y))/16,dy=(w.ice.land(x,y+8)-w.ice.land(x,y-8))/16,steep=Math.hypot(dx,dy)>.28,field=fbm(x/87,y/87);
   if(field<(steep?.39:.53))continue;
   const a=steep?Math.atan2(dy,dx)+Math.PI*.5:-.4+.65*Math.sin(x/190+y/135),len=12+r()*47;
   g.save();g.translate(x,y);g.rotate(a);
   if(!steep){
      // Broad soft wind-shaped banks, not repeated line clusters.
      g.save();g.scale(len,3+r()*8);let dr=g.createRadialGradient(0,0,0,0,0,1);
      dr.addColorStop(0,'rgba(246,251,253,.48)');dr.addColorStop(.5,'rgba(232,242,248,.25)');dr.addColorStop(1,'rgba(235,246,251,0)');
      g.fillStyle=dr;g.fillRect(-1,-1,2,2);g.restore();
      g.save();g.translate(-len*.09,3.2);g.scale(len*.77,2.1+r()*4);let sh=g.createRadialGradient(0,0,0,0,0,1);
      sh.addColorStop(0,'rgba(83,126,154,.17)');sh.addColorStop(1,'rgba(83,126,154,0)');g.fillStyle=sh;g.fillRect(-1,-1,2,2);g.restore();
   }else{
      // Subtle nonuniform rock seams broken up by frost patches.
      for(let j=0;j<1+(i%3);j++){
        const off=(r()-.5)*10,span=len*(.38+r()*.63),w=.7+r()*1.7;
        g.lineWidth=w;g.strokeStyle='rgba(47,71,90,.23)';g.beginPath();g.moveTo(-span*.71,off);g.lineTo(-span*.26,off+(r()-.5)*4);g.lineTo(span*.47,off+2);g.stroke();
        g.lineWidth=w*.7;g.strokeStyle='rgba(202,226,234,.31)';g.beginPath();g.moveTo(-span*.65,off-1.3);g.lineTo(span*.37,off+.8);g.stroke();
      }
      if(field>.49)for(let j=0;j<5;j++)shape(g,(r()-.5)*len,(r()-.5)*11,2+r()*4,1+r()*2,r()*2,'rgba(60,80,96,.28)',i+j);
   }
   g.restore();
 }
 // Sparse tiny pebbles and granular packed trail texture, not uniform dots.
 for(const [a,b,rr] of seg){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!L)continue;
   const ux=dx/L,uy=dy/L;for(let t=9;t<L;t+=5+r()*7){let v=(r()-.5)*rr*1.6,x=a.x+ux*t-uy*v,y=a.y+uy*t+ux*v;
   const R=.7+r()*2.5;shape(g,x,y,R*1.5,R,.6,r()<.6?'rgba(81,96,107,.27)':'rgba(250,248,239,.44)',t);}
 }
 // Rock fragments and etched snow crust, deliberately sparse inside safe combat routes.
 for(let i=0;i<17000;i++){let x=r()*S,y=r()*S,v=fbm(x/74,y/74);if(r()>v*v)continue;let rr=.5+r()*2.2;g.fillStyle=r()<.55?'rgba(255,255,255,.52)':'rgba(101,122,133,.24)';g.fillRect(x,y,rr,rr*.6)}
 for(const z of w.rocks){let a=r()*6.28;shape(g,z.x,z.y,z.r*1.5,z.r*.85,a,'rgba(84,107,120,.29)',z.x);for(let n=0;n<9;n++){let t=r()*6.28,d=z.r*(.6+r()*.65);shape(g,z.x+Math.cos(t)*d,z.y+Math.sin(t)*d,2+r()*6,2+r()*3,t,'rgba(135,151,151,.36)',n)}}
 paintSnowDriftBlend(g,w,atlas,false);
 // Terraced mountain shoulders: actual height slopes lead into each camp. On cave sites, two worn entry paths.
 for(const p of w.ice.plateaus){
   const cave=w.ice.grottoes.find(q=>Math.hypot(q.x-p.x,q.y-p.y)<.1);if(cave)continue;
   const rr=p.r;g.save();g.translate(p.x,p.y);for(let k=0;k<3;k++){g.beginPath();g.arc(0,0,rr+12+k*17,0,Math.PI*2);g.strokeStyle=['rgba(117,134,140,.22)','rgba(240,246,246,.7)','rgba(128,148,156,.16)'][k];g.lineWidth=4+k*2;g.setLineDash([27,6,14,16]);g.stroke()}g.setLineDash([]);g.restore();
 }
 paintGrottoTrails(g,w,atlas,false);
 // Frost garden beds remain inside labelled collision sites and connect to the real base plazas.
 for(const b of w.bases){g.save();g.translate(b.x,b.y);g.beginPath();g.arc(0,0,146,0,Math.PI*2);g.strokeStyle='rgba(132,148,152,.46)';g.lineWidth=22;g.stroke();for(let j=0;j<39;j++){let a=j*Math.PI*2/39,x=Math.cos(a)*145,y=Math.sin(a)*145;shape(g,x,y,9,9,a,'#b9c7ca',j)}g.restore()}
 // Garden snow skirts now share the same feathered pigment mask as the forest.
 // Deliberately weathered terraces, flat and continuous with existing navigation surfaces.
 for(const z of [...w.bases,...w.camps,...w.bosses]){if(w.ice.grottoes.some(q=>Math.hypot(q.x-z.x,q.y-z.y)<.1))continue;const rr=z.kind==='base'?115:z.kind==='camp'?53:94;g.save();g.translate(z.x,z.y);g.beginPath();g.arc(0,0,rr,0,Math.PI*2);g.clip();g.fillStyle=atlas?materialPattern(g,atlas,'rock',false):'#8c9597';g.fillRect(-rr,-rr,2*rr,2*rr);g.globalAlpha=atlas?.25:1;for(let ny=-rr;ny<rr;ny+=15){let shift=Math.round(ny/15)%2*11;for(let nx=-rr-25+shift;nx<rr+22;nx+=22){shape(g,nx+11,ny+7,10+r()*1.2,6.8,0,r()<.35?'#b0b8b8':'#a0abad',nx+ny);if(r()<.34)shape(g,nx+3,ny+3,3+r()*8,3+r()*3,.4,'rgba(224,235,237,.73)',ny)}}g.globalAlpha=1;for(let n=0;n<2;n++){g.strokeStyle=n?'#d5e1e3':'#71858b';g.lineWidth=n?1.5:3;g.beginPath();g.arc(0,0,rr-4-n*4,0,Math.PI*2);g.stroke()}g.restore();}
 paintIcePlaza(w,g,atlas);
 // Deep gorge: irregular mineral bands drawn in the same coordinate frame as the actual height cut.
 for(const b of w.ice.bridges){g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.s,b.c));if(atlas){g.save();g.beginPath();g.ellipse(0,0,b.cutLength*.93,b.cutWidth*.93,0,0,Math.PI*2);g.clip();g.fillStyle=materialPattern(g,atlas,'rock',false);g.fillRect(-b.cutLength,-b.cutWidth,2*b.cutLength,2*b.cutWidth);g.restore();}g.scale(b.cutLength,b.cutWidth);const gr=g.createRadialGradient(0,0,.05,0,0,1.06);gr.addColorStop(0,'#263d4e');gr.addColorStop(.44,'#435966');gr.addColorStop(.70,'#657b83');gr.addColorStop(.86,'#a1b4b9');gr.addColorStop(1,'rgba(218,232,234,0)');g.fillStyle=gr;g.globalAlpha=atlas?.57:1;g.fillRect(-1.1,-1.1,2.2,2.2);g.globalAlpha=1;
  for(let j=0;j<95;j++){let v=-.94+r()*1.88,u=Math.sqrt(Math.max(0,1-v*v))*(.56+r()*.41)*(j%2?1:-1),dx=(j%2?-1:1)*(.06+r()*.16);g.strokeStyle=j%4===0?'rgba(218,231,231,.25)':'rgba(34,55,66,.21)';g.lineWidth=.005+r()*.004;g.beginPath();g.moveTo(u,v);g.lineTo(u+dx*.5,v+(r()-.5)*.035);g.lineTo(u+dx,v+.01+r()*.05);g.stroke()}
  g.restore()}
 // Blue crystalline core is still legible; outer frost edge softens into snow
 // using the same visual plan for color and physical data channels.
 paintIcePatchMaterials(g,w,atlas,false);
 c.lcWater=[];return c;
}
