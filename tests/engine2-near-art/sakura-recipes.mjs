// Original LAST CITY scenery recipes. Coordinates in Classic XY, output Babylon XZ.
// Build once per precinct, never in the render loop.
export const sakura = Object.freeze({
  stone:0x98968a, shade:0x62696b, moss:0x849554, roof:0x435461,
  trim:0xa65439, paper:0xffda91, leaf:0x648647, bloom:0xf3b1bd
});
const tau=2*Math.PI;
function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Periodic value noise. Neutral RGB modulation keeps the kit's vertex palette.
export function grain(seed, size=64){
  if(!Number.isInteger(seed)||![32,64,128].includes(size)) throw Error('grain inputs');
  const out=new Uint8Array(size*size*4), rand=random(seed);
  const fields=[4,8,16,32].map(n=>{
    const grid=Array.from({length:n*n},rand);
    const at=(x,y)=>grid[x%n+n*(y%n)];
    const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
    return (u,v)=>{
      const x=Math.floor(u*=n),y=Math.floor(v*=n);
      return mix(mix(at(x,y),at(x+1,y),u-x),mix(at(x,y+1),at(x+1,y+1),u-x),v-y);
    };
  });
  for(let i=0;i<size*size;i++){
    const v=fields.reduce((s,f,k)=>s+[28,15,9,12][k]*f(i%size/size,Math.floor(i/size)/size),191);
    out.set([v,v,v,255],i*4);
  }
  return out;
}

