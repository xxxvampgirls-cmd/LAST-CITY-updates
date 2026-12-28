// Private Sakura exterior improvements using actual existing ridge surface and
// one optimized CC0 canopy-like material; softens only out-of-bounds peak GLB.
module.exports=async function ridgeCanopy({url}){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(modernWorld?.index!==0)throw Error('Sakura only');
 const ridge=s.getMeshByName('cedar ridges'),peak=s.getMeshByName('classic / peak');
 if(!ridge||!peak||!ridge.material||!peak.material)throw Error('original ridge/peak missing');
 const t=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 ridge canopy detail';t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=2;
 await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('ridge texture missing')),10000)}});
 const P=ridge.getVerticesData(B.VertexBuffer.PositionKind),uv=[],oldUV=ridge.getVerticesData(B.VertexBuffer.UVKind),oldRidgeMat=ridge.material.diffuseTexture;
 for(let i=0;i<P.length;i+=3)uv.push(P[i]/360,P[i+2]/360);
 ridge.setVerticesData(B.VertexBuffer.UVKind,uv,false,2);ridge.material.diffuseTexture=t;
 // Peak geometry is in exterior layout only, including the lair surround.
 const src=B.VertexData.ExtractFromMesh(peak,true,true),oldPeakMat=peak.material;
 const d=new B.VertexData();
 for(const key of ['positions','normals','indices','colors','uvs','uvs2'])if(src[key])d[key]=Array.from(src[key]);
 const N=d.normals,sourceP=d.positions.slice(),sourceN=N.slice(),I=d.indices.slice(),sourceC=d.colors?.slice(),unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},dot=(a,b)=>a.reduce((c,v,i)=>c+v*b[i],0);
 const groups=new Map();for(let i=0;i<sourceP.length/3;i++){const k=sourceP.slice(i*3,i*3+3).map(v=>Math.round(v*10000)).join(':');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
 for(const ids of groups.values())for(const i of ids){let n=[0,0,0];for(const j of ids){const q=sourceN.slice(j*3,j*3+3);for(let k=0;k<3;k++)n[k]+=q[k]}n=unit(n);if(Math.hypot(...n)>.1)N.splice(i*3,3,...n)}
 const edges=new Map(),indices=[];
 function middle(a,b){const k=a<b?a+':'+b:b+':'+a;if(edges.has(k))return edges.get(k);
  const p=sourceP.slice(a*3,a*3+3),q=sourceP.slice(b*3,b*3+3),n=N.slice(a*3,a*3+3),o=N.slice(b*3,b*3+3),mid=p.map((v,j)=>(v+q[j])*.5),L=Math.hypot(...p.map((v,j)=>v-q[j]));
  let shift=n.map((v,j)=>-.45*(dot(mid.map((v,k)=>v-p[k]),n)*v+dot(mid.map((v,k)=>v-q[k]),o)*o[j])),len=Math.hypot(...shift);if(len>L*.07)shift=shift.map(v=>v*L*.07/len);
  const i=d.positions.length/3;d.positions.push(...mid.map((v,j)=>v+shift[j]));d.normals.push(...unit(n.map((v,j)=>v+o[j])));for(const [key,count] of [['colors',4],['uvs',2],['uvs2',2]])if(d[key])for(let z=0;z<count;z++)d[key].push((d[key][a*count+z]+d[key][b*count+z])*.5);edges.set(k,i);return i;}
 for(let j=0;j<I.length;j+=3){const a=I[j],b=I[j+1],c=I[j+2],ab=middle(a,b),bc=middle(b,c),ca=middle(c,a);indices.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)}d.indices=indices;
 // Keep subdued light-/dark-face variation, merge distant ridge hue, not a color flat replacement.
 if(d.colors)for(let i=0;i<d.colors.length;i+=4){const l=.2126*d.colors[i]+.7152*d.colors[i+1]+.0722*d.colors[i+2],f=.85+.38*l;const target=[.39*f,.53*f,.51*f];for(let k=0;k<3;k++)d.colors[i+k]=d.colors[i+k]*.30+target[k]*.70}
 d.applyToMesh(peak,false);if(peak.hasThinInstances)peak.thinInstanceRefreshBoundingInfo(true);
 const mat=oldPeakMat.clone('E2 atmospheric rounded peak');mat.specularColor=B.Color3.Black();peak.material=mat;
 function update(){const n=window.ClassicDayNight.sample(time,classicHUD.dayNight||'dynamic').audioNight||0;mat.emissiveColor.set(.045-.030*n,.058-.039*n,.060-.036*n)}
 const obs=s.onBeforeRenderObservable.add(update);update();await Promise.all([ridge.material.forceCompilationAsync(ridge),mat.forceCompilationAsync(peak,{useInstances:true})]);
 window.engine2RidgeCanopy={restore(){s.onBeforeRenderObservable.remove(obs);ridge.material.diffuseTexture=oldRidgeMat;oldUV?ridge.setVerticesData(B.VertexBuffer.UVKind,oldUV,false,2):ridge.removeVerticesData(B.VertexBuffer.UVKind);src.applyToMesh(peak,false);peak.material=oldPeakMat;if(peak.hasThinInstances)peak.thinInstanceRefreshBoundingInfo(true);mat.dispose();t.dispose()}};
 return {ridgeVertices:P.length/3,ridgeTriangles:ridge.getTotalIndices()/3,texture:t.getSize(),peakTriangles:[I.length/3,indices.length/3],peakPositionsOriginalUnchanged:sourceP.every((v,i)=>v===d.positions[i]),peakInstances:peak.thinInstanceCount,additionalDrawPasses:0,additionalTexture:1};
}
