import {fortressPlan} from './nature-fortress-uv.mjs';
export async function prepareNatureFortress(B,scene){
 const made=[];
 try{
  const load=async(file,name)=>{const t=new B.Texture(new URL(file,import.meta.url).href,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);made.push(t);t.name=name;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;if(!t.isReady())await new Promise((ok,no)=>{let timer=setTimeout(()=>no(Error('art texture '+name)),12000);t.onLoadObservable.addOnce(()=>{clearTimeout(timer);ok()})});return t};
  const [trim,emission]=await Promise.all([load('./sakura-fortress-trim.jpg','Nature fortress trim'),load('./sakura-fortress-emission.png','Nature fortress warm window mask')]);emission.level=.06;
  return {trim,emission,plan:fortressPlan,dispose(){for(const t of made)t.dispose()}};
 }catch(e){for(const t of made)t.dispose();throw e}
}
export function smoothRoofNormals(part,normals){
 const p=part.positions,norm=normals.slice(),buckets=new Map();
 for(let k=0;k<p.length/3;k++){if(part.uvs[k*2]>=.5||part.uvs[k*2+1]<=.5)continue;const key=[p[k*3],p[k*3+1],p[k*3+2]].map(v=>Math.round(v*10000)).join(':');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(k);}
 for(const ids of buckets.values())for(const k of ids){let a=[0,0,0],base=normals.slice(k*3,k*3+3);for(const j of ids){let n=normals.slice(j*3,j*3+3);if(n.reduce((sum,v,i)=>sum+v*base[i],0)>.8)for(let z=0;z<3;z++)a[z]+=n[z]}const len=Math.hypot(...a);if(len>.1)for(let z=0;z<3;z++)norm[k*3+z]=a[z]/len}
 return norm;
}
