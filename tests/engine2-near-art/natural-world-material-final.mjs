const ROCKS={crag:[1.04,1.01,.95],basalt:[.97,1.01,1.04],limestone:[1.055,1.025,.965],peak:[.99,1.02,1.04]};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function enhanceRockPigment(data,key){
 const tint=ROCKS[key],p=data?.positions,n=data?.normals,source=data?.colors;if(!tint||!p||!n||!source||p.length!==n.length||p.length%3)return null;
 const count=p.length/3,stride=source.length/count;if(stride!==3&&stride!==4)return null;
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){if(!Number.isFinite(p[i]+n[i]))return null;let j=i%3;lo[j]=Math.min(lo[j],p[i]);hi[j]=Math.max(hi[j],p[i]);}if(hi.some((v,j)=>v-lo[j]<1e-7))return null;
 const out=new Float32Array(source),s=key==='basalt'?1.8:key==='limestone'?3.1:key==='peak'?2.7:1.2;let delta=0,changed=0,low=0,high=0;
 for(let i=0;i<count;i++){
  const q=i*3,j=i*stride,x=(p[q]-lo[0])/(hi[0]-lo[0]),y=(p[q+1]-lo[1])/(hi[1]-lo[1]),z=(p[q+2]-lo[2])/(hi[2]-lo[2]);
  const contact=1-smooth(.025,.23,y),side=1-clamp(Math.abs(n[q+1]));
  const strata=.5+.5*Math.sin((y+.13*x-.075*z)*Math.PI*6.5+s+.27*Math.sin(x*5+z*4)),lamina=(strata-.5)*.12*side;
  const moss=(1-smooth(.07,.38,y))*(.3+.7*smooth(.25,.80,.5+.5*Math.sin(x*5.1+z*4.7+s)))*.10,gain=(1-.12*contact)*(1+lamina);let d=0;
  for(let c=0;c<3;c++){if(!Number.isFinite(source[j+c]))return null;const green=[.88,1.025,.83][c],mul=gain*tint[c]*(1-moss+moss*green),value=clamp(source[j+c]*clamp(mul,.79,1.11));out[j+c]=value;d+=Math.abs(out[j+c]-source[j+c]);}
  if(d>1e-6)changed++;delta+=d;low+=contact;high+=side;
 }
 return {colors:out,report:{key,vertices:count,changed,meanAbsRGB:delta/(count*3),contactWeight:low/count,sideWeight:high/count,addedResidentColorBytes:0,temporaryBytes:out.byteLength}};
}
export function applyRockFinish(mat,key){if(!mat||!['rock','limestone'].includes(key)||!mat.specularColor?.set)return false;mat.specularColor.set(.015,.016,.018);mat.specularPower=18;return true;}
export function enhanceGroundFragment(code){
 const s=code?.CUSTOM_FRAGMENT_UPDATE_DIFFUSE;if(typeof s!=='string')return code;const f=s.indexOf('#if defined(LC_SMART_GARDEN_SOFT)'),end=s.indexOf('#elif defined(LC_SMART_GARDEN)',f+1);if(f<0||end<=f)return code;
 const target='baseColor.rgb*=clamp(1.0+(lcDet.r-.5)*.88*lcFade,.58,1.42);',part=s.slice(f,end);if(!part.includes(target)||part.includes('lcWorldDryRelief'))return code;
 const enhanced=part.replace(target,`float lcWorldDryRelief=(1.0-smoothstep(.14,.50,lcWet))*(1.0-smoothstep(120.0,240.0,length(lcWorld-vec2(2465.0,725.0))));float lcReliefGain=mix(.88,1.06,lcWorldDryRelief*(.45+.55*lcStone));baseColor.rgb*=clamp(1.0+(lcDet.r-.5)*lcReliefGain*lcFade,.58,1.42);vec2 lcRichQ=mix(lcLQ,lcGQ,lcChoice);vec2 lcRichSl=(lcDet.gb-.5)*2.0*(1.0-2.0*step(vec2(1.0),mod(lcRichQ,2.0)));float lcRichStrength=lcWorldDryRelief*lcFade*(.060+.085*lcStone+.045*(1.0-lcGrass));if(lcRichStrength>0.0)normalW=normalize(normalW+vec3(lcRichSl.x,0.0,lcRichSl.y)*lcRichStrength);`);
 return {...code,CUSTOM_FRAGMENT_UPDATE_DIFFUSE:s.slice(0,f)+enhanced+s.slice(end)};
}
