// Experimental terrain detail from verified Poly Haven CC0 maps, not a new map.
module.exports=async function applySakuraMaterial({forest,stone}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,m=s.getMaterialByName('moss / limestone'), tex=m?.diffuseTexture;
 if(!m||!tex?.getContext||modernWorld?.index!==0)throw Error('Missing real Sakura terrain atlas');
 const start=performance.now(),g=tex.getContext(),W=g.canvas.width,H=g.canvas.height,S=modernWorld.size;
 const a=g.getImageData(0,0,W,H),original=new ImageData(new Uint8ClampedArray(a.data),W,H);
 async function pixels(url){const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,256,256);return ctx.getImageData(0,0,256,256).data;}
 const [f,st]=await Promise.all([pixels(forest),pixels(stone)]);
 // Existing world coordinates author the material transition. Use broad feathered edges,
 // preserve every original road/junction/courtyard color and do not touch water.
 const mask=document.createElement('canvas');mask.width=W;mask.height=H;
 const q=mask.getContext('2d',{alpha:false});q.scale(W/S,H/S);q.fillStyle='#000';q.fillRect(0,0,S,S);
 q.lineCap='round';q.lineJoin='round';
 function line(ps,width,color){if(!ps?.length)return;q.beginPath();for(let i=0;i<ps.length;i++)i?q.lineTo(ps[i].x,ps[i].y):q.moveTo(ps[i].x,ps[i].y);q.lineWidth=width;q.strokeStyle=color;q.stroke();}
 for(const ps of modernWorld.paths)for(const [width,color] of [[130,'#380000'],[116,'#950000'],[102,'#ff0000']])line(ps,width,color);
 for(const ps of modernWorld.cross)for(const [width,color] of [[53,'#300000'],[40,'#660000'],[27,'#9e0000']])line(ps,width,color);
 for(const z of [...modernWorld.bases,...modernWorld.towers]){const r=z.kind==='base'?106:41;q.fillStyle='#fa0000';q.beginPath();q.arc(z.x,z.y,r,0,Math.PI*2);q.fill()}
 const river=window.riverLayout(modernWorld),rs=Array.from({length:181},(_,i)=>river.stream(S*i/180));
 for(const [width,color] of [[116,'#000050'],[99,'#0000a0'],[85,'#0000ff']])line(rs,width,color);
 const msk=q.getImageData(0,0,W,H).data;
 const height=new Float32Array(W*H),roughness=new Float32Array(W*H);
 const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const idx=(u,v)=>(((Math.floor(v)&255)*256+(Math.floor(u)&255))*4);
 const sample=(data,x,y,scale,channel)=>{
  // blend two differently rotated actual material samples; avoids obvious periodic repetition
  const u=x*256/scale,v=y*256/scale,k=idx(u,v),l=idx((u*.71-v*.70)*.69+137,(u*.70+v*.71)*.69+71);
  const p=.5+.35*Math.sin(x*.009+y*.015)*Math.cos(y*.012-x*.01);
  return lerp(data[k+channel],data[l+channel],p);
 };
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,k=i*4,wx=x*S/W,wy=y*S/H,water=msk[k+2]/255,stoneMix=msk[k]/255;
  const fade=1-water;
  const h=lerp(sample(f,wx,wy,112,1),sample(st,wx,wy,78,1),stoneMix);
  const v=lerp(sample(f,wx,wy,112,0),sample(st,wx,wy,78,0),stoneMix);
  const rough=lerp(sample(f,wx,wy,112,2),sample(st,wx,wy,78,2),stoneMix)/255;
  height[i]=(h-128)/128*fade;
  roughness[i]=rough;
  const factor=1+((v-128)/128)*(.24-.12*stoneMix)*fade;
  for(let c=0;c<3;c++)a.data[k+c]=clamp(Math.round(a.data[k+c]*factor),0,255);
 }
 // Reuse original atlas allocation; only one new normal map, no new meshes/draw list.
 const normalSize=Math.min(1024,W,H);const normal=new B.DynamicTexture('engine2-cc0-sakura-relief',{width:normalSize,height:normalSize},s,true,B.Texture.TRILINEAR_SAMPLINGMODE);
 const ng=normal.getContext(),tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;const tg=tmp.getContext('2d');const ni=tg.createImageData(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,k=i*4,x0=Math.max(0,x-1),x1=Math.min(W-1,x+1),y0=Math.max(0,y-1),y1=Math.min(H-1,y+1);
  const strength=.9+.6*roughness[i],dx=(height[x1+y*W]-height[x0+y*W])*strength,dy=(height[x+y1*W]-height[x+y0*W])*strength,n=Math.hypot(dx,dy,1);
  ni.data[k]=128-127*dx/n;ni.data[k+1]=128-127*dy/n;ni.data[k+2]=128+127/n;ni.data[k+3]=255;
 }
 tg.putImageData(ni,0,0);ng.imageSmoothingEnabled=true;ng.drawImage(tmp,0,0,normalSize,normalSize);tmp.width=tmp.height=1;normal.update(false);normal.gammaSpace=false;normal.wrapU=normal.wrapV=B.Texture.CLAMP_ADDRESSMODE;normal.anisotropicFilteringLevel=4;normal.level=.45;
 const old=m.bumpTexture;m.bumpTexture=normal;g.putImageData(a,0,0);tex.update(false);m.markDirty();
 window.engine2Material={restore(){m.bumpTexture=old;g.putImageData(original,0,0);tex.update(false);m.markDirty();normal.dispose()}};
 return {material:m.name,dimensions:[W,H],sourceTiles:2,normalDimensions:[normalSize,normalSize],bakeMs:performance.now()-start,extraTexture:1,verticesChanged:0};
};

