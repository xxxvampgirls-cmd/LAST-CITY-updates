// LAST CITY original conservative pre-filter for existing world visible loop.
// Build once after batch layout finalization. Exact old per-instance checks
// and ghost/LOD logic remain authoritative. Input items must remain immutable.
export function makeVisibilityCells(items,{cellSize=360,minItems=64}={}){
 if(!Array.isArray(items)||!Number.isFinite(cellSize)||cellSize<=0)throw Error('invalid input');
 if(items.length<minItems||items.some(a=>![a.x,a.y,a.r,a.height].every(Number.isFinite)||a.r<0||a.height<0))return null;
 const grid=new Map();
 for(let i=0;i<items.length;i++){
  const a=items[i],key=Math.floor(a.x/cellSize)+','+Math.floor(a.y/cellSize);
  let b=grid.get(key);if(!b)grid.set(key,b={x0:a.x,x1:a.x,y0:a.y,y1:a.y,m:0,h:0,words:new Map()});
  b.x0=Math.min(b.x0,a.x);b.x1=Math.max(b.x1,a.x);b.y0=Math.min(b.y0,a.y);b.y1=Math.max(b.y1,a.y);
  b.m=Math.max(b.m,Math.max(a.r*1.6,62)+58);b.h=Math.max(b.h,a.height);
  const w=i>>>5;b.words.set(w,(b.words.get(w)||0)|(1<<(i&31)));
 }
 const cells=[...grid.values()].map(b=>({...b,x:(b.x0+b.x1)*.5,y:(b.y0+b.y1)*.5,rx:(b.x1-b.x0)*.5,ry:(b.y1-b.y0)*.5,words:[...b.words]})),mask=new Uint32Array(Math.ceil(items.length/32));
 function candidates(v){
  const {cx,cy,width,height,ca,sa,s,c}=v;
  if(![cx,cy,width,height,ca,sa,s,c].every(Number.isFinite)||width<0||height<0||c<0)return null;
  mask.fill(0);let tested=0,kept=0;
  for(const b of cells){
   tested++;const x=b.x-cx,y=b.y-cy;
   const p=Math.abs(x*ca+y*sa)-Math.abs(ca)*b.rx-Math.abs(sa)*b.ry;
   const q=(Math.abs(x*sa-y*ca)-Math.abs(sa)*b.rx-Math.abs(ca)*b.ry)*Math.abs(s);
   // Rounding allowance includes the large coordinates in difference/projection.
   const eps=1e-8*(1+Math.abs(x)+Math.abs(y)+b.rx+b.ry+width+height+b.m+b.h)*(1+Math.abs(ca)+Math.abs(sa)+Math.abs(s)+Math.abs(c));
   if(p>width*.5+b.m+eps||q>height*.57+b.m+b.h*c+eps)continue;
   kept++;for(const [w,bits] of b.words)mask[w]|=bits;
  }
  const out=[];
  for(let w=0;w<mask.length;w++){let bits=mask[w];while(bits){const bit=bits&-bits,index=w*32+31-Math.clz32(bit);out.push(items[index]);bits=(bits^bit)>>>0;}}
  return {items:out,tested,kept};
 }
 return {candidates,cells:cells.length,count:items.length};
}
