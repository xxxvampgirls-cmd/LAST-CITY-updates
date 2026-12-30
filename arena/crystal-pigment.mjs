// Existing palette vertex RGB only; no emissive shader, no material allocation,
// no normals/indices/position mutation. Called immediately after a semantically
// authored shard polygon appends its contiguous vertices. Not name-based.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const reject=reason=>({ok:false,changed:0,reason});
const roles=new Set(['body','tip','vein']);
export function applyCrystalPigment(g,m){
 const {start,end,role,shard,face,localY,base,top,hex,light,outwardNormals,expectedNormals}=m||{};
 if(!g||!Array.isArray(g.positions)||!Array.isArray(g.normals)||!Array.isArray(g.colors)||!roles.has(role)||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end-start<3||end-start>4||end*3!==g.positions.length||end*3!==g.normals.length||end*4!==g.colors.length||!Number.isInteger(shard)||shard<0||shard>3||!Number.isInteger(face)||face<0||face>5||!Array.isArray(localY)||localY.length!==end-start||!Number.isFinite(base)||!Number.isFinite(top)||top<=base||typeof hex!=='string'||!/^[0-9a-f]{6}$/i.test(hex)||!Number.isFinite(light)||light<.5||light>1.25||outwardNormals!==true)return reject('exact appended crystal role/profile unavailable');
 if(expectedNormals!==undefined&&(!Array.isArray(expectedNormals)||expectedNormals.length!==(end-start)*3||expectedNormals.some((x,i)=>x!==g.normals[start*3+i])))return reject('authored normal witness changed');
 const packed=parseInt(hex,16),old=[packed>>16,packed>>8&255,packed&255].map(c=>Math.min(1,c*light/255)),newRGB=[];
 const luma=.2126*old[0]+.7152*old[1]+.0722*old[2],facet=((shard*13+face*7)%9-4)/4;
 for(let i=start;i<end;i++){
  const j=i-start,k=i*4,n=g.normals.slice(i*3,i*3+3),pos=g.positions.slice(i*3,i*3+3),y=localY[j];
  if(!pos.every(Number.isFinite)||!n.every(Number.isFinite)||Math.abs(Math.hypot(...n)-1)>1e-6||!Number.isFinite(y)||y<base-.5||y>top+.5||g.colors[k+3]!==1||old.some((v,c)=>Math.abs(g.colors[k+c]-v)>1e-12))return reject('authored crystal preimage or unit normal changed');
  const t=clamp((y-base)/(top-base),0,1);
  // Modest mineral variation: darker rooted base, broad cooler mid-facets,
  // livelier but capped tips. Face variance is deterministic and mirror-stable.
  const brightness=role==='body'?.88+.15*t+.018*facet:role==='tip'?1.015+.02*facet:1.025+.012*facet;
  const neutral=role==='body'?.055*(1-t):.015;
  const warm=role==='tip'?.008:0;
  newRGB.push(old.map((v,c)=>clamp(clamp((v*(1-neutral)+luma*neutral)*brightness+(c===0?warm:0),v-.12,v+.065),0,1)));
 }
 let changed=0;for(let i=start;i<end;i++)for(let c=0;c<3;c++){const k=i*4+c,v=newRGB[i-start][c];if(g.colors[k]!==v){g.colors[k]=v;changed++;}}
 return {ok:true,changed,role,shard,face,start,end,normalsChanged:0,note:'existing mineral vertex pigment; no true emission or topology change'};
}
