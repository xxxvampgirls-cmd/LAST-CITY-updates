// QA-only: retain exact disjoint before/after crops of the existing atlas, never
// read pixels back or make a second Babylon texture. Production painter unchanged.
import {paintCitadelVerge} from './citadel-verge.mjs';
const valid=(qa,W,H)=>{
 if(!qa||qa.width!==W||qa.height!==H||qa.regions?.length!==4)return false;
 for(let i=0;i<4;i++){const p=qa.regions[i],w=p.before?.width,h=p.before?.height;
  if(![p.x,p.y,w,h].every(Number.isInteger)||w<=0||h<=0||w*h>65000||p.x<0||p.y<0||p.x+w>W||p.y+h>H||p.after?.width!==w||p.after?.height!==h)return false;
  if(qa.regions.slice(0,i).some(q=>p.x<q.x+q.before.width&&q.x<p.x+w&&p.y<q.y+q.before.height&&q.y<p.y+h))return false;
 }return true;
};
export function paintCitadelVergeQA(canvas,atlas,plan,{makeCanvas=()=>document.createElement('canvas')}={}){
 if(!plan?.applied||plan.groups.length!==4)return {painted:0,reason:'QA plan absent'};
 const W=canvas.width,H=canvas.height,s=W/3000,regions=[];
 for(const group of plan.groups){const x0=Math.floor(Math.min(...group.points.map(p=>p.x-p.r))*s),x1=Math.ceil(Math.max(...group.points.map(p=>p.x+p.r))*s),y0=Math.floor(Math.min(...group.points.map(p=>p.y-p.r))*s),y1=Math.ceil(Math.max(...group.points.map(p=>p.y+p.r))*s),before=makeCanvas(),after=makeCanvas();before.width=after.width=x1-x0;before.height=after.height=y1-y0;regions.push({x:x0,y:y0,before,after});}
 const qa={width:W,height:H,regions};if(!valid(qa,W,H))return {painted:0,reason:'QA crop scope invalid'};
 const copy=(p,c)=>c.getContext('2d').drawImage(canvas,p.x,p.y,c.width,c.height,0,0,c.width,c.height);
 for(const p of regions)copy(p,p.before);
 const result=paintCitadelVerge(canvas,atlas,plan,{makeCanvas});if(result.painted!==4)return result;
 for(const p of regions)copy(p,p.after);
 // Nonenumerable prevents dumping retained canvases through inspect JSON.
 Object.defineProperty(result,'qa',{value:qa,enumerable:false});return result;
}
export function createCitadelVergePreview(tex,qa){
 const size=tex?.getSize?.(),ctx=tex?.getContext?.();if(!size||!ctx||typeof tex.update!=='function'||!valid(qa,size.width,size.height))return null;
 const check=()=>{const {width,height}=tex.getSize();if(!valid(qa,width,height)||tex.getContext()!==ctx)throw Error('citadel atlas identity or dimensions changed');};
 const receive=on=>{check();ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';for(const p of qa.regions){const c=on?p.after:p.before;ctx.clearRect(p.x,p.y,c.width,c.height);ctx.drawImage(c,p.x,p.y);}}finally{ctx.restore();}tex.update(false);};
 let enabled=true;const state=()=>({enabled,texture:tex.name,width:qa.width,height:qa.height,regions:qa.regions.map(p=>[p.x,p.y,p.before.width,p.before.height])});
 return {state,switch(on){if(typeof on!=='boolean')throw Error('boolean required');check();if(on===enabled)return state();const prior=enabled;try{receive(on);enabled=on;return state();}catch(e){try{receive(prior);}catch(rollback){throw Error('citadel rollback failed: '+rollback.message,{cause:e});}throw e;}}};
}
