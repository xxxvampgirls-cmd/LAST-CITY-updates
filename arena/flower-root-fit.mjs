// Two exact native-proven flower supports only. No mesh change, no XZ or LOD
// changes. Keep original authored ground datum; matrix Y is sole visual offset.
import {TARGETS,matchesFlowerTarget,witnesses,sourceFingerprint} from './flower-root-native.mjs?v=1';
export const DROP=2.95;
const refs=[
 [-9.702529727154976,0,-21.004059082990583,0,0,20.858502580486814,0,0,21.004059082990583,0,-9.702529727154976,0,1117.4486977470383,8.948941317296741,2094.4730273728505,1],
 [9.702529727154975,0,21.004059082990583,0,0,20.858502580486814,0,0,-21.004059082990583,0,9.702529727154975,0,1882.5513022529617,8.948941317296732,905.5269726271496,1]
],mins=[2.8484889723372033,1.3254506867668585,2.715162523502193,1.6244187838519109],maxs=[2.8484889723372033,3.6209010483247646,3.771235761345416,2.6230937937774472],counts=[1,4,2,2];
const same=(a,b)=>a?.length===b?.length&&Array.from(a).every((v,i)=>Object.is(v,b[i]));
const matNear=(a,b)=>a?.length===16&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<=1e-5);
const tf=(M,p)=>[M[0]*p[0]+M[4]*p[1]+M[8]*p[2]+M[12],M[1]*p[0]+M[5]*p[1]+M[9]*p[2]+M[13],M[2]*p[0]+M[6]*p[1]+M[10]*p[2]+M[14]];
export function planFlowerRootFit({items,positions,lods,raw,sampler,enabled=false}){
 const hold=reason=>({ok:false,applied:false,reason,report:[]});
 if(!enabled)return {ok:true,applied:false,reason:'default-off',report:[]};
 try{
 if(sourceFingerprint(raw)!=='8962:b06e8aeb:80a0aa8f'||!same(positions,raw.positions)||lods?.length!==4||lods.some((q,l)=>!same(q,raw.levels[l])))return hold('packed/native flower geometry drift');
 const plans=[];
 for(const [j,t] of TARGETS.entries()){
 const found=items.filter(a=>a.x===t.x&&a.y===t.y);
 if(found.length!==1||!matchesFlowerTarget(found[0],t))return hold('authored target drift '+t.i);
 const a=found[0],M=a.matrix;
 if(!matNear(M,refs[j])||Math.abs(a.renderGround-9.313373260405221)>1e-5)return hold('native source transform drift '+t.i);
 const ground=sampler(t);if(typeof ground!=='function')return hold('native terrain sampler missing');
 const staticChecks=lods.map((ix,l)=>witnesses(positions,ix,M,ground));
 if(staticChecks.some((q,l)=>q.missing||q.count!==counts[l]||Math.abs(q.min-mins[l])>.015||Math.abs(q.max-maxs[l])>.015))return hold('native low-band baseline drift '+t.i);
 const after=M.slice();after[13]-=DROP;
 const sweep=[],upper=(raw.bounds[0][1]+raw.bounds[1][1])*.5;
 for(const x of [-.033,0,.033])for(const z of [-.013,0,.013]){
 const m=after.slice();m[4]=m[5]*x;m[6]=m[5]*z;
 for(const [l,ix] of lods.entries()){
 const w=witnesses(positions,ix,m,ground);
 if(w.missing||w.count!==counts[l]||w.min>-.06||w.min< -1.75)return hold('unsafe swept root '+t.i+':'+l);
 let top= -Infinity,upperCount=0,upperBuried=0,upperMissing=0;
 for(const k of new Set(ix)){const p=Array.from(positions.slice(k*3,k*3+3));if(p[1]<upper)continue;const [X,Y,Z]=tf(m,p),g=ground(X,Z);if(!g){upperMissing++;continue;}const gap=Y-g.y;top=Math.max(top,gap);upperCount++;if(gap<0)upperBuried++;}
 if(upperMissing||!upperCount||upperBuried/upperCount>.15||top<7)return hold('upper foliage safeguard '+t.i+':'+l);
 sweep.push({l,x,z,min:w.min,max:w.max,upperCount,upperBuried,top});
 }
 }
 plans.push({a,before:M,beforeValues:M.slice(),after,report:{token:t.i,authored:[a.x,a.y],drop:DROP,oldMin:staticChecks.map(q=>q.min),newMin:lods.map((ix,l)=>staticChecks[l].min-DROP),sweep}});
 }
 return {ok:true,applied:false,plans,report:plans.map(q=>q.report),addedTriangles:0,addedObjects:0};
 }catch(e){return hold(String(e.message||e));}
}
export function applyFlowerRootFit(plan){
 if(!plan?.ok||plan.applied||plan.plans?.length!==2)return plan;
 if(plan.plans.some(q=>q.a.matrix!==q.before||!same(q.a.matrix,q.beforeValues)))return {...plan,ok:false,reason:'source matrix identity drift'};
 // Both verified before any write. Ordinary instance matrices unchanged.
 for(const q of plan.plans)q.a.matrix=q.after;
 return {...plan,applied:true};
}
