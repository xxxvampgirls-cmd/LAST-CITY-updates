import {paintIceSurface} from './ice-surface.mjs?v=frost8';
import {paintNeoCrossing} from './classic-neo-tokyo.mjs?v=5';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let n=seed>>>0;return()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
function path(g,ps){g.beginPath();ps.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y))}
function stroke(g,ps,w,c){path(g,ps);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
function distTo(p,a,b){let x=b.x-a.x,y=b.y-a.y,n=x*x+y*y||1,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/n,0,1);return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function distPath(p,ps){let n=Infinity;for(let i=1;i<ps.length;i++)n=Math.min(n,distTo(p,ps[i-1],ps[i]));return n}
function rgba(hex,alpha){let n=parseInt(hex.slice(1),16);return 'rgba('+[(n>>16)&255,(n>>8)&255,n&255,alpha].join(',')+')'}
export function terrainCanvas(w,neo='off',winterAtlas=null){
 const c=document.createElement('canvas');c.lcWater=[];c.width=c.height=w.size>2600?3072:2048;let g=c.getContext('2d'),S=w.size,k=c.width/S,r=rng(8261+w.index);
 if(w.ice)return paintIceSurface(w,c,winterAtlas);
 g.scale(k,k);g.lineJoin='round';g.lineCap='round';g.fillStyle=['#72905e','#596d75','#535e62','#a7bec7','#637e6c'][w.index]||'#789a6b';g.fillRect(0,0,S,S);
 let palette=[['#b6bc79','#577b4e','#91ab69','#d0c78e'],['#7995a1','#40545e','#697d86','#8c9997'],['#68777b','#454e53','#7f8584','#74695b'],['#e3f0ee','#a1c2cb','#b2d0da','#8ea9bb'],['#a1ae7c','#4d7161','#7a8b73','#909e89']][w.index];
 for(let i=0;i<Math.round(S*S/2600);i++){let x=r()*S,y=r()*S,rr=20+r()*85;g.globalAlpha=.20+r()*.22;let grd=g.createRadialGradient(x,y,0,x,y,rr);let col=palette[i%palette.length];grd.addColorStop(0,rgba(col,1));grd.addColorStop(1,rgba(col,0));g.fillStyle=grd;g.fillRect(x-rr,y-rr,rr*2,rr*2)}
 g.globalAlpha=1;
 // Soft broad variations and ambient occlusion are baked once, not rendered as real-time shadows.
 for(let i=0;i<Math.round(S*S/19000);i++){let x=r()*S,y=r()*S,rr=28+r()*55;g.save();g.translate(x,y);g.rotate(r()*6.28);let gr=g.createRadialGradient(0,0,0,0,0,rr);gr.addColorStop(0,w.index===3?'rgba(236,247,244,.46)':w.index===2?'rgba(163,176,181,.22)':'rgba(215,220,166,.42)');gr.addColorStop(1,'rgba(220,224,183,0)');g.scale(1,.55);g.fillStyle=gr;g.fillRect(-rr,-rr,rr*2,rr*2);g.restore()}
 // Painterly garden districts: connected masses of foliage, never a uniform empty lawn.
 const routes=w.paths.concat(w.cross),landmarks=w.bases.concat(w.camps,w.bosses);
 function organic(x,y,rx,ry,angle,c){g.save();g.translate(x,y);g.rotate(angle);g.beginPath();for(let j=0;j<18;j++){let a=j*Math.PI/9,n=1+.12*Math.sin(j*2.4+x*.027)+.05*Math.cos(j*4.2+y*.02);let px=Math.cos(a)*rx*n,py=Math.sin(a)*ry*n;j?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fillStyle=c;g.fill();g.restore()}
 for(let z of w.rocks){let k=Math.abs(Math.round(z.x+z.y)),R=z.r;let colors=w.index===3?['#b1c7c3','#8ea8a5','#d5e2d5']:w.index===2?['#707d80','#4e5a60','#8e9897']:['#698752','#91a969','#b1bd82'];
  organic(z.x,z.y,R*2.5,R*1.85,k*.62,colors[1]);organic(z.x+R*.12,z.y+R*.15,R*1.9,R*1.35,k*.62,colors[0]);organic(z.x-R*.24,z.y-R*.21,R*1.35,R*.85,k*.62,colors[2]);
  if(w.index===2){g.save();g.translate(z.x,z.y);g.rotate(k*.618);g.fillStyle='#333e44';g.fillRect(-R*1.2,-R*1.04,R*2.4,R*2.08);g.strokeStyle='#8a989a';g.lineWidth=1.6;g.strokeRect(-R*1.08,-R*.92,R*2.16,R*1.84);for(let side of [-1,1])for(let i=0;i<5;i++){g.fillStyle='#bc9757';g.fillRect(-R*.9+i*R*.36,side*R*.96-1, R*.16,2)}g.restore()}else if(k%5===2||k%5===3){g.save();g.translate(z.x,z.y);g.rotate(k%4*Math.PI/2);g.fillStyle='#b4ad91';g.fillRect(-R*1.06,-R*.91,R*2.12,R*1.82);g.fillStyle='#e0d2b5';g.fillRect(-R*.99,-R*.84,R*1.98,R*1.68);g.strokeStyle='#b6a992';g.lineWidth=1;for(let j=-2;j<=2;j++){g.beginPath();g.moveTo(j*R*.38,-R*.84);g.lineTo(j*R*.38,R*.84);g.stroke()}g.restore()}
  for(let j=0;j<(w.index===2?0:34);j++){let t=r()*Math.PI*2,d=(.7+r()*1.35)*R,x=z.x+Math.cos(t)*d,y=z.y+Math.sin(t)*d;if(routes.some(l=>distPath({x,y},l)<(w.paths.includes(l)?83:45)))continue;let rr=2+r()*5;organic(x,y,rr*1.6,rr*.6,t,j%9===0?'#d9a7b3':j%3===0?'#b9c688':'#658a56')}
 }
 // Decorative narrow water-like channels are painted into the landscaping only, so no invisible walls.
 for(let j=0;j<Math.round(S/150);j++){let x=(.13+r()*.74)*S,y=(.13+r()*.74)*S,rx=36+r()*38,ry=20+r()*18;let p={x,y};if(routes.some(l=>distPath(p,l)<rx+90)||landmarks.some(z=>Math.hypot(x-z.x,y-z.y)<rx+120)||w.rocks.some(z=>Math.hypot(x-z.x,y-z.y)<rx+z.r+15)||w.bush.some(z=>Math.hypot(x-z.x,y-z.y)<rx+z.r+15))continue;c.lcWater.push({x,y,rx,ry,angle:.4});organic(x,y,rx+5,ry+5,.4,'#b4b596');organic(x,y,rx,ry,.4,w.index===3?'#9bc3c9':w.index===2?'#b88652':'#7ba99b');g.save();g.globalAlpha=.36;for(let n=0;n<6;n++){let dy=(n-2.5)*4;g.strokeStyle='#dce9c9';g.lineWidth=1.4;g.beginPath();g.moveTo(x-rx*.45,y+dy);g.quadraticCurveTo(x,y+dy-2,x+rx*.42,y+dy);g.stroke()}g.restore()}
 // Winding garden footpaths and connected ornamental streams, outside combat lanes.
 if(w.index===0){for(let z of c.lcWater){let ps=[{x:z.x-z.rx*.8,y:z.y-z.ry*.4},{x:z.x-z.rx*.45,y:z.y-z.ry*.9},{x:z.x+z.rx*.2,y:z.y-z.ry*.95},{x:z.x+z.rx*.85,y:z.y-z.ry*.3}];stroke(g,ps,8,'#87946d');stroke(g,ps,5,'#d2c19b');g.save();g.translate(z.x,z.y);g.rotate(.4);g.fillStyle='#71533c';g.fillRect(-5,-z.ry-5,10,z.ry*2+10);for(let y=-z.ry-4;y<z.ry+4;y+=4){g.fillStyle='#c5a275';g.fillRect(-5,y,10,3)}g.restore()}}
 // Painted shrub beds are part of the real walkable world, not decorative collision circles.
 for(let z of w.bush){let gr=g.createRadialGradient(z.x,z.y,0,z.x,z.y,z.r*1.16);let coverColors=[['#688b53','#8ca36a'],['#455e69','#718b92'],['#3c484d','#758385'],['#b9d2da','#e1eeee'],['#577761','#829c75']][w.index];gr.addColorStop(0,coverColors[0]);gr.addColorStop(.7,coverColors[1]);gr.addColorStop(1,rgba(coverColors[1],0));g.fillStyle=gr;g.fillRect(z.x-z.r*1.2,z.y-z.r*1.2,z.r*2.4,z.r*2.4)}
 // World-space surface detailing, baked at load rather than drawn every frame.
 for(let i=0;i<Math.round(S*S/11000);i++){let x=r()*S,y=r()*S,rr=12+r()*28;if(routes.some(p=>distPath({x,y},p)<rr+82)||landmarks.some(z=>Math.hypot(x-z.x,y-z.y)<rr+95))continue;g.save();g.translate(x,y);g.rotate(r()*Math.PI*2);
 if(w.index===3){g.strokeStyle='rgba(62,113,143,.28)';g.lineWidth=1.1;g.beginPath();g.moveTo(-rr,0);g.lineTo(-rr*.3,-rr*.2);g.lineTo(rr*.2,rr*.14);g.lineTo(rr,0);g.moveTo(rr*.2,rr*.14);g.lineTo(rr*.45,rr*.65);g.stroke();g.strokeStyle='rgba(240,252,255,.65)';g.beginPath();g.moveTo(-rr,1.5);g.lineTo(-rr*.3,-rr*.2+1.5);g.lineTo(rr*.2,rr*.14+1.5);g.stroke()}
 else if(w.index===2||w.index===1){g.fillStyle=w.index===2?'rgba(53,46,37,.23)':'rgba(21,42,54,.22)';g.fillRect(-rr,-rr*.35,rr*2,rr*.7);g.strokeStyle=w.index===2?'#b2a07c':'#779da7';g.lineWidth=.8;g.strokeRect(-rr,-rr*.35,rr*2,rr*.7);for(let j=-2;j<=2;j++){g.fillStyle='#313d40';g.fillRect(j*rr*.33,-rr*.25,2,rr*.5)}}
 else{for(let j=0;j<9;j++){let a=r()*6.28,d=r()*rr;g.fillStyle=j%3===0&&w.index===0?'rgba(231,160,185,.72)':'rgba(47,91,54,.30)';g.beginPath();g.ellipse(Math.cos(a)*d,Math.sin(a)*d,2+r()*2,1.2,a,0,Math.PI*2);g.fill()}}
 g.restore()}
 // All main lanes are traced from the same simulation coordinates, with soft curbs and ivory stone.
 for(let p of w.cross){stroke(g,p,88,w.index===2?'#38454c':'#8fa680');stroke(g,p,78,w.index===2?'#7f898b':'#cbcdb3');stroke(g,p,67,w.index===2?'#58666b':'#b5b8a4')}
 for(let p of w.paths){let cc=w.index===2?['#35434a','#617177','#a4aeac','#343e43','#68767a','#556268']:['#607d58','#9c9a78','#c6b79b','#e0cda7','#bfb49a','#b8b29e'];[180,170,158,150,142,134].forEach((ww,i)=>stroke(g,p,ww,cc[i]))}
 // Stone joints are painted in world-space, staggered and subtle. Keep them away from foliage.
 const all=w.paths.concat(w.cross);
 for(let p of all){let major=w.paths.includes(p),width=major?126:62;
  for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1)continue;let ang=Math.atan2(dy,dx);
   g.save();g.translate(a.x,a.y);g.rotate(ang);g.beginPath();g.rect(0,-width/2,len,width);g.clip();
   let step=w.index===1?65:w.index===2?56:49,rows=Math.ceil(width/22);for(let row=0;row<rows;row++){let y=-width/2+row*22;for(let x=-step+(row%2)*step*.5;x<len;x+=step){let c=([['#c9c0ac','#b9b09c','#d0c8b5','#c4b9a4','#b8b29f'],['#83929c','#778994','#97a5ac','#8797a0','#9ba8ad'],['#68767a','#5b696e','#778388','#627076','#727e80'],['#d4e1e2','#c2d5da','#dce9e8','#b7cdd4','#d1dfe3'],['#a5ab99','#949e90','#b4b6a5','#a4a89a','#9aa79b']][w.index])[Math.floor(r()*5)];g.fillStyle=c;g.fillRect(x+.6,y+.6,step-1.2,20.8);g.strokeStyle='rgba(129,119,100,.39)';g.lineWidth=.85;g.strokeRect(x+.6,y+.6,step-1.2,20.8);if(w.index===2){g.fillStyle='#343f45';for(let u of [3,step-5])for(let v of [3,17])g.fillRect(x+u,y+v,1.5,1.5);g.strokeStyle='rgba(177,190,191,.28)';g.strokeRect(x+2,y+2,step-4,18)}else if(r()<.28){g.strokeStyle='rgba(76,81,65,.32)';g.beginPath();g.moveTo(x+6,y+5);g.lineTo(x+11,y+9);g.lineTo(x+15,y+8);g.stroke()}}}
   g.strokeStyle=['#b39b75','#52bfce','#d0a158','#a3d9ed','#7fae9a'][w.index];g.lineWidth=w.index===1||w.index===2?3:2;for(let y of [-width/2+3,width/2-3]){g.beginPath();g.moveTo(0,y);g.lineTo(len,y);g.stroke()}g.restore();
  }
 }
 // Rounded paved plazas visually connect the lanes, and match the actual bases and camps.
 for(let z of w.bases.concat(w.camps,w.bosses)){let rr=z.kind==='base'?96:z.kind==='camp'?53:92;g.beginPath();g.arc(z.x,z.y,rr+6,0,Math.PI*2);g.fillStyle='#b6bba4';g.fill();g.beginPath();g.arc(z.x,z.y,rr,0,Math.PI*2);g.fillStyle='#bcb9a5';g.fill();for(let j=0;j<3;j++){g.beginPath();g.arc(z.x,z.y,rr-7-j*7,0,Math.PI*2);g.lineWidth=1;g.strokeStyle='#c5bba6';g.stroke()}for(let j=0;j<8;j++){let ang=j*Math.PI/4;g.beginPath();g.moveTo(z.x+Math.cos(ang)*rr*.55,z.y+Math.sin(ang)*rr*.55);g.lineTo(z.x+Math.cos(ang)*(rr-7),z.y+Math.sin(ang)*(rr-7));g.stroke()}}
 // Ground contact tint for fixed obstacles and cover, plus architectural accents.
 function contact(x,y,rx,ry,opacity){g.save();g.translate(x,y);g.scale(1,ry/rx);let gr=g.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,'rgba(49,67,56,'+opacity+')');gr.addColorStop(.55,'rgba(58,77,58,'+(opacity*.7)+')');gr.addColorStop(1,'rgba(58,77,58,0)');g.fillStyle=gr;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore()}
 for(let z of w.rocks)contact(z.x+z.r*.16,z.y+z.r*.15,z.r*1.25,z.r*.82,.28);
 for(let z of w.bush)contact(z.x,z.y,z.r*1.02,z.r*.87,.20);
 for(let z of w.bases.concat(w.camps,w.bosses)){let rr=z.kind==='base'?96:z.kind==='camp'?53:92;g.save();g.translate(z.x,z.y);g.strokeStyle='rgba(157,130,85,.53)';g.lineWidth=2;for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);g.beginPath();g.moveTo(rr-10,-5);g.lineTo(rr-17,0);g.lineTo(rr-10,5);g.stroke();g.restore()}g.restore()}
 // A quiet, repeating botanical border makes lanes legible without busy geometry.
 for(let p of w.paths){for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<1)continue;for(let d=18;d<L-18;d+=24){for(let sign of [-1,1]){let off=86+r()*11,x=a.x+dx*d/L-dy/L*off*sign,y=a.y+dy*d/L+dx/L*off*sign;if(x<0||y<0||x>S||y>S||all.some(l=>distPath({x,y},l)<(w.paths.includes(l)?78:39)))continue;g.fillStyle=w.index===2?'rgba(150,162,164,.24)':r()<.14?'rgba(213,142,172,.46)':'rgba(102,143,77,.35)';g.beginPath();g.ellipse(x,y,2.2+r()*3,1.4+r()*1.8,r()*6.28,0,Math.PI*2);g.fill()}}}}
 // Sparse flowers and moss at the edges, not in combat lanes.
 for(let i=0;i<Math.round(S*S/2300);i++){let x=r()*S,y=r()*S,p={x,y};if(all.some(l=>distPath(p,l)<(w.paths.includes(l)?79:43)))continue;let rr=1+r()*2.5;g.fillStyle=w.index===2?i%7===0?'#967d64':'#8c999b':i%7===0?'#d6b9c6':i%4===0?'#d3d1a8':'#769965';g.globalAlpha=.28+r()*.23;g.beginPath();g.ellipse(x,y,rr*1.7,rr,.4,0,Math.PI*2);g.fill()}
 // Baked directional shadows and pavement wear: once per map, not per rendered frame.
 g.globalAlpha=1;
 for(let z of w.rocks){let rr=z.r,dx=rr*.85,dy=rr*.64;g.save();g.translate(z.x+dx,z.y+dy);g.rotate(.62);g.scale(1,.48);let sh=g.createRadialGradient(0,0,rr*.18,0,0,rr*2.15);sh.addColorStop(0,'rgba(26,43,45,.34)');sh.addColorStop(.65,'rgba(35,49,49,.18)');sh.addColorStop(1,'rgba(35,49,49,0)');g.fillStyle=sh;g.fillRect(-rr*2.2,-rr*2.2,rr*4.4,rr*4.4);g.restore()}
 for(let z of w.bush)contact(z.x+z.r*.26,z.y+z.r*.22,z.r*1.15,z.r*.72,.23);
 for(let i=0;i<Math.round(S*S/220);i++){let x=r()*S,y=r()*S;g.fillStyle=i%3===0?'rgba(242,235,207,.10)':'rgba(48,56,47,.085)';g.fillRect(x,y,.55+r()*1.6,.45+r()*1.4)}
 // Ink and pigment details in world units, baked once. No marks across combat lanes.
 g.globalAlpha=1;g.lineCap='round';
 for(let i=0;i<Math.round(S*S/3200);i++){let x=r()*S,y=r()*S,p={x,y};if(routes.some(l=>distPath(p,l)<(w.paths.includes(l)?82:44))||landmarks.some(z=>Math.hypot(x-z.x,y-z.y)<65))continue;let len=3+r()*9,ang=r()*6.28;g.save();g.translate(x,y);g.rotate(ang);g.strokeStyle=w.index===3?'rgba(47,78,103,.22)':w.index===2?'rgba(37,43,49,.30)':'rgba(64,55,57,.22)';g.lineWidth=.7;g.beginPath();g.moveTo(-len*.4,0);g.quadraticCurveTo(0,-len*.24,len*.5,0);g.stroke();g.strokeStyle=w.index===0?'rgba(245,219,193,.45)':'rgba(223,230,226,.35)';g.beginPath();g.moveTo(-len*.35,1.2);g.lineTo(len*.24,1.8);g.stroke();g.restore()}
 g.globalAlpha=1;if(w.index===1&&neo!=='off')paintNeoCrossing(g,w,neo);return c;
}
