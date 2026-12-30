// CPU contact sheets from the exported GLBs. Node 22+. No scene mutation.
import fs from 'node:fs';
import {inflateSync,deflateSync,crc32} from 'node:zlib';
import {join} from 'node:path';
import {valley} from './sakura-architecture.test.mjs';
const [out,world,hero]=process.argv.slice(3);
const read=f=>fs.readFileSync(f);
const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
function chunk(t,v){const b=Buffer.concat([Buffer.from(t),v]);return Buffer.concat([word(v.length),b,word(crc32(b))])}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cache=new Map();
function load(file){
  if(cache.has(file))return cache.get(file);
  const b=read(file),end=20+b.readUInt32LE(12),doc=JSON.parse(b.toString('utf8',20,end));
  const data=i=>{const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array})[a.componentType];
    return new T(b.buffer,b.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC2:2,VEC4:4})[a.type])};
  let tex;
  if(doc.asset.generator==='LAST CITY garden recipes'){
    const png=b.subarray(end+8+doc.bufferViews[5].byteOffset);
    tex=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
  }
  let low=Infinity,high=-Infinity;
  const meshes=doc.meshes.flatMap(m=>m.primitives.map(p=>{
    const a=p.attributes,points=[],rgb=[],uv=[],pos=data(a.POSITION),c=a.COLOR_0!=null?data(a.COLOR_0):null;
    const base=doc.materials[p.material].pbrMetallicRoughness.baseColorFactor||[[.11,.06,.036],[.5,.028,.016],[.036,.062,.12]][p.material]||[.32,.16,.08];
    const coords=tex?data(a.TEXCOORD_0):null;
    for(let i=0;i<pos.length/3;i++){
      const v=Array.from(pos.subarray(i*3,i*3+3));
      points.push(v);low=Math.min(low,v[1]);high=Math.max(high,v[1]);
      rgb.push([0,1,2].map(k=>255*Math.pow(c?c[i*(tex?4:3)+k]:base[k],.46)));
      if(tex)uv.push([coords[2*i]*512,coords[2*i+1]*512]);
    }
    return {points,rgb,uv,tex,ix:data(p.indices)};
  }));
  const model={meshes,low,high};cache.set(file,model);return model;
}
const crossing=process.argv[6]==='--crossings';
const W=crossing?1920:1800,H=1120,S=2048;
const models=crossing?JSON.parse(read(join(out,'result.json'))).rows.flatMap((r,i)=>
  r.levels.map(level=>({...level,x:level.bridge.x,z:level.bridge.y,kind:'bridge-'+i+'-L'+level.lod}))):
  JSON.parse(read(join(out,'manifest.json')));
