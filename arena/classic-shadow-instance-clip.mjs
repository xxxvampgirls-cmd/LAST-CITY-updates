import {createSeparatedThinGeometry,syncSeparatedThinGeometry} from './separate-thin-geometry.mjs';
// Sakura perspective / WebGL only, selected by renderer. Preserve original
// shadow geometry and main instance buffers; compact only light-clipped copies.
const CAST=/^classic \/ (sakura|maple|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|lantern)$/;
export function outsideShadowClip(light,b,a,margin=30,k=0){
 if(!light||!a||light[3]||light[7]||light[11]||light[15]!==1)return false;
 const cx=b.cx*a[k]+b.cy*a[k+4]+b.cz*a[k+8]+a[k+12],
 cy=b.cx*a[k+1]+b.cy*a[k+5]+b.cz*a[k+9]+a[k+13],
 cz=b.cx*a[k+2]+b.cy*a[k+6]+b.cz*a[k+10]+a[k+14];
 const ex=b.ex*Math.abs(a[k])+b.ey*Math.abs(a[k+4])+b.ez*Math.abs(a[k+8])+margin,
 ey=b.ex*Math.abs(a[k+1])+b.ey*Math.abs(a[k+5])+b.ez*Math.abs(a[k+9])+margin,
 ez=b.ex*Math.abs(a[k+2])+b.ey*Math.abs(a[k+6])+b.ez*Math.abs(a[k+10])+margin;
 if(!Number.isFinite(cx+cy+cz+ex+ey+ez))return false;
 for(let i=0;i<2;i++){const x=light[i],y=light[i+4],z=light[i+8],c=cx*x+cy*y+cz*z+light[i+12],r=ex*Math.abs(x)+ey*Math.abs(y)+ez*Math.abs(z);if(!Number.isFinite(c+r))return false;if(Math.abs(c)>1+r)return true;}
 return false;
}
function bounds(B,m){const p=m.getVerticesData(B.VertexBuffer.PositionKind);if(!p?.length)return null;let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;for(let k=0;k<p.length;k+=3){x0=Math.min(x0,p[k]);x1=Math.max(x1,p[k]);y0=Math.min(y0,p[k+1]);y1=Math.max(y1,p[k+1]);z0=Math.min(z0,p[k+2]);z1=Math.max(z1,p[k+2])}if(!Number.isFinite(x0+x1+y0+y1+z0+z1))return null;return{cx:(x0+x1)/2,cy:(y0+y1)/2,cz:(z0+z1)/2,ex:(x1-x0)/2,ey:(y1-y0)/2,ez:(z1-z0)/2}}
export function createShadowInstanceClip(B,scene,{margin=30}={}){
 const entries=new Map();let active=false,sourceCount=0,keptCount=0,removedTriangles=0,selected=0;
 function prepare(sources){if(scene.isDisposed)return;for(const m of sources){if(!CAST.test(m?.name||'')||entries.has(m)||m.isDisposed?.()||!m.geometry||m.skeleton||!m.getWorldMatrix?.().isIdentity?.())continue;const data=m._thinInstanceDataStorage?.matrixData,b=bounds(B,m);if(!data?.length||data.length%16||!b)continue;let p;try{p=new B.Mesh('classic shadow clip / '+m.name,scene);const link=createSeparatedThinGeometry(B,m,p);if(!link){p.dispose(false,false);continue;}p.material=m.material;p.layerMask=0;p.isPickable=false;p.receiveShadows=false;p.alwaysSelectAsActiveMesh=true;p.freezeWorldMatrix();const buffer=new Float32Array(data.length);p.thinInstanceSetBuffer('matrix',buffer,16,false);p.thinInstanceCount=0;entries.set(m,{p,b,buffer,geometry:m.geometry,link})}catch{if(p&&!p.isDisposed?.())p.dispose(false,false)}}}
 function begin(enabled){if(active&&!enabled)for(const q of entries.values())q.p.thinInstanceCount=0;active=!!enabled;sourceCount=keptCount=removedTriangles=selected=0}
 function select(m,light){if(!active)return m;const q=entries.get(m),n=m?.thinInstanceCount||0,d=m?._thinInstanceDataStorage?.matrixData;if(!q||!n||!d||d.length<n*16||q.buffer.length<n*16||m.isDisposed?.()||q.p.isDisposed?.()||m.geometry!==q.geometry||!m.isEnabled()||!m.getWorldMatrix?.().isIdentity?.())return m;
   if(!light||light[3]||light[7]||light[11]||light[15]!==1)return m;
   if(!syncSeparatedThinGeometry(q.link,m,q.p)){q.p.thinInstanceCount=0;return m;}
   if(q.p.material!==m.material)q.p.material=m.material;
   let kept=0;for(let j=0;j<n;j++){const k=j*16;if(outsideShadowClip(light,q.b,d,margin,k))continue;const o=kept*16;for(let a=0;a<16;a++)q.buffer[o+a]=d[k+a];kept++}
   sourceCount+=n;keptCount+=kept;removedTriangles+=(n-kept)*m.getTotalIndices()/3;
   q.p.thinInstanceCount=kept===n?0:kept;
   if(kept===n)return m;if(!kept)return null;
   q.p.thinInstanceBufferUpdated('matrix');selected++;return q.p;
 }
 function clear(){for(const q of entries.values())if(!q.p.isDisposed?.())q.p.dispose(false,false);entries.clear();begin(false)}
 return {prepare,begin,select,clear,info:()=>({active,proxies:entries.size,selected,source:sourceCount,kept:keptCount,removedTriangles})};
}

