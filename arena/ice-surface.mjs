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
export function paintIceSurface(w,c){const S=w.size,k=c.width/S,g=c.getContext('2d'),r=rng(80031),N=480,small=document.createElement('canvas');small.width=small.height=N;const sg=small.getContext('2d'),data=sg.createImageData(N,N),G=data.data;const seg=w.paths.concat(w.cross).flatMap((ps,i)=>ps.slice(1).map((b,j)=>[ps[j],b,i<3?68:31]));
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*S/(N-1),y=j*S/(N-1),dx=(w.ice.land(x+8,y)-w.ice.land(x-8,y))/16,dy=(w.ice.land(x,y+8)-w.ice.land(x,y-8))/16,slope=Math.hypot(dx,dy),v=fbm(x/135,y/135),grain=fbm(x/18,y/18),band=noise(x/36,y/70);let road=0;for(const [a,b,rr] of seg){if(x<Math.min(a.x,b.x)-rr-24||x>Math.max(a.x,b.x)+rr+24||y<Math.min(a.y,b.y)-rr-24||y>Math.max(a.y,b.y)+rr+24)continue;road=Math.max(road,1-smooth((pointSegment(x,y,a,b)-rr*.57+12*(v-.5))/(rr*.45+11)))}
 let rock=smooth((slope-.13+(v-.5)*.25)/.39);const dark=smooth((.46-v)/.30),strata=noise(x/25+y/105,y/19),frost=noise(x/10,y/10);let snow=[185+36*v+21*grain-20*dark,201+29*v+19*grain-16*dark,213+24*v+15*grain-11*dark],stone=[77+69*v+24*band+13*strata,92+62*v+22*band+12*strata,106+51*v+18*band+10*strata],mud=[139+38*v+18*grain+7*frost,143+34*v+17*grain+6*frost,140+30*v+15*grain+6*frost];const p=(j*N+i)*4;for(let q=0;q<3;q++)G[p+q]=snow[q]*(1-rock)*(1-road)+stone[q]*rock*(1-road)+mud[q]*road;G[p+3]=255;}
 sg.putImageData(data,0,0);g.drawImage(small,0,0,c.width,c.height);g.scale(k,k);g.lineJoin='round';g.lineCap='round';
 // Packed snow and dirt vary along each path: smaller tracks, scuffed stone, and snow tongues at the edges.
 for(const [a,b,rr] of seg){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy),c=dx/L,s=dy/L,ang=Math.atan2(dy,dx);if(!L)continue;
   for(let t=0;t<L;t+=4+r()*7){let x=a.x+c*t,y=a.y+s*t,v=(r()-.5)*rr*1.35;shape(g,x-s*v,y+c*v,2.5+r()*7,.9+r()*3,ang+(r()-.5)*.7,r()<.35?'rgba(237,243,242,.38)':'rgba(94,104,109,.21)',t)}
   for(const sign of [-1,1])for(let t=8;t<L;t+=14+r()*25){let v=sign*(rr*.56+r()*rr*.36),x=a.x+c*t-s*v,y=a.y+s*t+c*v;shape(g,x,y,10+r()*23,3+r()*11,ang+(r()-.5)*.35,'rgba(235,242,243,.70)',t*.1);if(r()<.4)shape(g,x-s*sign*7,y+c*sign*7,3+r()*7,2+r()*4,ang,'rgba(122,135,141,.33)',t)}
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
 for(const z of w.bush){shape(g,z.x,z.y,z.r*1.12,z.r*.93,.2,'rgba(238,245,245,.75)',z.x);shape(g,z.x+z.r*.1,z.y+z.r*.17,z.r*.95,z.r*.66,.2,'rgba(174,194,205,.29)',z.y)}
 // Terraced mountain shoulders: actual height slopes lead into each camp. On cave sites, two worn entry paths.
 for(const p of w.ice.plateaus){let z=w.camps.concat(w.bosses).find(q=>Math.hypot(q.x-p.x,q.y-p.y)<.1),rr=p.r;g.save();g.translate(p.x,p.y);for(let k=0;k<3;k++){g.beginPath();g.arc(0,0,rr+12+k*17,0,Math.PI*2);g.strokeStyle=['rgba(117,134,140,.22)','rgba(240,246,246,.7)','rgba(128,148,156,.16)'][k];g.lineWidth=4+k*2;g.setLineDash([27,6,14,16]);g.stroke()}g.setLineDash([]);g.restore();const cave=w.ice.grottoes.find(q=>Math.hypot(q.x-p.x,q.y-p.y)<.1);if(!cave)continue;g.save();g.translate(p.x,p.y);g.rotate(cave.angle);for(const sign of [-1,1]){g.strokeStyle='#b3bfc0';g.lineWidth=35;g.beginPath();g.moveTo(sign*45,0);g.lineTo(sign*(rr+68),0);g.stroke();for(let d=48;d<rr+62;d+=14){g.strokeStyle='rgba(100,119,125,.40)';g.lineWidth=2.1;g.beginPath();g.moveTo(sign*d,-16);g.lineTo(sign*d,16);g.stroke()}}g.restore()}
 // Frost garden beds remain inside labelled collision sites and connect to the real base plazas.
 for(const b of w.bases){g.save();g.translate(b.x,b.y);g.beginPath();g.arc(0,0,146,0,Math.PI*2);g.strokeStyle='rgba(132,148,152,.46)';g.lineWidth=22;g.stroke();for(let j=0;j<39;j++){let a=j*Math.PI*2/39,x=Math.cos(a)*145,y=Math.sin(a)*145;shape(g,x,y,9,9,a,'#b9c7ca',j)}g.restore()}
 for(const z of w.ice.gardens){shape(g,z.x,z.y,z.r*1.4,z.r*1.18,.54,'rgba(150,168,174,.5)',z.x);shape(g,z.x,z.y,z.r*1.17,z.r*.86,.54,'rgba(242,247,247,.8)',z.y)}
 // Deliberately weathered terraces, flat and continuous with existing navigation surfaces.
 for(const z of [...w.bases,...w.camps,...w.bosses]){if(w.ice.grottoes.some(q=>Math.hypot(q.x-z.x,q.y-z.y)<.1))continue;const rr=z.kind==='base'?115:z.kind==='camp'?53:94;g.save();g.translate(z.x,z.y);g.beginPath();g.arc(0,0,rr,0,Math.PI*2);g.clip();g.fillStyle='#8c9597';g.fillRect(-rr,-rr,2*rr,2*rr);for(let ny=-rr;ny<rr;ny+=15){let shift=Math.round(ny/15)%2*11;for(let nx=-rr-25+shift;nx<rr+22;nx+=22){shape(g,nx+11,ny+7,10+r()*1.2,6.8,0,r()<.35?'#b0b8b8':'#a0abad',nx+ny);if(r()<.34)shape(g,nx+3,ny+3,3+r()*8,3+r()*3,.4,'rgba(224,235,237,.73)',ny)}}for(let n=0;n<2;n++){g.strokeStyle=n?'#d5e1e3':'#71858b';g.lineWidth=n?1.5:3;g.beginPath();g.arc(0,0,rr-4-n*4,0,Math.PI*2);g.stroke()}g.restore();}
 // Deep gorge: irregular mineral bands drawn in the same coordinate frame as the actual height cut.
 for(const b of w.ice.bridges){g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.s,b.c));g.scale(b.cutLength,b.cutWidth);const gr=g.createRadialGradient(0,0,.05,0,0,1.06);gr.addColorStop(0,'#263d4e');gr.addColorStop(.44,'#435966');gr.addColorStop(.70,'#657b83');gr.addColorStop(.86,'#a1b4b9');gr.addColorStop(1,'rgba(218,232,234,0)');g.fillStyle=gr;g.fillRect(-1.1,-1.1,2.2,2.2);
  for(let j=0;j<95;j++){let v=-.94+r()*1.88,u=Math.sqrt(Math.max(0,1-v*v))*(.56+r()*.41)*(j%2?1:-1),dx=(j%2?-1:1)*(.06+r()*.16);g.strokeStyle=j%4===0?'rgba(218,231,231,.25)':'rgba(34,55,66,.21)';g.lineWidth=.005+r()*.004;g.beginPath();g.moveTo(u,v);g.lineTo(u+dx*.5,v+(r()-.5)*.035);g.lineTo(u+dx,v+.01+r()*.05);g.stroke()}
  g.restore()}
 // Clearly recognisable semitranslucent icy puddles with pale edges; exact visual boundaries equal iceAt ellipses.
 for(const p of w.ice.icePatches){g.save();g.translate(p.x,p.y);g.rotate(p.angle);const border=()=>{g.beginPath();for(let j=0;j<64;j++){let a=j*Math.PI/32,e=w.ice.iceEdge(p,a),x=Math.cos(a)*e*p.rx,y=Math.sin(a)*e*p.ry;j?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()};border();g.clip();const gr=g.createLinearGradient(-p.rx,-p.ry,p.rx,p.ry);gr.addColorStop(0,'#c9e3e5');gr.addColorStop(.36,'#83afbf');gr.addColorStop(.64,'#a8cbd1');gr.addColorStop(1,'#d1e5e7');g.fillStyle=gr;g.fillRect(-p.rx*1.2,-p.ry*1.2,2.4*p.rx,2.4*p.ry);for(let t=0;t<18;t++){let x=(r()-.5)*p.rx*1.9,y=(r()-.5)*p.ry*1.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+10+r()*14,y-8+r()*3);g.lineTo(x+14+r()*19,y-10+r()*8);g.strokeStyle=t%2?'rgba(230,250,251,.76)':'rgba(67,114,140,.64)';g.lineWidth=.8;g.stroke();if(t%3===0){g.beginPath();g.moveTo(x+12,y-7);g.lineTo(x+6,y-15);g.stroke()}}g.strokeStyle='rgba(237,250,251,.48)';g.lineWidth=3;g.setLineDash([8,3,14,5]);border();g.stroke();g.setLineDash([]);g.restore();}
 c.lcWater=[];return c;
}
