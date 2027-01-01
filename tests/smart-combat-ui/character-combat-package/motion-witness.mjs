// Read-only, opt-in actual rendered hero witness; no stance classification or art verdict.
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const point=(m,x,y,z,j=0)=>[x*m[j]+y*m[j+4]+z*m[j+8]+m[j+12],x*m[j+1]+y*m[j+5]+z*m[j+9]+m[j+13],x*m[j+2]+y*m[j+6]+z*m[j+10]+m[j+14]];
const xyz=p=>p&&[p.x,p.y,p.z];
export function skinProbe(p,i,w,mat,world,v){
 if(!Number.isInteger(v)||v<0||p.length%3||i.length!==p.length/3*4||w.length!==i.length||world.length!==16||mat.length%16||v>=p.length/3)return null;
 const a=[0,0,0],q=v*3;let sum=0;
 for(let k=v*4;k<v*4+4;k++){const b=i[k],f=w[k];if(!Number.isFinite(f)||f<0||!Number.isInteger(b)||b<0||b*16+15>=mat.length)return null;if(!f)continue;const x=point(mat,p[q],p[q+1],p[q+2],b*16);if(!finite3(x))return null;sum+=f;for(let j=0;j<3;j++)a[j]+=x[j]*f;}
 if(Math.abs(sum-1)>.005)return null;const r=point(world,...a);return finite3(r)?r:null;
}
export function makeProbeGrid(p){
 if(p.length<9||p.length%3)return null;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length;i++){const k=i%3;if(!Number.isFinite(p[i]))return null;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i]);}
 const span=hi.map((v,k)=>v-lo[k]);if(span.some(v=>v<1e-6))return null;
 const sides=[new Map(),new Map()];const mid=(hi[0]+lo[0])/2;
 for(let v=0;v<p.length/3;v++){const j=v*3,x=p[j],y=p[j+1],z=p[j+2];if(y>lo[1]+span[1]*.045||Math.abs(x-mid)<span[0]*.015)continue;const side=x<mid?0:1,local=(x-(side?mid:lo[0]))/(span[0]/2);const key=Math.min(2,Math.floor(local*3))*4+Math.min(3,Math.floor((z-lo[2])/span[2]*4));const map=sides[side],old=map.get(key);if(old===undefined||p[old*3+1]>y)map.set(key,v);}
 if(sides.some(m=>!m.size))return null;
 return {left:[...sides[0].values()],right:[...sides[1].values()]};
}
export class MotionWitness{
 constructor({max=120}={}){if(!Number.isInteger(max)||max<1||max>180)throw Error('bounded witness');this.max=max;this.samples=[];this.dropped=0;this.rejects=0;}
 record(s){if(!s?.visible||![0,1].includes(s.id)||!Number.isFinite(s.t)||!finite3(s.root)||!Number.isFinite(s.ground)||!['left','right'].every(k=>finite3(s.feet?.[k]?.point)&&Number.isFinite(s.feet[k].gap))){this.rejects++;return false}if(this.samples.length>=this.max){this.dropped++;return false}this.samples.push(structuredClone(s));return true}
 report(){return {samples:structuredClone(this.samples),dropped:this.dropped,rejects:this.rejects,max:this.max,scope:'actual rendered local actor only; low-bind-vertex groups are diagnostic proxies, not identified anatomical feet or certified planted stance'}};
}
const marker=(u,n)=>{const a=u.a.transformNodes.filter(t=>t.name===n);if(a.length!==1)return null;const p=xyz(a[0].getAbsolutePosition());return finite3(p)?p:null};
export function createNativeMotionWitness({customHeroes,height,scene,now=()=>performance.now()}){
 let watch=null,frame=0,cache=new WeakMap(),lastError=null;
 return {start(max=120){watch=new MotionWitness({max});frame=0;lastError=null;return true},stop(){const r=this.report();watch=null;return r},report(){return {...(watch?.report()||{samples:[],scope:'not armed'}),lastError}},sample(v){
  if(!watch||watch.samples.length>=watch.max)return;
  try{const h=(v.heroes||[]).find(h=>h.player===true&&[0,1].includes(h.id));if(!h)return;const u=customHeroes.get(h.id);if(!u?.visible||!u.root.isEnabled()||u.deathAge!==null&&u.deathAge!==undefined)return;
   const m=u.a.meshes.find(m=>m.skeleton&&m.getTotalVertices()&&(h.id!==0||!m.name.includes('SakuraGlaive')));if(!m||!m.isEnabled()||m.visibility<=0)return;
   // Prior exact compact Mayk is four influences. Unsupported extra streams are HOLD, not truncated.
   if(m.numBoneInfluencers!==4||m.isVerticesDataPresent?.('matricesIndicesExtra')||m.isVerticesDataPresent?.('matricesWeightsExtra'))throw Error('unsupported additional influences');
   let c=cache.get(m);if(!c){const p=m.getVerticesData('position'),i=m.getVerticesData('matricesIndices'),w=m.getVerticesData('matricesWeights');const grid=p&&makeProbeGrid(p);if(!grid||!i||!w)throw Error('no exact separated sole sample');c={p,i,w,grid};cache.set(m,c);}
   const mat=m.skeleton.getTransformMatrices(m),world=m.getWorldMatrix().m,feet={};
   for(const side of ['left','right']){let best=null;for(const vertex of c.grid[side]){const p=skinProbe(c.p,c.i,c.w,mat,world,vertex);if(!p)throw Error('skin palette invalid');const g=height(p[0],p[2]),gap=p[1]-g;if(!Number.isFinite(gap))throw Error('terrain unavailable');if(!best||gap<best.gap)best={vertex,point:p,gap};}feet[side]=best}
   const root=xyz(u.root.getAbsolutePosition());if(!finite3(root))throw Error('root unavailable');
   const clips=u.a.animationGroups.filter(g=>g.isPlaying).map(g=>({name:g.name,frame:g.animatables?.[0]?.masterFrame??null,from:g.from,to:g.to}));
   watch.record({t:now(),frame:++frame,simTime:v.time,heroTime:v.heroTime??null,id:h.id,root,ground:height(root[0],root[2]),visible:true,feet,clips,model:m.name,vertexCount:m.getTotalVertices(),finalMayk:!!u.finalMayk,loop:!!u.loop,actor:{x:h.x,z:h.y},glaive:h.id===0?{tip:marker(u,'GlaiveTip'),heel:marker(u,'GlaiveHeel'),mount:marker(u,'SakuraGlaiveMount')}:null});
  }catch(e){lastError=String(e?.message||e);watch.rejects++;}
 }};
}
// Source transformation operates on two exact anchors; root additionally pins actual baseline bytes.
const a="const heroRigs=new Map();const prototype=settings.get('prototype')==='1';";
const b="scene.render();ownerLifeDriver?.afterFrame()";
const p="import {createNativeMotionWitness} from './motion-witness.mjs';\n";
const a2=a+"\n let motionWitness=null;\n if(settings.get('motionWitness')==='1'){motionWitness=createNativeMotionWitness({customHeroes: {get:id=>customHeroes.get(id)},height:(x,z)=>classic.height(x,z),scene});const api=motionWitness;window.classicMotionWitness=api;scene.onDisposeObservable.addOnce(()=>{if(window.classicMotionWitness===api)delete window.classicMotionWitness;});}\n";
const b2=b+";motionWitness?.sample(v)";
function once(s,a,b){if(s.split(a).length!==2)throw Error('exact source anchor mismatch');return s.replace(a,b)}
export function patchEngine(src,{reverse=false}={}){return reverse?once(once(once(src,p,''),a2,a),b2,b):p+once(once(src,a,a2),b,b2)}
