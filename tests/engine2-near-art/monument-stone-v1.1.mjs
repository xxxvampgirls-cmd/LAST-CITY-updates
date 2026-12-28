// Isolated stone-material prototype for the validated scarab trim topology.
// Sharing the existing rock atlas: neutral unused bottom-right cell keeps
// inlaid bronze, lapis and courtyard ornaments unaffected by a stone texture.
const neutral=[.875,.25],start=84,blocks=31,count=36;
const hash=i=>((Math.imul(i+91,2654435761)>>>0)%10007)/10007;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function stoneSurface(g,profile){
 if(!['A','B'].includes(profile)||g.positions.length!==1272*3||g.indices.length!==1920||g.colors.length!==1272*4)return g;
 const uvs=Array.from({length:1272},()=>neutral).flat(),colors=Array.from(g.colors),p=g.positions;
 const min=Math.min(...Array.from({length:blocks*count},(_,i)=>p[(start+i)*3+1]));
 for(let block=0;block<blocks;block++)for(let face=0;face<9;face++){
  const i=start+block*count+face*4,j=i*3;
  const y=(p[j+1]+p[j+4]+p[j+7]+p[j+10])/4,low=y-min;
  // Existing limestone tile (top right); use lichen granite on limited low
  // weathered faces in B. Same atlas, no sampler/pass on unrelated meshes.
  const moss=profile==='B'&&low<9&&face!==0&&(block<2||hash(block*9+face)>.63);
  const u0=moss?.25:.75,v0=moss?0:.5,k=block*9+face;
  const width=Math.hypot(p[j]-p[j+3],p[j+1]-p[j+4],p[j+2]-p[j+5]),height=Math.hypot(p[j]-p[j+9],p[j+1]-p[j+10],p[j+2]-p[j+11]);
  const du=clamp(width/60,.12,.79)*.22,dv=clamp(height/60,.12,.79)*.44;
  const u=u0+.015+hash(k*3)*(.22-du),v=v0+.03+hash(k*3+1)*(.44-dv);
  const corners=[[u,v],[u+du,v],[u+du,v+dv],[u,v+dv]];
  for(let q=0;q<4;q++){
   const vi=i+q;uvs.splice(vi*2,2,...corners[q]);
   // Preserve average original shade against atlas neutral reference 128.
   // B mildly darkens block underside/recess edges and warms limestone.
   const gain=(moss?Math.pow(128/126,2.2):Math.pow(128/157,2.2))*(profile==='B'?.94+.14*hash(k):1);
   const vertical=profile==='B'&&face>0&&face%2===1&&q<2?.88:1;
   for(let c=0;c<3;c++)colors[vi*4+c]=clamp(colors[vi*4+c]*gain*vertical*(moss?[.90,1.01,.86][c]:[1.035,1.01,.97][c]),0,1);
  }
 }
 return {...g,uvs,colors,texturedFaces:blocks*9};
}
