/* Original Ice Citadel relief: one authoritative local terrain/bridge sampler.
   Prototype only; use the existing 2D navigation and unchanged unit speeds. */
(function(root){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function plan(size,paths,landmarks=[]){
   const S=size,scale=S/3000;
   // Broad mountain shoulders: the diagonal valley stays readable, lateral ridges rise gently.
   function raw(x,y){const u=(x-y)/S,v=(x+y-S)/S, ridge=(a,b,ru,rv,h)=>h*Math.exp(-(((u-a)/ru)**2+((v-b)/rv)**2));return 52+78*smooth((u+.7)/1.4)+58*smooth((u-.18)/.62)+12*Math.sin(v*8)**2+9*Math.sin(u*7+v*2)**2+ridge(-.03,-.47,.32,.19,104)+ridge(.03,.47,.32,.19,104)+ridge(-.44,.35,.27,.22,62)+ridge(.44,-.35,.27,.22,62)}
   const flats=landmarks.map(z=>({x:z.x,y:z.y,h:raw(z.x,z.y),r:z.kind==='base'?112:z.kind==='tower'?43:z.kind==='lord'||z.kind==='guardian'?92:48}));
   function base(x,y){let h=raw(x,y),near=0,goal=h;for(const z of flats){const dx=x-z.x,dy=y-z.y,R=z.r+160;if(Math.abs(dx)>R||Math.abs(dy)>R)continue;const d=Math.hypot(dx,dy),w=1-smooth((d-z.r)/160);if(w>near){near=w;goal=z.h}}return h+(goal-h)*near}
   function bridgeOn(path,central=false){
      let candidates=[];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<300*scale)continue;
       const t=clamp(((S*.5-a.x)*dx+(S*.5-a.y)*dy)/(L*L),145*scale/L,1-145*scale/L);for(const f of [t,.5,.35,.65]){const x=a.x+dx*f,y=a.y+dy*f;if(f*L<140*scale||(1-f)*L<140*scale)continue;const d=Math.min(...landmarks.map(z=>Math.hypot(x-z.x,y-z.y)-(z.kind==='base'?100:z.kind==='lord'||z.kind==='guardian'?90:50)),Infinity);if(d<175*scale)continue;candidates.push({x,y,c:dx/L,s:dy/L,score:Math.hypot(x-S/2,y-S/2)})}}
      if(central){const a=path[Math.floor(path.length/2)],b=path[Math.floor(path.length/2)+1],L=Math.hypot(b.x-a.x,b.y-a.y);return {x:a.x,y:a.y,c:(b.x-a.x)/L,s:(b.y-a.y)/L};}
      return candidates.sort((a,b)=>a.score-b.score)[0];
   }
   let top=bridgeOn(paths[0]),mid=bridgeOn(paths[1],true);let bridges=(top?[top,mid,{x:S-top.x,y:S-top.y,c:top.c,s:top.s}]:[mid]).map((b,i)=>({...b,id:i,halfLength:132*scale,halfWidth:70*scale,cutLength:110*scale,cutWidth:185*scale}));
   function uv(b,x,y){let a=x-b.x,d=y-b.y;return [a*b.c+d*b.s,-a*b.s+d*b.c]}
   function cut(b,u,v){const r=(u/b.cutLength)**2+(v/b.cutWidth)**2;const serration=.055*Math.sin(v/b.cutWidth*18)*Math.sin(v/b.cutWidth*18)+.025*Math.cos(u/b.cutLength*13+v/b.cutWidth*8);return smooth((1-r-serration)/.68)}
   function land(x,y){let h=base(x,y);for(const b of bridges){const [u,v]=uv(b,x,y);h-=78*scale*cut(b,u,v)}return h}
   function deck(b,u){const t=clamp(u/b.halfLength,-1,1),h0=base(b.x-b.c*b.halfLength,b.y-b.s*b.halfLength),h1=base(b.x+b.c*b.halfLength,b.y+b.s*b.halfLength);return (h0+h1)/2+(h1-h0)*t*.5-5*scale*(1-t*t)}
   function surface(x,y){for(const b of bridges){const [u,v]=uv(b,x,y);if(Math.abs(u)<b.halfLength&&Math.abs(v)<=b.halfWidth){const edge=smooth((b.halfLength-Math.abs(u))/(20*scale));return land(x,y)+(Math.max(land(x,y),deck(b,u))-land(x,y))*edge}}return land(x,y)}
   function blocked(x,y,pad=10){for(const b of bridges){const [u,v]=uv(b,x,y);if(Math.abs(u)>b.cutLength+pad||Math.abs(v)>b.cutWidth+pad)continue;if(Math.abs(v)<=b.halfWidth-pad)continue;if((Math.max(0,Math.abs(u)-pad)/b.cutLength)**2+(Math.max(0,Math.abs(v)-pad)/b.cutWidth)**2<.85)return true}return false}
   function segmentBlocked(a,b,pad=10){const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;if(!bridges.some(q=>{const t=clamp(((q.x-a.x)*dx+(q.y-a.y)*dy)/(L2||1),0,1);return Math.hypot(a.x+t*dx-q.x,a.y+t*dy-q.y)<q.cutWidth+pad+16}))return false;let n=Math.max(1,Math.ceil(Math.sqrt(L2)/12));for(let i=1;i<=n;i++){let t=i/n;if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,pad))return true}return false}
   function reserved(x,y,pad=0){return bridges.some(b=>{const [u,v]=uv(b,x,y);return Math.abs(u)<b.halfLength+pad&&Math.abs(v)<b.cutWidth+pad})}
   const icePatches=[];
   function placeIce(extra=[]){icePatches.length=0;const avoid=landmarks.concat(extra);const safe=(x,y,r)=>x>r+45&&y>r+45&&x<S-r-45&&y<S-r-45&&!reserved(x,y,r+12)&&avoid.every(z=>Math.hypot(x-z.x,y-z.y)>r+(z.r|| (z.kind==='base'?112:z.kind==='tower'?45:z.kind==='lord'||z.kind==='guardian'?94:48))+12)&&icePatches.every(z=>Math.hypot(x-z.x,y-z.y)>r+z.rx+90);
    const candidates=[];for(let lane=0;lane<paths.length;lane++)for(let i=1;i<paths[lane].length;i++){const a=paths[lane][i-1],b=paths[lane][i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<160)continue;for(let d=82;d<L-75;d+=76)for(const offset of [0,45,-45]){const x=a.x+dx*d/L-dy/L*offset,y=a.y+dy*d/L+dx/L*offset;if(x+y>S-.1)continue;candidates.push({x,y,angle:Math.atan2(dy,dx)+.17*Math.sin(x*.026+y*.012),rank:Math.abs(Math.sin(x*.017+y*.023)),lane,offset})}}
    candidates.sort((a,b)=>b.rank-a.rank);for(const p of candidates){const rx=scale*(65+14*p.rank),ry=scale*(35+8*p.rank);if(!safe(p.x,p.y,rx)||!safe(S-p.x,S-p.y,rx)||Math.hypot(S-2*p.x,S-2*p.y)<rx*3)continue;const id=icePatches.length;icePatches.push({...p,id,rx,ry},{...p,x:S-p.x,y:S-p.y,angle:p.angle+Math.PI,id:id+1,rx,ry});if(icePatches.length>=8)break}return icePatches;
   }
   function iceEdge(p,a){const phase=Math.floor(p.id/2)*.91;return 1+.09*Math.sin(3*a+phase)+.055*Math.cos(5*a-phase*.8)+.035*Math.sin(8*a+phase)}
   function iceAt(x,y){for(const p of icePatches){const dx=x-p.x,dy=y-p.y,c=Math.cos(p.angle),s=Math.sin(p.angle),u=(dx*c+dy*s)/p.rx,v=(-dx*s+dy*c)/p.ry;if(Math.hypot(u,v)<=iceEdge(p,Math.atan2(v,u)))return p}return null}
   // Only steering is affected; the existing substep collision, speed, dash and stopping rules still apply.
   function steer(a,desired,time,distance,dash){const p=iceAt(a.x,a.y);if(!p||dash||distance<25){a.iceMotion=null;return desired}let last=a.iceMotion,enter=!last||last.id!==p.id||time-last.time>.14;const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));if(enter)last={id:p.id,entry:time,heading:desired,sign:Math.sin(p.angle-desired)>=0?1:-1,time};const age=Math.max(0,time-last.entry);const kick=last.sign*.19*Math.max(0,1-age/.20);const lag=clamp(diff(last.heading,desired)*.52,-.26,.26);let heading=desired+clamp(lag+kick,-.34,.34);a.iceMotion={...last,heading,time};return heading}
   function paintMap(g,mini=false){for(const b of bridges){g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.s,b.c));g.beginPath();g.ellipse(0,0,b.cutLength,b.cutWidth,0,0,Math.PI*2);g.fillStyle=mini?'#172832':'#475d70';g.fill();g.strokeStyle=mini?'#839ba4':'#8faab6';g.lineWidth=mini?14:4;g.stroke();g.fillStyle=mini?'#d9c3a7':'#97774d';g.fillRect(-b.halfLength,-b.halfWidth,b.halfLength*2,b.halfWidth*2);if(!mini){for(let u=-b.halfLength;u<=b.halfLength;u+=9){g.strokeStyle='#cabca3';g.lineWidth=1;g.beginPath();g.moveTo(u,-b.halfWidth);g.lineTo(u,b.halfWidth);g.stroke()}}g.restore()}for(const p of icePatches){g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.beginPath();for(let j=0;j<40;j++){const a=j*2*Math.PI/40,r=iceEdge(p,a),x=Math.cos(a)*r*p.rx,y=Math.sin(a)*r*p.ry;j?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fillStyle=mini?'#65bdde':'#94d2e2';g.fill();g.strokeStyle='#e0f5fa';g.lineWidth=mini?8:2;g.stroke();g.restore()}}
   placeIce();
   return {size:S,bridges,icePatches,placeIce,iceAt,iceEdge,steer,paintMap,base,land,surface,blocked,segmentBlocked,reserved,uv,deck};
 }
 const api={plan};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ClassicIceHighlands=api;
})(globalThis);
