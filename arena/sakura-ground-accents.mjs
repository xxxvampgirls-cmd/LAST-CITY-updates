// Sakura ground accents on the existing post-bake canvas, never a gameplay object.
// Exact paired placement, bounded stamps, no pixel readback or extra GPU resources.
import {edgeBandClear} from './nature-edge-band.mjs';
const tau=2*Math.PI,finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const kind=a=>/^(sakura|maple|pine|cedar|bamboo)/.test(a.asset)?'grove':/^(crag|basalt|limestone)$/.test(a.asset)?'stone':null;
export function planSakuraGroundAccents(w,v,layout){
 if(w?.index!==0||w.size!==3000||!Array.isArray(layout))return [];
 const S=w.size,out=[],anchors=layout.filter(a=>kind(a)&&!a.decorative&&!a.shoreToken&&[a.x,a.y,a.r].every(finite)&&a.r>0&&a.x<S/2).sort((a,b)=>a.x-b.x||a.y-b.y||String(a.asset).localeCompare(String(b.asset)));
 const picked=[];for(const a of anchors){if(picked.length>=48)break;if(picked.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<65))continue;picked.push(a);}
 function pair(x,y,r,angle,type,seed){const p={x,y,r,angle,type,seed},q={...p,x:S-x,y:S-y,angle:angle+Math.PI};if(!edgeBandClear(w,v,{x,y,r:r*1.6})||!edgeBandClear(w,v,{x:q.x,y:q.y,r:r*1.6})||out.some(a=>Math.min(Math.hypot(a.x-x,a.y-y),Math.hypot(a.x-q.x,a.y-q.y))<r+a.r))return false;out.push(p,q);return true;}
 for(const a of picked){const seed=(Math.round(a.x*79)^Math.round(a.y*113))>>>0,rand=rng(seed);for(let j=0;j<10;j++){const angle=rand()*tau,r=8+rand()*7,d=a.r+23+rand()*25;if(pair(a.x+Math.cos(angle)*d,a.y+Math.sin(angle)*d,r,angle,kind(a)==='stone'?'moss':a.asset.startsWith('sakura')?'petal':'litter',seed))break;}}
 if(typeof v.stream==='function')for(let i=0;i<24;i++){const t=100+i*57,origin=v.stream(t);if(!origin||![origin.x,origin.y].every(finite))continue;for(const side of [-1,1]){const x=origin.x+side*102,y=origin.y-side*102;if(x>=S/2)continue;if(pair(x,y,11,-Math.PI/4,'shore',i*19+11))break;}}
 return out;
}
export function paintSakuraGroundAccents(canvas,w,v,layout){
 const plan=planSakuraGroundAccents(w,v,layout);if(!plan.length)return {stamps:0,marks:0};
 const g=canvas.getContext('2d');if(!g)return {stamps:0,marks:0};let marks=0;
 g.save();try{g.setTransform(canvas.width/w.size,0,0,canvas.height/w.size,0,0);for(const p of plan){const rand=rng(p.seed),palette=p.type==='petal'?['#dca6ad88','#f6c7bd99','#a7906d88']:p.type==='shore'?['#b9a98988','#6a816188','#d2c8a677']:p.type==='moss'?['#76945599','#a3ad6c77','#536b4888']:['#b49a6788','#886e4b88','#657e4e88'];
 g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.scale(1,.65);
 const grad=g.createRadialGradient(0,0,0,0,0,p.r*1.6);grad.addColorStop(0,p.type==='shore'?'#a4a17b55':'#465b3655');grad.addColorStop(1,'#465b3600');g.fillStyle=grad;g.fillRect(-p.r*1.6,-p.r*1.6,p.r*3.2,p.r*3.2);
 for(let i=0;i<22;i++){const a=rand()*tau,d=Math.sqrt(rand())*p.r*1.35,x=Math.cos(a)*d,y=Math.sin(a)*d,r=.7+rand()*1.9;g.fillStyle=palette[i%3];g.beginPath();g.ellipse(x,y,r,r*(p.type==='petal'?.58:.38),a+p.angle,0,tau);g.fill();marks++;}g.restore();
 }}finally{g.restore()}return {stamps:plan.length,marks};
}