for(const item of models){
  const {x,z,bay,bays,rows,kind}=item,temple=kind==='temple';
  const width=crossing?590:temple?525:390,D=rows*bay/2,entry=bays%2?0:-bay/2;
  const center=crossing?[0,44,0]:[0,temple?111:65,0],view=crossing?unit([.42,.72,1]):unit([kind==='ruin'?-.46:.48,.34,1]),sun=unit([-.61,1,.65]);
  const ground=(a,b)=>valley.height(a+x,b+z);
  let seed=4242;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const groups=[];
  function place(file,px=0,pz=0,h=0,angle=0){
    const model=load(file),k=h?h/(model.high-model.low):1,cs=Math.cos(angle),sn=Math.sin(angle);
    const y=h?ground(px,pz)-model.low*k:0;
    for(const m of model.meshes)groups.push({...m,points:m.points.map(([a,t,b])=>h?
      [px+k*(a*cs-b*sn),y+t*k,pz+k*(b*cs+a*sn)]:[a-x,t,b-z])});
  }
  place(join(out,item.file));
  if(crossing){
  place(hero,0,0,48,Math.PI+.6);

  const terrain={points:[],rgb:[],ix:[]};
  for(let j=0;j<=80;j++)for(let i=0;i<=80;i++){
    const a=(i-40)*10,b=(j-40)*10,h=valley.land(x+a,z+b);
    terrain.points.push([a,Math.max(-.6,h),b]);
    terrain.rgb.push((h<-.6?[72,152,167]:[147,163,99]).map(c=>c*(.96+.05*rand())));
    const n=i+j*81;if(i&&j)terrain.ix.push(n-82,n-1,n-81,n,n-81,n-1);
  }
  groups.push(terrain);

  }else{
  place(hero,entry+45,D+52,48,Math.PI+.44);
  const prop=(name,...args)=>place(join(world,name+'.glb'),...args);
  for(let i=0;i<21;i++){
    const a=(rand()-.5)*1150,b=-D-116-rand()*290;
    prop(i%3?'Trees/Pine1':'Trees/Sakura1',a,b,125+rand()*165,rand()*6);
  }
  for(const s of [-1,1]){
    prop('Trees/Sakura1',s*(width*.57),-D*.22,temple?228:169,s);
    for(let i=0;i<8;i++)prop(i%3?'Flora/Bush1':'Stone/Crag1',s*(bays*bay/2+34+rand()*75),D*(rand()*1.45-1),12+rand()*25,i);
  }
  for(let i=0;i<75;i++){
    const a=(rand()-.5)*width*1.5,b=D+12+rand()*183;
    if(Math.abs(a-entry)<53)continue;
    prop(i%5?'Flora/Grass1':'Flora/Flower1',a,b,5+rand()*11,i);
  }
  const terrain={points:[],rgb:[],ix:[]};
  for(let j=0;j<=100;j++)for(let i=0;i<=140;i++){
    const a=(i-70)*10,b=(j-61)*10,t=ground(a,b);
    terrain.points.push([a,t,b]);
    const road=Math.abs(a-entry-10*Math.sin((b-D)/68))<29+rand()*7&&b>D;
    terrain.rgb.push((road?[214,187,146]:[138,162,92]).map(c=>c*(.89+.09*Math.sin(a*.02+b*.011)+.12*rand())));
    const n=i+j*141;
    if(i&&j)terrain.ix.push(n-142,n-1,n-141,n,n-141,n-1);
  }
  groups.push(terrain);
  }
  const shadow=new Float32Array(S*S).fill(-1e6),depth=new Float32Array(W*H).fill(-1e6);
  const pixels=Buffer.alloc((3*W+1)*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)pixels.set([157+68*j/H,192+42*j/H,209+12*j/H],j*(3*W+1)+1+i*3);
  function basis(v,w,h,k){
    const right=unit(cross([0,1,0],v)),up=cross(v,right);
    return p=>{const q=sub(p,center);return [w/2+k*dot(q,right),h/2-k*dot(q,up),dot(q,v)]};
  }
  const light=basis(sun,S,S,S/(width*1.8)),camera=basis(view,W,H,W/width);
  for(const pass of [0,1]){
    const w=pass?W:S,h=pass?H:S,buffer=pass?depth:shadow;
    for(const {points,rgb,ix,tex,uv} of groups){
      const ls=points.map(light),p=pass?points.map(camera):ls;
      for(let i=0;i<ix.length;i+=3){
        const a=ix[i],b=ix[i+1],c=ix[i+2];
        const [x0,y0,z0]=p[a],[x1,y1,z1]=p[b],[x2,y2,z2]=p[c];
        const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),maxX=Math.min(w-1,Math.max(x0,x1,x2));
        const minY=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),maxY=Math.min(h-1,Math.max(y0,y1,y2));
        if(minX>maxX||minY>maxY)continue;
        const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
        if(!det)continue;
        const normal=pass?unit(cross(sub(points[b],points[a]),sub(points[c],points[a]))):sun;
        const nl=Math.max(0,dot(normal,sun)),sky=.68+.13*normal[1];
        for(let j=minY;j<=maxY;j++)for(let k=minX;k<=maxX;k++){
          const u=((k-x0)*(y2-y0)-(j-y0)*(x2-x0))/det,v=((j-y0)*(x1-x0)-(k-x0)*(y1-y0))/det,t=1-u-v;
          if(u<0||v<0||t<0)continue;
          const zc=t*z0+u*z1+v*z2,id=j*w+k;
          if(zc<=buffer[id])continue;
          buffer[id]=zc;if(!pass)continue;
          const sx=Math.round(t*ls[a][0]+u*ls[b][0]+v*ls[c][0]),sy=Math.round(t*ls[a][1]+u*ls[b][1]+v*ls[c][1]),sz=t*ls[a][2]+u*ls[b][2]+v*ls[c][2];
          let lit=1;
          for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(shadow[(sy+dy)*S+sx+dx]>sz+.85)lit-=1/9;
          const fog=Math.min(.85,Math.max(0,(-zc-90)/510));
          const ti=tex?1+4*Math.floor(t*uv[a][0]+u*uv[b][0]+v*uv[c][0])+2049*Math.floor(t*uv[a][1]+u*uv[b][1]+v*uv[c][1]):0;
          for(let q=0;q<3;q++){
            const col=(rgb[a][q]*t+rgb[b][q]*u+rgb[c][q]*v)*(tex?tex[ti+q]/255:1);
            const value=col*(sky*(.92+.06*q)+(.69-.09*q)*lit*nl);
            pixels[j*(3*W+1)+1+3*k+q]=Math.min(255,value*(1-fog)+(193+q*10)*fog);
          }
        }
      }
    }
  }
  const size=W/2,raw=Buffer.alloc((3*size+1)*H/2);
  for(let j=0;j<H/2;j++)for(let i=0;i<size;i++)for(let q=0;q<3;q++){
    const p=2*j*(3*W+1)+1+i*6+q;
    raw[j*(3*size+1)+1+i*3+q]=(pixels[p]+pixels[p+3]+pixels[p+3*W+1]+pixels[p+3*W+4])/4;
  }
  fs.writeFileSync(join(out,kind+'.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([word(size),word(H/2),Buffer.of(8,2,0,0,0)])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
