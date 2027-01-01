// One central crossing only. Actual bed height and existing geometry are
// authoritative. Static vertex metadata, no extra render target/simulation.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=x=>{x=clamp(x);return x*x*(3-2*x)};
export function buildFocalField(positions,v,bridge,rocks=[]){
 const f=new Float32Array(positions.length/3*4);
 for(let i=0;i<positions.length;i+=3){
  const [x,h,z]=positions.slice(i,i+3),t=(x+z-bridge.x-bridge.y)*.5;
  const depth=clamp((h-v.land(x,z))/11.5),mask=sm((310-Math.abs(t))/130);
  let bend=0,contact=0;
  for(const a of rocks){const dx=x-a.x,dz=z-a.y,dist=Math.hypot(dx,dz),r=a.r||8,q=sm((r*2.5+12-dist)/(r*1.3+12));if(!q)continue;bend+=q*Math.sign(dx-dz)*.35;contact=Math.max(contact,q)}
  f.set([depth,mask,clamp(bend,-1,1),contact],i/3*4)
 }
 return f
}
export function woodDeckArt(g,b){
 if(g.positions.length!==2728*3)throw Error('unexpected bridge visual topology');
 const colors=Array.from(g.colors),uvs=Array.from({length:g.positions.length/3},()=>[.994,.006]).flat();
 const p=g.positions;
 for(let j=0;j<16;j++){
  const shade=.92+.10*Math.sin(j*1.51)+.06*Math.sin(j*3.2),t=[.63*shade,.43*shade,.26*shade];
  // Twelve quads of the original tiled deck per row; recolor lateral
  // seams to wood to read as continuous planks spanning the deck.
  for(let k=0;k<12;k++){
   const color=k%3===0?t.map(c=>c*.45):t;
   for(let n=0;n<4;n++){const i=j*88+k*4+n;
    for(let c=0;c<3;c++)colors[i*4+c]=color[c];
    const dx=p[i*3]-b.x,dz=p[i*3+2]-b.y,l=dx*b.c+dz*b.s,r=dx*b.s-dz*b.c;
    // White trim atlas wood slot (top-right) with grain across boards;
    // same UV throughout each plank, shift slightly by row.
    const u=clamp((r+36)/72),vv=clamp((l-(-84+j*10.5))/10.5);
    uvs[i*2]=.512+(.02+.94*u)*.476;uvs[i*2+1]=1-(.012+(j%5*.16+vv*.12+.05)*.476);
   }
  }
 }
 return {...g,colors,uvs};
}
export function reedSilhouette(data,cx,cz){
 // Same 16/12/8/6 triangle sail geometry and original UV/alpha foliage.
 // Compression about original centroid yields upright narrow grass/reed shape.
 const p=Array.from(data.positions),n=Array.from(data.normals);
 for(let i=0;i<p.length;i+=3){p[i]=cx+(p[i]-cx)*.46;p[i+2]=cz+(p[i+2]-cz)*.46;
  const a=n[i]/.46,b=n[i+1],c=n[i+2]/.46,d=Math.hypot(a,b,c)||1;n[i]=a/d;n[i+1]=b/d;n[i+2]=c/d;
 }
 return {...data,positions:p,normals:n};
}
// Local bridge-to-bank join. Ground-only baked marks; existing path/bridge
// course, width and collision remain untouched.
export function paintFocalBridgeGround(canvas,v,b,atlas){
 const g=canvas.getContext('2d'),S=v.S,start=performance.now();g.save();g.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);g.translate(b.x,b.y);
 // World crossing frame: l along bridge, r across deck.
 g.transform(b.c,b.s,b.s,-b.c,0,0);let count=0;
 for(const s of [-1,1]){
  g.save();g.translate(s*104,0);g.scale(27,43);
  const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'#b3a07b73');grad.addColorStop(.62,'#9e946243');grad.addColorStop(1,'#8b8d6200');g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const l=s*(88+row*10.2),r=-25+col*16.4+.9*Math.sin(row*2+col),seed=row*17+col*7+(s+1)*13;
   const a=3.8+.5*Math.sin(seed),w=6.9+.8*Math.cos(seed*2);
   g.save();g.translate(l,r);g.rotate(.035*Math.sin(seed*3));
   g.beginPath();g.moveTo(-a,-w+1.5);g.lineTo(a-.65,-w);g.lineTo(a+.2,w-1);g.lineTo(-a+.5,w);g.closePath();g.save();g.clip();
   g.globalAlpha=.88;g.drawImage(atlas,780+(seed%7)*13,16+(seed%11)*11,68,75,-a,-w,2*a,2*w);g.globalAlpha=1;
   const edge=g.createLinearGradient(-a,-w,a,w);edge.addColorStop(0,'#fff1c42b');edge.addColorStop(1,'#5b58433b');g.fillStyle=edge;g.fillRect(-a,-w,2*a,2*w);g.restore();g.restore();count++;
  }
 }
 g.restore();return {stones:count,ms:performance.now()-start};
}
