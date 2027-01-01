// Isolated engine art lab. No navigation, collisions, meshes or extra materials.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const hash=(x,y,seed)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
function noise(x,y,seed){const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return (hash(i,j,seed)*(1-u)+hash(i+1,j,seed)*u)*(1-v)+(hash(i,j+1,seed)*(1-u)+hash(i+1,j+1,seed)*u)*v}
const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);
const palettes={monument:[[79,94,64],[132,126,91]],scarab:[[121,113,81],[159,136,98]],energygolem:[[80,97,80],[127,126,103]],cyberwolf:[[76,102,91],[122,132,108]]};
const species=z=>({gold:'scarab',blue:'energygolem',xp:'cyberwolf'}[z.type]||z.species||'');
const center=z=>z.home&&Number.isFinite(z.home.x+z.home.y)?z.home:z;
export function precinctAnchors(w,marks){
 if(w.index!==0)return [];
 const out=[];
 for(const z of w.camps||[]){
  const k=species(z),p=center(z);if(!palettes[k]||!Number.isFinite(p.x+p.y))continue;
  out.push({x:p.x,y:p.y,r:k==='scarab'?104:91,inner:k==='scarab'?36:32,k});
  const a=marks?.get(z);
  if(k==='scarab'&&a)out.push({x:a.x,y:a.y,r:96,inner:12,k:'monument'});
 }
 return out;
}
export function precinctPigment(x,y,anchors,w,v,profile){
 if(!['A','B'].includes(profile))return {alpha:0,rgb:[0,0,0]};
 // Canonical half-map noise is symmetric in pigment/coverage, not a gameplay change.
 const flip=x>w.size/2||(x===w.size/2&&y>w.size/2),X=flip?w.size-x:x,Y=flip?w.size-y:y;
 const broad=noise(X/32,Y/32,443),fine=noise(X/9,Y/9,993);
 let best=0,rgb=[0,0,0];
 for(const a of anchors){
  if(Math.abs(x-a.x)>a.r*1.2||Math.abs(y-a.y)>a.r*1.2)continue;
  const d=Math.hypot(x-a.x,y-a.y);
  const edge=d/a.r+(broad-.5)*.19;
  const mask=smooth((1-edge)/.57)*(a.k==='monument'?1:.45+.55*smooth((d-a.inner+12)/24));
  if(mask<=best)continue;
  best=mask;
  rgb=mix(...palettes[a.k],smooth(broad*.83+fine*.17));
 }
 if(best<=0)return {alpha:0,rgb:[0,0,0]};
 // Bank and cover mask and untouched central geometry guards. Roads painted
 // over this pass by the unchanged terrain renderer.
 const guard=smooth((Math.abs(v.bank(x,y))-65)/27);
 const cover=(w.bush||[]).reduce((a,b)=>Math.min(a,smooth((Math.hypot(x-b.x,y-b.y)-(b.r||0)-5)/18)),1);
 return {alpha:best*guard*cover*(profile==='B'?.69:.49),rgb:rgb.map(q=>Math.round(q+(fine-.5)*(profile==='B'?15:6)))};
}
export function paintPrecincts(g,w,v,marks,profile){
 const a=precinctAnchors(w,marks),N=768,start=performance.now(),S=w.size,canvas=document.createElement('canvas');canvas.width=canvas.height=N;
 const cx=canvas.getContext('2d'),image=cx.createImageData(N,N),data=image.data;
 // Mark compact bounding boxes only, then write one blended pigment map.
 const active=new Uint8Array(N*N),scale=(N-1)/S;
 for(const q of a){const r=q.r*1.2;for(let j=Math.max(0,Math.floor((q.y-r)*scale));j<=Math.min(N-1,Math.ceil((q.y+r)*scale));j++)for(let i=Math.max(0,Math.floor((q.x-r)*scale));i<=Math.min(N-1,Math.ceil((q.x+r)*scale));i++)active[j*N+i]=1}
 let painted=0;
 for(let i=0;i<active.length;i++){if(!active[i])continue;const p=precinctPigment(i%N/scale,Math.floor(i/N)/scale,a,w,v,profile);if(!p.alpha)continue;painted++;data.set([...p.rgb,Math.round(p.alpha*255)],i*4)}
 cx.putImageData(image,0,0);g.save();g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,S,S);g.restore();
 return {profile,anchors:a,painted,temporaryBytes:active.byteLength+data.byteLength,ms:performance.now()-start};
}
export function tintScarabGeometry(g,anchor,height,profile){
 if(profile!=='B'||!anchor)return g;
 const colors=g.colors.slice(),p=g.positions;
 for(let i=0;i<colors.length;i+=4){
  const j=i/4*3,x=p[j],z=p[j+2],h=p[j+1]-height(x,z),d=Math.hypot(x-anchor.x,z-anchor.y);
  if(d>Math.min(45,(anchor.r||40)*1.2)||h<0)continue;
  const [r,gg,b]=colors.slice(i,i+3);
  // Beige sandstone only; leave blue/lapis and brass glyphs alone.
  if(r<.43||r-b>.27||gg-b>.22||b>r||r-gg>.18)continue;
  const n=noise((x-anchor.x)/8,(z-anchor.y)/8,771),m=(1-smooth(h/16))*(.10+.25*n);
  const tint=[.48+.12*n,.50+.11*n,.37+.12*n];
  for(let c=0;c<3;c++)colors[i+c]=clamp(colors[i+c]*(1-m)+tint[c]*m);
 }
 return {...g,colors};
}
