// Static existing-atlas sediment beds + safe existing decorative redistribution.
// No change to water mesh, navigation, game width, collisions or strategic objects.
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295};
export function riverbedProfile(p){return {paint:p==='A'||p==='B',group:p==='B'}}
export function planNaturalRiverbed(v){
 const S=v.S,patches=[],stones=[];
 for(const side of [-1,1]){
  const rand=rng(side===1?88173:50381);let t=42+rand()*34;
  while(t<S-42){
   const wide=rand()>.43,across=wide?11+rand()*6:8+rand()*4,shore=wide?31+rand()*5:29+rand()*5,along=24+rand()*31,at=v.stream(t);
   patches.push({x:at.x+side*shore,y:at.y-side*shore,t,side,along,across,seed:Math.floor(rand()*1e9),type:wide?'sand':'silt'});
   const count=wide?16+Math.floor(rand()*18):7+Math.floor(rand()*15);
   for(let j=0;j<count;j++){
    const tt=clamp(t+(rand()-.5)*along*1.85,18,S-18),r=2+Math.pow(rand(),1.65)*8.5;
    // Pebbles concentrated in shallow water and at the wet/dry seam. Use
    // variable radius and size distribution, not identical dark dots.
    const d=clamp(shore+(rand()-.65)*across*2,15+r*.35,49-r),p=v.stream(tt),x=p.x+side*d,y=p.y-side*d;
    if(Math.min(x,y,S-x,S-y)<r+3)continue;
    const tile=d>37&&rand()>.48?5:rand()<.48?3:rand()<.67?2:4;
    stones.push({x,y,t:tt,side,radius:r,stretch:.64+rand()*.37,angle:rand()*TAU,tile,seed:Math.floor(rand()*1e9),wet:d<34,d});
   }
   // Long gaps alternate with nearby pockets; the two sides have independent phases.
   t+=wide?58+rand()*69:36+rand()*53;
  }
 }
 return {patches,stones};
}
export function selectNaturalShorePoint(w,v,f,sign,j,old,r,clear,used=[]){
 const seed=Math.round(f*1000)*137+sign*777+162;
 const group=(hash(seed+3)-.5)*108;
 const mode=Math.floor(hash(seed+71)*3);
 const local=mode===0?(j-1.5)*4:mode===1?[-12,-5,10,18][j]:[-22,-9,3,34][j];
 const target=sign*(20+hash(seed+97*j+11)*8);
 for(const gain of [1,.75,.5,.3]){
  const p=v.stream(f*w.size+(group+local)*gain);
  const d=sign*22+(target-sign*22)*gain;
  const a={x:p.x+d,y:p.y-d},rr=r*.8;
  if(Math.hypot(a.x-old.x,a.y-old.y)>95||Math.min(a.x,a.y,w.size-a.x,w.size-a.y)<r+4)continue;
  if(!w.river.blocked(a.x,a.y)||Array.from({length:8},(_,i)=>i*Math.PI/4).some(t=>!w.river.blocked(a.x+Math.cos(t)*rr,a.y+Math.sin(t)*rr)))continue;
  if(clear&&!clear(a,r))continue;
  if(used.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<Math.max(6,(r+b.r)*.55)))continue;
  return {...a,moved:Math.hypot(a.x-old.x,a.y-old.y)>1e-4};
 }
 return {...old,moved:false};
}
function polygon(g,r,stretch,rand){
 const n=6+Math.floor(rand()*3);g.beginPath();
 for(let k=0;k<n;k++){const a=k*TAU/n+(rand()-.5)*.20,d=r*(.83+.21*rand());const x=Math.cos(a)*d,y=Math.sin(a)*d*stretch;k?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();
}
// Paint onto the EXISTING baked terrain canvas *after* the old texture worker;
// real stationary substrate is no longer a moving ripple in the water material.
export function paintNaturalRiverbed(canvas,v,atlas,w){
 const start=performance.now(),p=planNaturalRiverbed(v),g=canvas.getContext('2d'),S=v.S;
 g.save();g.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);g.imageSmoothingQuality='high';
 let patchN=0,stoneN=0;
 for(const a of p.patches){
  const safe=(!w||!(w.paths||[]).some(l=>pathDist(a,l)<70)||Math.abs(v.bank(a.x,a.y))<49);
  if(!safe)continue;
  const rand=rng(a.seed);g.save();g.translate(a.x,a.y);g.rotate(Math.PI/4+(rand()-.5)*.3);g.scale(a.along,a.across);
  // damp sand/silt fingers with fading outer edges, variable head/side width.
  const grd=g.createRadialGradient(-.22,0,.05,0,0,1);grd.addColorStop(0,a.type==='sand'?'rgba(179,169,126,.62)':'rgba(92,111,97,.67)');grd.addColorStop(.55,a.type==='sand'?'rgba(168,158,118,.43)':'rgba(106,126,108,.44)');grd.addColorStop(1,'rgba(130,145,112,0)');
  g.fillStyle=grd;g.fillRect(-1,-1,2,2);g.restore();patchN++;
 }
 for(const a of p.stones){
  if(w&&(w.paths||[]).some(l=>pathDist(a,l)<74)&&Math.abs(v.bank(a.x,a.y))>47)continue;
  const rand=rng(a.seed),r=a.radius,tile=a.tile;
  g.save();g.translate(a.x,a.y);g.rotate(a.angle);
  // Embedded, shallow contact and nonuniform existing atlas chips.
  g.fillStyle=a.wet?'rgba(34,65,61,.52)':'rgba(50,59,44,.43)';g.save();g.translate(.7,1.1);polygon(g,r*1.08,a.stretch,rng(a.seed));g.fill();g.restore();
  polygon(g,r,a.stretch,rng(a.seed));g.save();g.clip();
  const col=tile%4,row=Math.floor(tile/4),sz=45+rand()*68,ox=col*256+12+rand()*(230-sz),oy=row*256+12+rand()*(230-sz);
  g.globalAlpha=a.wet?.88:.94;g.drawImage(atlas,ox,oy,sz,sz,-r,-r,r*2,r*2);
  g.globalAlpha=1;
  const glaze=g.createLinearGradient(-r,-r,r,r);glaze.addColorStop(0,a.wet?'rgba(170,209,184,.27)':'rgba(235,219,173,.23)');glaze.addColorStop(.55,'rgba(150,170,143,.04)');glaze.addColorStop(1,'rgba(39,55,52,.29)');g.fillStyle=glaze;g.fillRect(-r,-r,2*r,2*r);g.restore();
  g.restore();stoneN++;
 }
 g.restore();return {patches:patchN,stones:stoneN,ms:performance.now()-start,source:'existing stone atlas, baked stationary substrate',extraRuntimeTextures:0};
}
function pathDist(p,line){let min=Infinity;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);min=Math.min(min,Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy))}return min}
