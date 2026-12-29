// Pure deterministic terrain blend: runs in a worker, never in the render loop.
export function bakeGroundPixels({rgba,W,H,S,periods,tiles,strength=.82,chroma=0}){
 if(!(rgba instanceof Uint8ClampedArray)||!Number.isInteger(W)||!Number.isInteger(H)||W<1||H<1||W>4096||H>4096||rgba.length!==W*H*4||!Number.isFinite(S)||S<=0||!Array.isArray(periods)||periods.length!==6||!Array.isArray(tiles)||tiles.length!==6||periods.some((n,i)=>!Number.isInteger(n)||n<1||n>512||tiles[i]?.length!==n*n*3)||!Number.isFinite(strength)||strength<0||strength>1||!Number.isFinite(chroma)||chroma<0||chroma>1)throw new Error('Invalid nature ground buffer');
 const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
 const xx=periods.map(step=>Int32Array.from({length:W},(_,i)=>Math.floor(i/step)%2?step-1-i%step:i%step));
 const yy=periods.map(step=>Int32Array.from({length:H},(_,i)=>(Math.floor(i/step)%2?step-1-i%step:i%step)*step));
 const wavesX=Float32Array.from({length:W},(_,i)=>Math.sin(i*S/W*.037)),wavesY=Float32Array.from({length:H},(_,i)=>Math.sin(i*S/H*.031));
 const rgb=rgba;
 for(let y=0;y<H;y++){
  for(let x=0;x<W;x++){
   const j=(y*W+x)*4,r=rgb[j]/255,g=rgb[j+1]/255,b=rgb[j+2]/255,l=.2126*r+.7152*g+.0722*b;
   const grass=smooth(-.025,.075,g-r),wet=smooth(.005,.085,b-r),stone=1-smooth(.045,.18,Math.max(r,g,b)-Math.min(r,g,b));
   const pattern=.5+.5*wavesX[x]*wavesY[y],moss=smooth(.27,.77,pattern)*.80,gravel=smooth(.63,.94,pattern)*.25*(1-stone);
   const weight=strength*(1-.83*wet),off0=(yy[0][y]+xx[0][x])*3,off1=(yy[1][y]+xx[1][x])*3,off2=(yy[2][y]+xx[2][x])*3,off3=(yy[3][y]+xx[3][x])*3,off4=(yy[4][y]+xx[4][x])*3,off5=(yy[5][y]+xx[5][x])*3;
   let m0=0,m1=0,m2=0;
   for(let c=0;c<3;c++){
    const plant=tiles[0][off0+c]*(1-moss)+tiles[1][off1+c]*moss;
    let land=tiles[2][off2+c]*(1-stone)+tiles[3][off3+c]*stone;
    if(wet>.10){const blend=smooth(.10,.8,wet);land=land*(1-blend)+tiles[4][off4+c]*blend}
    else land=land*(1-gravel)+tiles[5][off5+c]*gravel;
    const lit=l*(land*(1-grass)+plant*grass);
    if(chroma===0)rgb[j+c]=Math.round(rgb[j+c]*(1-weight)+255*lit*weight);
    else {const mat=land*(1-grass)+plant*grass;if(c===0)m0=mat;else if(c===1)m1=mat;else m2=mat}
   }
   if(chroma>0){
    const gain=.2126*m0+.7152*m1+.0722*m2;
    const preserve=chroma,legacy=1-preserve;
    rgb[j]=Math.round(255*(r*(1-weight)+weight*(l*m0*legacy+r*gain*preserve)));
    rgb[j+1]=Math.round(255*(g*(1-weight)+weight*(l*m1*legacy+g*gain*preserve)));
    rgb[j+2]=Math.round(255*(b*(1-weight)+weight*(l*m2*legacy+b*gain*preserve)));
   }
  }
 }
 return rgb;
}
