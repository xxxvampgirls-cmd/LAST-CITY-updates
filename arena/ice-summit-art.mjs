// Original scenic-only summit shell and cloud sea. No gameplay or collision geometry.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const wrap=(a,n)=>((a%n)+n)%n;
function hash(x,y){let h=Math.imul(x+97,374761393)^Math.imul(y+213,668265263);h=Math.imul(h^(h>>>13),1274126177);return(h>>>0)/4294967295}
function noise(u,v,n){let x=wrap(u,1)*n,y=wrap(v,1)*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j),h=(x,y)=>hash(wrap(x,n),wrap(y,n));return ((1-a)*h(i,j)+a*h(i+1,j))*(1-b)+((1-a)*h(i,j+1)+a*h(i+1,j+1))*b;}
function cloudField(u,v){const a=(noise(u,v,5)-.5)*.10,b=(noise(u+.31,v+.12,7)-.5)*.12;
 u+=a;v+=b;return .46*noise(u,v,8)+.27*noise(u,v,16)+.16*noise(u,v,32)+.075*noise(u,v,64)+.035*noise(u,v,128);}
export function cloudPixel(u,v){
 u=wrap(u,1);v=wrap(v,1);
 const f=cloudField(u,v),lit=cloudField(u-.007,v-.010),dark=cloudField(u+.007,v+.010);
 const mass=smooth((f-.23)/.41),edge=Math.max(0,lit-dark)*1.7;
 const brightness=clamp(.16+mass*.82+edge-.10*(1-mass));
 return [Math.round(108+147*brightness),Math.round(145+110*brightness),Math.round(179+76*brightness)];
}
export const CLOUD_HEIGHT=-280;
export function summitCliffs(S,land){
 const positions=[],uvs=[],indices=[],colors=[],steps=Math.ceil(S/38),ringSize=steps*4,rows=6;
 const offsets=[0,18,61,119,235,380],height=[0,-18,-74,-125,-238,-345];
 const col=[[.84,.91,.95],[.72,.79,.84],[.55,.65,.72],[.37,.49,.60],[.49,.62,.73],[.74,.80,.88]];
 for(let j=0;j<rows;j++)for(let i=0;i<ringSize;i++){
  const side=Math.floor(i/steps),t=(i%steps)/steps*S,corner=i%steps===0;
  const x=side===0?t:side===1?S:side===2?S-t:0,z=side===0?0:side===1?t:side===2?S:S-t;
  let nx=[0,1,0,-1][side],nz=[-1,0,1,0][side];if(corner){nx+= [0,1,0,-1][(side+3)%4];nz+=[-1,0,1,0][(side+3)%4];nx*=Math.SQRT1_2;nz*=Math.SQRT1_2;}
  const a=i/ringSize*2*Math.PI,q=.77+.14*Math.sin(a*19+j*.61)+.075*Math.cos(a*37-j*.8)+.10*Math.sin(a*13);
  const d=offsets[j]*q,top=land(x,z),y=j===0?top:j===1?top+height[j]+4*Math.sin(a*37):j===2?top*.45+height[j]+14*Math.sin(a*29):height[j]+(j===3?25:12)*Math.sin(a*23+j);
  positions.push(x+nx*d,y,z+nz*d);uvs.push(i*.30,j*.65+(j===0?0:Math.sin(a*13)*.13));
  const variation=j===0?1:.83+.22*(.5+.5*Math.sin(a*57+j*2.1));
  colors.push(...col[j].map(c=>c*variation),1);
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<ringSize;i++){const a=j*ringSize+i,b=j*ringSize+(i+1)%ringSize,c=a+ringSize,d=b+ringSize;indices.push(a,c,b,b,c,d);}
 return {positions,uvs,colors,indices,ringSize,rows};
}
