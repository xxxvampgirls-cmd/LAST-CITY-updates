import {captureClassic} from './capture-classic.mjs';
import {captureWestCheckpoints} from './capture-west-checkpoints.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const physical=r=>r.rows.map(x=>[x.position,x.rotation,x.size,x.velocity,[x.life],x.color,[Number(x.enabled)]]).flat(3);
const near=(a,b)=>a.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<1e-5);
const read=p=>p.evaluate(()=>({debris:window.jungleDebrisPoolQA.inspect(),authority:{time,player:[player.x,player.y,player.hp,player.gold],camps:camps.map(z=>[z.x,z.y,z.hp]),score:[...score]}}));
export async function captureJungleDebris(p,dir,report,save){
 const r=report.debris={scope:'Actual stock jungle fragment spawn and motion with fixed RNG in a controlled game camera; no damage or simulation authority altered, no physical FPS claim.',frames:[],errors:[]};
 try{
  const site=await p.evaluate(()=>{const z=camps.find(z=>z.name==='Энергоголем'&&z.hp>0);if(!z)throw Error('actual energy golem missing');for(const d of [90,120,150])for(let i=0;i<16;i++){const a=i*Math.PI/8,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y}))return {id:'jungle-fragment',x,y,yaw:Math.atan2(z.y-y,z.x-x),zoom:.95,origin:{x:z.x,y:z.y}}}throw Error('free actual camera site missing')});
  const lanes=['A','B','B2','A2'].map(id=>({id,apply:async p=>{const ok=await p.evaluate(({site,id})=>window.jungleDebrisPoolQA.sample({lane:id.startsWith('B')?'B':'A',x:site.origin.x,y:site.origin.y,type:'energygolem',seed:1900,steps:30}),{site,id});if(!ok)throw Error('fragment fixture failed');}}));
  await captureWestCheckpoints(p,dir,report.integratedHead,async(...args)=>{const f=await captureClassic(...args);Object.assign(f,await read(p));r.frames.push(f);save();return f},{sites:[site],phases:[['day',150]],modes:[false],lanes});
  const [a,b,b2,a2]=r.frames,A=a.debris,B=b.debris,C=b2.debris,D=a2.debris;
  const exp=await p.evaluate(site=>{window.jungleDebrisPoolQA.sample({lane:'B',x:site.origin.x,y:site.origin.y,type:'energygolem',seed:1900,steps:100});return window.jungleDebrisPoolQA.inspect()},site);
  const unique=(x,k)=>new Set(x.rows.map(v=>v[k])).size,ids=x=>x.rows.map(v=>v.id).sort((a,b)=>a-b);
  r.gates={fourActual:r.frames.length===4&&r.frames.every(f=>f.native&&f.debris.rows.length===10),transformParity:near(physical(A),physical(B))&&near(physical(A),physical(C))&&near(physical(A),physical(D)),materialReuse:unique(A,'material')===10&&unique(B,'material')===1&&unique(C,'material')===1,geometryReuse:unique(B,'geometry')===1&&unique(C,'geometry')===1,meshReuse:same(ids(B),ids(C)),cleanup:exp.rows.length===0&&exp.pool.active===0&&exp.pool.free===10,authority:same(a.authority,b.authority)&&same(a.authority,b2.authority)&&same(a.authority,a2.authority),drawBudget:b.draws<=a.draws&&b2.draws<=a.draws&&b.indices===a.indices&&b2.indices===a.indices,noError:true};r.cleanup=exp;save();
 }catch(e){r.errors.push(String(e.stack||e));r.gates={...(r.gates||{}),noError:false}}
 finally{try{await p.evaluate(()=>window.jungleDebrisPoolQA.reset())}catch(e){r.errors.push(String(e.stack||e));r.gates.noError=false}}
 r.status=Object.values(r.gates).every(Boolean)&&!r.errors.length?'NATIVE_DEBRIS_RESOURCE_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
