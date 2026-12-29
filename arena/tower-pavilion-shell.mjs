// Pure architectural skin for the static pedestal only. Existing bounding
// envelopes, support, team accents, object placement and gameplay unchanged.
const profiles={
 foot:[[0,0],[.14,0],[.25,.16],[.32,.16],[.83,.78],[1,1]],
 plinth:[[0,0],[.16,0],[.29,.35],[.73,.35],[.90,.84],[1,1]],
 body:[[0,0],[.08,.08],[.40,.38],[.45,.47],[.49,.44],[.85,.83],[1,1]],
 belt:[[0,0],[.17,.12],[.41,.70],[.56,1],[.80,.72],[1,.55]],
 deck:[[0,0],[.11,.42],[.26,1],[.52,.64],[.76,.18],[1,0]]
};
export function pavilionShell(name,h,top,bottom){
 const profile=profiles[name];if(!profile||!(h>0&&top>0&&bottom>0))return null;
 const N=24,positions=[],normals=[],uvs=[],indices=[];
 const rows=profile.map(([t,u])=>[h*(t-.5),(bottom+(top-bottom)*u)/2]);
 const add=(x,y,z,nx,ny,nz,u,v)=>{positions.push(x,y,z);normals.push(nx,ny,nz);uvs.push(u,v)};
 // Tangent averaged smooth rounded ledges; intentionally no hard low-poly edges.
 for(let j=0;j<rows.length;j++){
  const [y,r]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)],dy=b[0]-a[0],dr=b[1]-a[1],len=Math.hypot(dy,dr)||1;
  for(let i=0;i<=N;i++){
   const theta=i/N*Math.PI*2,c=Math.cos(theta),s=Math.sin(theta);
   add(r*c,y,r*s,c*dy/len,-dr/len,s*dy/len,i/N,j/(rows.length-1));
   if(j&&i){const k=j*(N+1)+i;indices.push(k-N-2,k-1,k-N-1,k-N-1,k-1,k)}
  }
 }
 for(let j of [0,rows.length-1]){
  const [y,r]=rows[j],sign=j?1:-1,mid=positions.length/3;add(0,y,0,0,sign,0,.5,.5);
  for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a);add(r*c,y,r*s,0,sign,0,.5+.48*c,.5+.48*s);if(i){const q=mid+i;indices.push(...(sign>0?[mid,q+1,q]:[mid,q,q+1]))}}
 }
 return {positions,indices,normals,uvs};
}
export function staticPavilionMaterial(name,original,profile){
 if(!['B','C'].includes(profile))return original;
 if(name==='foot'||name==='body'||/^foot\d+$/.test(name))return 'stone';
 if(name==='plinth'||name==='belt'||name==='deck'||/^rib\d+$/.test(name))return 'dark';
 if(/^armor\d+$/.test(name)&&original==='edge')return 'stone';
 if(/^bolt\d+-?\d+$/.test(name))return 'trim';
 return original;
}
