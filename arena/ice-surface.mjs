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
export function paintIceSurface(w,c){const S=w.size,k=c.width/S,g=c.getContext('2d'),r=rng(80031),N=360,small=document.createElement('canvas');small.width=small.height=N;const sg=small.getContext('2d'),data=sg.createImageData(N,N),G=data.data;const seg=w.paths.concat(w.cross).flatMap((ps,i)=>ps.slice(1).map((b,j)=>[ps[j],b,i<3?68:31]));
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i*S/(N-1),y=j*S/(N-1),dx=(w.ice.land(x+8,y)-w.ice.land(x-8,y))/16,dy=(w.ice.land(x,y+8)-w.ice.land(x,y-8))/16,slope=Math.hypot(dx,dy),v=fbm(x/135,y/135),grain=fbm(x/18,y/18),band=noise(x/36,y/70);let road=0;for(const [a,b,rr] of seg){if(x<Math.min(a.x,b.x)-rr-24||x>Math.max(a.x,b.x)+rr+24||y<Math.min(a.y,b.y)-rr-24||y>Math.max(a.y,b.y)+rr+24)continue;road=Math.max(road,1-smooth((pointSegment(x,y,a,b)-rr*.57+12*(v-.5))/(rr*.45+11)))}
 let rock=smooth((slope-.16+(v-.5)*.17)/.44);const dark=smooth((.40-v)/.30);let snow=[194+22*v+17*grain-12*dark,208+20*v+13*grain-11*dark,214+18*v+12*grain-10*dark],stone=[91+55*v+17*band,105+49*v+14*band,113+41*v+15*band],mud=[154+31*v+13*grain,154+29*v+12*grain,150+26*v+11*grain];const p=(j*N+i)*4;for(let q=0;q<3;q++)G[p+q]=snow[q]*(1-rock)*(1-road)+stone[q]*rock*(1-road)+mud[q]*road;G[p+3]=255;}
 sg.putImageData(data,0,0);g.drawImage(small,0,0,c.width,c.height);g.scale(k,k);g.lineJoin='round';g.lineCap='round';
 // Packed snow and dirt vary along each path: smaller tracks, scuffed stone, and snow tongues at the edges.
 for(const [a,b,rr] of seg){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy),c=dx/L,s=dy/L,ang=Math.atan2(dy,dx);if(!L)continue;
   for(let t=0;t<L;t+=4+r()*7){let x=a.x+c*t,y=a.y+s*t,v=(r()-.5)*rr*1.35;shape(g,x-s*v,y+c*v,2.5+r()*7,.9+r()*3,ang+(r()-.5)*.7,r()<.35?'rgba(237,243,242,.38)':'rgba(94,104,109,.21)',t)}
   for(const sign of [-1,1])for(let t=8;t<L;t+=14+r()*25){let v=sign*(rr*.56+r()*rr*.36),x=a.x+c*t-s*v,y=a.y+s*t+c*v;shape(g,x,y,10+r()*23,3+r()*11,ang+(r()-.5)*.35,'rgba(235,242,243,.70)',t*.1);if(r()<.4)shape(g,x-s*sign*7,y+c*sign*7,3+r()*7,2+r()*4,ang,'rgba(122,135,141,.33)',t)}
 }
 // Rock fragments and etched snow crust, deliberately sparse inside safe combat routes.
 for(let i=0;i<17000;i++){let x=r()*S,y=r()*S,v=fbm(x/74,y/74);if(r()>v*v)continue;let rr=.5+r()*2.2;g.fillStyle=r()<.55?'rgba(255,255,255,.52)':'rgba(101,122,133,.24)';g.fillRect(x,y,rr,rr*.6)}
 for(const z of w.rocks){let a=r()*6.28;shape(g,z.x,z.y,z.r*1.5,z.r*.85,a,'rgba(84,107,120,.29)',z.x);for(let n=0;n<9;n++){let t=r()*6.28,d=z.r*(.6+r()*.65);shape(g,z.x+Math.cos(t)*d,z.y+Math.sin(t)*d,2+r()*6,2+r()*3,t,'rgba(135,151,151,.36)',n)}}
 for(const z of w.bush){shape(g,z.x,z.y,z.r*1.12,z.r*.93,.2,'rgba(238,245,245,.75)',z.x);shape(g,z.x+z.r*.1,z.y+z.r*.17,z.r*.95,z.r*.66,.2,'rgba(174,194,205,.29)',z.y)}
 // Deliberately weathered terraces, flat and continuous with existing navigation surfaces.
 for(const z of [...w.bases,...w.camps,...w.bosses]){const rr=z.kind==='base'?115:z.kind==='camp'?53:94;g.save();g.translate(z.x,z.y);g.beginPath();g.arc(0,0,rr,0,Math.PI*2);g.clip();g.fillStyle='#8c9597';g.fillRect(-rr,-rr,2*rr,2*rr);for(let ny=-rr;ny<rr;ny+=15){let shift=Math.round(ny/15)%2*11;for(let nx=-rr-25+shift;nx<rr+22;nx+=22){shape(g,nx+11,ny+7,10+r()*1.2,6.8,0,r()<.35?'#b0b8b8':'#a0abad',nx+ny);if(r()<.34)shape(g,nx+3,ny+3,3+r()*8,3+r()*3,.4,'rgba(224,235,237,.73)',ny)}}for(let n=0;n<2;n++){g.strokeStyle=n?'#d5e1e3':'#71858b';g.lineWidth=n?1.5:3;g.beginPath();g.arc(0,0,rr-4-n*4,0,Math.PI*2);g.stroke()}g.restore();}
 // Deep gorge: irregular mineral bands drawn in the same coordinate frame as the actual height cut.
 for(const b of w.ice.bridges){g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.s,b.c));g.scale(b.cutLength,b.cutWidth);const gr=g.createRadialGradient(0,0,.05,0,0,1.06);gr.addColorStop(0,'#263d4e');gr.addColorStop(.44,'#435966');gr.addColorStop(.70,'#657b83');gr.addColorStop(.86,'#a1b4b9');gr.addColorStop(1,'rgba(218,232,234,0)');g.fillStyle=gr;g.fillRect(-1.1,-1.1,2.2,2.2);
  for(let j=0;j<95;j++){let v=-.94+r()*1.88,u=Math.sqrt(Math.max(0,1-v*v))*(.56+r()*.41)*(j%2?1:-1),dx=(j%2?-1:1)*(.06+r()*.16);g.strokeStyle=j%4===0?'rgba(218,231,231,.25)':'rgba(34,55,66,.21)';g.lineWidth=.005+r()*.004;g.beginPath();g.moveTo(u,v);g.lineTo(u+dx*.5,v+(r()-.5)*.035);g.lineTo(u+dx,v+.01+r()*.05);g.stroke()}
  g.restore()}
 // Clearly recognisable semitranslucent icy puddles with pale edges; exact visual boundaries equal iceAt ellipses.
 for(const p of w.ice.icePatches){g.save();g.translate(p.x,p.y);g.rotate(p.angle);const border=()=>{g.beginPath();for(let j=0;j<64;j++){let a=j*Math.PI/32,e=w.ice.iceEdge(p,a),x=Math.cos(a)*e*p.rx,y=Math.sin(a)*e*p.ry;j?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()};border();g.clip();const gr=g.createLinearGradient(-p.rx,-p.ry,p.rx,p.ry);gr.addColorStop(0,'#c9e3e5');gr.addColorStop(.36,'#83afbf');gr.addColorStop(.64,'#a8cbd1');gr.addColorStop(1,'#d1e5e7');g.fillStyle=gr;g.fillRect(-p.rx*1.2,-p.ry*1.2,2.4*p.rx,2.4*p.ry);for(let t=0;t<18;t++){let x=(r()-.5)*p.rx*1.9,y=(r()-.5)*p.ry*1.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+10+r()*14,y-8+r()*3);g.lineTo(x+14+r()*19,y-10+r()*8);g.strokeStyle=t%2?'rgba(230,250,251,.76)':'rgba(67,114,140,.64)';g.lineWidth=.8;g.stroke();if(t%3===0){g.beginPath();g.moveTo(x+12,y-7);g.lineTo(x+6,y-15);g.stroke()}}g.strokeStyle='rgba(237,250,251,.48)';g.lineWidth=3;g.setLineDash([8,3,14,5]);border();g.stroke();g.setLineDash([]);g.restore();}
 c.lcWater=[];return c;
}