export function precinct({sites, height, allow, hero=48, seed=44, palette=sakura, budget=2200}){
  if(!(hero>0&&Number.isFinite(hero))||!Number.isInteger(seed)||!Number.isInteger(budget)||
     budget<1||typeof allow!=='function'||typeof height!=='function') throw Error('invalid recipe');
  for(const k of Object.keys(sakura)) if(!Number.isInteger(palette[k])||palette[k]<0||palette[k]>0xffffff) throw Error(k);
  const positions=[],indices=[],colors=[],uvs=[],accepted=[],rejected=[];
  const mesh={positions,indices,colors,uvs}, C=palette, ids=new Set();
  const ground=(x,z)=>{
    const y=height(x,z);
    if(!Number.isFinite(y)) throw Error('terrain');
    return y;
  };
  for(const {id,x,y:z,angle=0,kind,scale=1} of sites){
    if(!Number.isInteger(id)||ids.has(id)||![x,z,angle,scale].every(Number.isFinite)||scale<=0||
       !['toro','grove','step'].includes(kind)) throw Error('site');
    ids.add(id);
    const H=hero*scale, r=H*({toro:.28,grove:.63,step:.38}[kind]);
    const reject=reason=>rejected.push({id,reason});
    if(!allow(x,z,r,kind)||accepted.some(s=>{
      const dx=x-s.x,dz=z-s.y;
      if(Math.hypot(dx,dz)>=r+s.r)return false;
      if(kind!=='step'||s.kind!=='step')return true;
      // Separating axes for rotated paving stones. Keep a narrow visible joint.
      return ![angle,s.angle].some(a=>[a,a+Math.PI/2].some(axis=>{
        const extent=(t,h)=>h*(.325*Math.abs(Math.cos(t-axis))+.15*Math.abs(Math.sin(t-axis)));
        return Math.abs(dx*Math.cos(axis)+dz*Math.sin(axis))>extent(angle,H)+extent(s.angle,s.H);
      }));
    })){
      reject('footprint'); continue;
    }
    const samples=[ground(x,z)];
    for(let j=0;j<8;j++)samples.push(ground(x+r*Math.cos(j*tau/8),z+r*Math.sin(j*tau/8)));
    const low=Math.min(...samples), high=Math.max(...samples);
    if(high-low>H*(kind==='grove'?.32:kind==='step'?.18:.14)){
      reject('slope'); continue;
    }
    const rand=random(seed^Math.imul(id,0x9e3779b1)), cs=Math.cos(angle),sn=Math.sin(angle);
    const world=(a,b)=>[x+H*(a*cs-b*sn),z+H*(a*sn+b*cs)];
    const point=(a,b,h)=>{const [u,v]=world(a,b);return [u,h,v]};
    const start=Object.values(mesh).map(a=>a.length);
    function face(points,color,shade=1){
      const base=positions.length/3;
      const [a,b,c]=points;
      const d=b.map((v,i)=>v-a[i]),e=c.map((v,i)=>v-a[i]);
      const n=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]].map(Math.abs);
      const axis=n.indexOf(Math.max(...n));
      for(const p of points){
        positions.push(...p);
        colors.push(...[16,8,0].map(s=>((color>>s)&255)*shade/255),1);
        uvs.push((p[axis===0?2:0]-(axis===0?z:x))/H*3,(p[axis===1?2:1]-(axis===1?z:high))/H*3);
      }
      for(let i=2;i<points.length;i++)indices.push(base,base+i-1,base+i);
    }
    // Counterclockwise viewed from above, right-handed normals as in classic-world.
    function band(a,b,color,shade=1){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        face([a[i],a[j],b[j],b[i]],color,shade);
      }
    }
    if(kind==='toro'){
      // Square stone lantern. Lift corners of the eaves, inset paper between posts.
      const ring=(w,h,lift=0,u=0,v=0)=>Array.from({length:8},(_,i)=>{
        const a=Math.cos(i*tau/8),b=-Math.sin(i*tau/8),k=w/Math.max(Math.abs(a),Math.abs(b));
        return point(u+k*a,v+k*b,high+H*(h+(i%2)*lift));
      });
      let prev=ring(.148,(low-high)/H-.035);
      for(const [w,h,color,lift] of [
        [.148,.046,C.shade],[.127,.064,C.stone],[.093,.064,C.moss],[.068,.11,C.stone],
        [.052,.35,C.stone],[.122,.39,C.shade],[.122,.416,C.stone],[.085,.416,C.trim],
        [.085,.608,C.paper],[.18,.62,C.roof,.046],[.18,.648,C.roof,.046],
        [.111,.68,C.roof,.012],[.045,.767,C.roof],[.036,.79,C.trim],[.012,.84,C.stone]
      ]){
        const next=ring(w,h,lift);
        band(prev,next,color);prev=next;
      }
      face(prev,C.stone);
      for(const u of [-.085,.085])for(const v of [-.085,.085])
        band(ring(.013,.416,0,u,v),ring(.013,.617,0,u,v),C.trim);
    }else if(kind==='step'){
      const corners=[[-.28,-.14],[-.32,-.10],[-.32,.11],[-.27,.145],[.27,.145],[.32,.09],[.32,-.09],[.26,-.14]];
      const ring=(k,h)=>corners.map(([a,b])=>{
        const [u,v]=world(a*k,b*k);
        return [u,ground(u,v)+h*H,v];
      });
      const mid=ring(1,.009),top=ring(.96,.019);
      band(ring(1,-.03),mid,C.shade);band(mid,top,C.stone);face(top,C.stone,.92+.08*rand());
    }else{
      // Correlated strata and satellites, rooted individually on uneven terrain.
      for(const [u,v,w,h] of [[-.09,0,.235,.33],[.217,.09,.15,.186],[.09,-.184,.105,.108]]){
        const base=ground(...world(u,v));
        const radii=Array.from({length:7},()=>.79+.21*rand());
        const ring=(k,t)=>radii.map((q,i)=>{
          const a=-i*tau/7;
          return point(u+w*(q*k*Math.cos(a)-.23*t),v+w*q*k*Math.sin(a)*.78,base+H*h*(t+.12*Math.cos(a)));
        });
        const skirt=ring(1,0),shoulder=ring(.85,.69),top=ring(.56,1);
        band(ring(.92,-.7),skirt,C.shade);band(skirt,shoulder,C.stone,.86);
        band(shoulder,top,C.stone);face(top,C.moss);
      }
      for(let j=0;j<9;j++){
        const a=(j<6?1.2:4.25)+rand()*1.28,u=.34*Math.cos(a),v=.32*Math.sin(a);
        const base=ground(...world(u,v))-.014*H;
        for(let k=0;k<5;k++){
          const b=k*tau/5+rand()*.4,dx=Math.cos(b),dz=Math.sin(b);
          const tip=point(u+dx*.086,v+dz*.086,base+H*(.066+.118*rand()));
          const blade=[point(u-.026*dz,v+.026*dx,base),point(u+.026*dz,v-.026*dx,base),tip];
          const color=k===0&&j%3===0?C.bloom:k%2?C.leaf:C.moss;
          face(blade,color);face(blade.reverse(),color);
        }
      }
    }
    if(indices.length/3>budget){
      Object.values(mesh).forEach((a,i)=>a.length=start[i]);
      reject('budget');continue;
    }
    accepted.push({id,x,y:z,r,kind,H,angle,first:start[1],count:indices.length-start[1]});
  }
  return {mesh,accepted,rejected,texture:grain(seed)};
}

export function vertexData(B,recipe){
  const data=Object.assign(new B.VertexData(),recipe.mesh);
  data.normals=[];
  B.VertexData.ComputeNormals(data.positions,data.indices,data.normals,{useRightHandedSystem:true});
  return data;
}

// Connect successive entrances in Classic XY. Only the caller supplies legal zones.
export function approach(anchors,hero=48){
  if(!Number.isFinite(hero)||hero<=0)throw Error('hero');
  const sites=[];
  for(let i=1;i<anchors.length;i++){
    const a=anchors[i-1],b=anchors[i],dx=b.x-a.x,dz=b.y-a.y,L=Math.hypot(dx,dz);
    if(!Number.isFinite(L)||L>100*hero)throw Error('segment');
    if(L<hero)continue;
    const angle=Math.atan2(-dx,dz),n=Math.floor(L/(.36*hero)),id=1000*i;
    function add(j,kind,t,side,scale){
      sites.push({id:id+j,kind,angle,scale,x:a.x+t*dx+side*hero*dz/L,y:a.y+t*dz-side*hero*dx/L});
    }
    add(1,'toro',.24,.69,1);
    add(2,'grove',.61,-.92,.81);
    add(3,'grove',.83,.76,.56);
    for(let k=0;k<n;k++)add(10+k,'step',(k+.5)/n,0,.98);
  }
  return sites;
}
