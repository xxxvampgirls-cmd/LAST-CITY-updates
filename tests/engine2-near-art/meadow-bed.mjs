// Ground-only botanical beds. Input is the actual already-validated cosmetic layout.
// No changes to placements, masks used by gameplay, or runtime render passes.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^s;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return (hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v}
const ds=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function distSeg(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)}
export function planBeds(w,decor){
 if(w.index!==0)return [];
 const valid=decor.filter(a=>['grass','flower'].includes(a.asset)&&Number.isFinite(a.x+a.y));
 const used=new Set(),out=[];
 for(let i=0;i<valid.length;i++){
  if(used.has(i))continue;
  const ids=[i],links=[];used.add(i);
  for(let q=0;q<ids.length;q++)for(let j=0;j<valid.length;j++){
   if(used.has(j)||ds(valid[ids[q]],valid[j])>35||ds(valid[i],valid[j])>82)continue;
   used.add(j);ids.push(j);links.push([valid[ids[q]],valid[j]]);
  }
  if(ids.length<3)continue;
  const members=ids.map(k=>valid[k]),x=members.reduce((n,a)=>n+a.x,0)/members.length,y=members.reduce((n,a)=>n+a.y,0)/members.length;
  out.push({x,y,members,links,flower:members.some(a=>a.asset==='flower'),r:Math.max(...members.map(a=>Math.hypot(a.x-x,a.y-y)))+37});
 }
 return out;
}
export function bedSample(x,y,beds,w,v,profile){
 const empty={alpha:0,rgb:[0,0,0]};if(!['A','B'].includes(profile)||Math.abs(v.bank(x,y))<68)return empty;
 let selected=null,m=0;
 const flip=x>w.size/2||(x===w.size/2&&y>w.size/2),X=flip?w.size-x:x,Y=flip?w.size-y:y;
 const broad=noise(X/20,Y/20,1144),micro=noise(X/5,Y/5,491),shape=noise(X/33,Y/33,503);
 for(const b of beds){
  if(Math.abs(x-b.x)>b.r||Math.abs(y-b.y)>b.r)continue;
  let d=Math.min(...b.members.map(a=>Math.hypot(x-a.x,y-a.y)),...b.links.map(([a,c])=>distSeg(x,y,a,c)));
  // No sharp rim; vary width along the bed network, not repeated ellipses.
  const r=23+shape*12,mask=smooth((r-d+(broad-.5)*10)/19);
  if(mask>m){m=mask;selected=b}
 }
 if(!selected)return empty;
 for(const b of [...(w.bush||[]),...(w.bases||[]),...(w.towers||[]),...(w.bosses||[]),...(w.camps||[])])m*=smooth((Math.hypot(x-b.x,y-b.y)-(b.r||0)-9)/22);
 const earth=smooth((broad-.34)/.46),detail=(micro-.5)*(profile==='B'?22:10),rgb=[78+earth*47+detail,100+earth*35+detail,53+earth*25+detail];
 // In flower-bearing beds only, small patches of warm fallen blossoms and
 // low clover mottling read as ground cover; do not fabricate hiding plants.
 if(profile==='B'&&selected.flower){const petal=smooth((noise(X/9,Y/9,789)-.61)/.30)*smooth((micro-.35)/.60)*.48;
  const tint=[194,147,125];for(let i=0;i<3;i++)rgb[i]+=petal*(tint[i]-rgb[i]);}
 return {alpha:clamp(m*(profile==='B'?.88:.65)),rgb:rgb.map(c=>Math.round(clamp(c,0,255)))};
}
export function paintBotanicalBeds(g,w,v,decor,profile){
 const beds=planBeds(w,decor),N=1024,S=w.size,scale=(N-1)/S,start=performance.now(),c=document.createElement('canvas');c.width=c.height=N;const cx=c.getContext('2d'),img=cx.createImageData(N,N),active=new Uint8Array(N*N);
 for(const b of beds){const r=b.r;for(let j=Math.max(0,Math.floor((b.y-r)*scale));j<=Math.min(N-1,Math.ceil((b.y+r)*scale));j++)for(let i=Math.max(0,Math.floor((b.x-r)*scale));i<=Math.min(N-1,Math.ceil((b.x+r)*scale));i++)active[j*N+i]=1}
 let painted=0,alpha=0;for(let i=0;i<active.length;i++){if(!active[i])continue;const p=bedSample(i%N/scale,Math.floor(i/N)/scale,beds,w,v,profile);if(!p.alpha)continue;painted++;alpha+=p.alpha;img.data.set([...p.rgb,Math.round(p.alpha*255)],i*4)}
 cx.putImageData(img,0,0);g.save();g.imageSmoothingQuality='high';g.drawImage(c,0,0,S,S);g.restore();
 return {profile,beds:beds.length,members:beds.reduce((n,b)=>n+b.members.length,0),painted,alpha,temporaryBytes:img.data.byteLength+active.byteLength,ms:performance.now()-start};
}
