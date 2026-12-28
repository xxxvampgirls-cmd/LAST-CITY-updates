// Procedural art recipes are purely baked overlays, never simulation writes.
// Each recipe uses existing authoritative anchors; all variants reuse one atlas.
export const RECIPES=Object.freeze({
 rock:{palette:[[92,105,83],[139,128,98]],radius:88,weight:1.12},
 forest:{palette:[[65,106,72],[106,141,79]],radius:91,weight:1.3},
 meadow:{palette:[[104,146,77],[151,167,99]],radius:108,weight:1.02},
 river:{palette:[[83,123,100],[154,154,108]],radius:74,weight:1.05},
 mountain:{palette:[[111,113,94],[155,144,115]],radius:138,weight:1.08},
 camp:{palette:[[104,110,89],[138,122,97]],radius:102,weight:.9},
 architecture:{palette:[[119,128,97],[167,150,118]],radius:120,weight:.85},
 road:{palette:[[107,138,83],[161,155,103]],radius:52,weight:.95}
});
export const VARIANTS=Object.freeze({
 A:{size:192,opacity:.50,chroma:0,detail:.35},
 B:{size:384,opacity:.90,chroma:.72,detail:.78},
 C:{size:512,opacity:.96,chroma:.90,detail:1.15}
});
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function hash(x,y,seed){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function noise(x,y,seed){const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b),p=hash(a,b,seed),q=hash(a+1,b,seed),r=hash(a,b+1,seed),s=hash(a+1,b+1,seed);return (p+(q-p)*u)*(1-v)+(r+(s-r)*u)*v}
const terrainNoise=(x,y)=>.68*noise(x/194,y/194,993)+.23*noise(x/75,y/75,884)+.09*noise(x/26,y/26,227);
function segmentPoints(lines,step,fn){for(const line of lines||[])for(let j=1;j<line.length;j++){const a=line[j-1],b=line[j],dx=b.x-a.x,dy=b.y-a.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/step)),rot=Math.atan2(dy,dx);for(let k=0;k<=n;k++)fn(a.x+dx*k/n,a.y+dy*k/n,rot)}}
export function compositionAnchors(w,v,layout,patches){
 const S=w.size,out=Object.fromEntries(Object.keys(RECIPES).map(k=>[k,[]]));
 const add=(k,x,y,r=0,rot=0,stretch=1)=>{if(Number.isFinite(x)&&Number.isFinite(y))out[k].push({x,y,r:RECIPES[k].radius+Math.min(65,Math.max(0,r)),rot,stretch})};
 for(const a of w.rocks||[])add(a.zone==='canyon'?'mountain':'rock',a.x,a.y,a.r,Number.isFinite(a.x)?a.x*.025:0,1.15);
 for(const a of layout||[]){
  if(/^(sakura|maple|pine|bamboo|cedar)/.test(a.asset))add('forest',a.x,a.y,a.r,a.angle||0,1.18);
  else if(a.asset==='flower')add('meadow',a.x,a.y,a.r,a.angle||0,1.22);
  else if(['castle','shrine','house','forge','merchant','villa','inn','wall'].includes(a.asset))add('architecture',a.x,a.y,a.r,a.angle||0,1.28);
  else if(a.asset==='crag'&&(a.x<100||a.y<100||a.x>S-100||a.y>S-100))add('mountain',a.x,a.y,a.r,a.angle||0,1.35);
 }
 for(const a of patches||[])if(a.zone!=='river')add('meadow',a.x,a.y,a.r*.7,a.rot||0,1.5);
 for(const a of [...(w.camps||[]),...(w.bosses||[])])add('camp',a.x,a.y,a.r||20,0,1.12);
 for(const a of [...(w.bases||[]),...(w.towers||[])])add('architecture',a.x,a.y,a.r||20,0,1.26);
 segmentPoints(w.paths,47,(x,y,rot)=>{for(const sign of [-1,1])add('road',x-Math.sin(rot)*90*sign,y+Math.cos(rot)*90*sign,5,rot,1.65)});
 segmentPoints(w.cross,43,(x,y,rot)=>{for(const sign of [-1,1])add('road',x-Math.sin(rot)*55*sign,y+Math.cos(rot)*55*sign,0,rot,1.4)});
 for(let t=0;t<=S;t+=44){const o=v.stream(t);for(const sign of [-1,1])add('river',o.x+sign*88,o.y-sign*88,10,-Math.PI/4,1.55)}
 return out;
}
export function composeWorldArt(w,v,layout,patches,id){
 const config=VARIANTS[id];if(!config)throw Error('Unknown art profile');
 const N=config.size,S=w.size,keys=Object.keys(RECIPES),anchors=compositionAnchors(w,v,layout,patches),counts=Object.fromEntries(keys.map(k=>[k,anchors[k].length]));
 const fields=keys.map(()=>new Float32Array(N*N)),scale=(N-1)/S;
 // Compact support ellipses; max rather than sum prevents density hot spots.
 for(let j=0;j<keys.length;j++)for(const a of anchors[keys[j]]){
  const field=fields[j],c=Math.cos(a.rot),s=Math.sin(a.rot),R=a.r*a.stretch;
  const ix0=Math.max(0,Math.floor((a.x-R)*scale)),ix1=Math.min(N-1,Math.ceil((a.x+R)*scale)),iy0=Math.max(0,Math.floor((a.y-R)*scale)),iy1=Math.min(N-1,Math.ceil((a.y+R)*scale));
  for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){
   const dx=ix/scale-a.x,dy=iy/scale-a.y,u=(dx*c+dy*s)/R,vv=(-dx*s+dy*c)/a.r,d=u*u+vv*vv;
   if(d<1){const p=iy*N+ix;field[p]=Math.max(field[p],smooth(1-d))}
  }
 }
 const rgba=new Uint8ClampedArray(N*N*4);
 for(let iy=0;iy<N;iy++)for(let ix=0;ix<N;ix++){
  const i=iy*N+ix,x=ix/scale,y=iy/scale,n=terrainNoise(x,y),fine=noise(x/16,y/16,117),m=smooth((n-.26)/.5);
  // Open clearings contain broad contiguous grass, dry ground and low moss.
  // Variation follows world space and anchor masks, not a repeated grid.
  const base=[91+48*m,127+39*m,78+23*m],rgb=base.map(q=>q*.67);let weight=.67;
  for(let k=0;k<keys.length;k++){
   const r=RECIPES[keys[k]],mask=fields[k][i],a=smooth((mask*(.68+.65*n)-.07)/.65)*r.weight;
   if(a<=0)continue;
   for(let c=0;c<3;c++)rgb[c]+=(r.palette[0][c]*(1-m)+r.palette[1][c]*m)*a;weight+=a;
  }
  const jitter=(fine-.5)*config.detail*13,alpha=config.opacity*smooth((Math.abs(v.bank(x,y))-42)/65);
  for(let c=0;c<3;c++)rgba[i*4+c]=rgb[c]/weight+jitter;
  rgba[i*4+3]=alpha*255;
 }
 return {width:N,rgba,counts,profile:id,temporaryBytes:fields.reduce((n,a)=>n+a.byteLength,rgba.byteLength)};
}
export function paintWorldComposition(g,w,v,layout,patches,id){
 const start=performance.now(),r=composeWorldArt(w,v,layout,patches,id),canvas=document.createElement('canvas');canvas.width=canvas.height=r.width;
 canvas.getContext('2d').putImageData(new ImageData(r.rgba,r.width,r.width),0,0);
 g.save();g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,w.size,w.size);g.restore();
 return {profile:id,counts:r.counts,width:r.width,temporaryBytes:r.temporaryBytes,ms:performance.now()-start};
}
