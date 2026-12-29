// Offline proof helper ONLY: recover the exact 128-grid rendered piecewise
// linear terrain from measured native witness coordinates. Unknown rank/cells
// remain null; never extrapolate or substitute an analytic relief.
export function recoverNativeTerrain(samples,{n=128,S=3000,epsilon=1e-8}={}){
 const equations=[],keys=new Map(),step=S/n;
 function triangle(x,z){if(x<0||z<0||x>S||z>S)return null;const p=x/step,q=z/step,i=Math.min(n-1,Math.floor(p)),j=Math.min(n-1,Math.floor(q)),u=p-i,v=q-j;return u+v<=1?[[i,j,1-u-v],[i+1,j,u],[i,j+1,v]]:[[i+1,j+1,u+v-1],[i,j+1,1-u],[i+1,j,1-v]]}
 const id=(i,j)=>i+','+j;
 for(const a of samples){const x=a.x??a.worldX,z=a.z??a.worldZ,y=a.terrainY;if(!Number.isFinite(x+z+y))continue;const t=triangle(x,z);if(!t)continue;const row=t.filter(q=>Math.abs(q[2])>epsilon).map(([i,j,c])=>{const k=id(i,j);if(!keys.has(k))keys.set(k,keys.size);return [keys.get(k),c]});equations.push({row,y})}
 const K=keys.size,A=Array.from({length:K},()=>new Float64Array(K+1));
 for(const {row,y} of equations)for(const [i,c] of row){A[i][K]+=c*y;for(const [j,d] of row)A[i][j]+=c*d}
 const pivots=[];let rr=0;
 for(let j=0;j<K&&rr<K;j++){let k=rr;for(let i=rr+1;i<K;i++)if(Math.abs(A[i][j])>Math.abs(A[k][j]))k=i;if(Math.abs(A[k][j])<epsilon)continue;[A[k],A[rr]]=[A[rr],A[k]];const a=A[rr],d=a[j];for(let c=j;c<=K;c++)a[c]/=d;for(let i=0;i<K;i++)if(i!==rr){const u=A[i][j];if(Math.abs(u)>epsilon)for(let c=j;c<=K;c++)A[i][c]-=u*a[c]}pivots.push(j);rr++}
 const pivotSet=new Set(pivots),known=new Map();
 for(let i=0;i<pivots.length;i++){if(Array.from(A[i].slice(0,K)).some((v,j)=>!pivotSet.has(j)&&Math.abs(v)>epsilon*8))continue;known.set(pivots[i],A[i][K])}
 const height=(x,z)=>{const t=triangle(x,z);if(!t)return null;let value=0;for(const [i,j,c] of t){if(Math.abs(c)<=epsilon)continue;const h=known.get(keys.get(id(i,j)));if(!Number.isFinite(h))return null;value+=c*h}return value};
 let maxError=0,verified=0;for(const {row,y} of equations){if(row.some(([i])=>!known.has(i)))continue;maxError=Math.max(maxError,Math.abs(row.reduce((a,[i,c])=>a+c*known.get(i),0)-y));verified++}
 return {height,n,S,vertices:K,solved:known.size,rank:pivots.length,samples:equations.length,verified,maxError};
}
