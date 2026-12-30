import {clearWestGardenPigment} from './western-precinct-garden.mjs';
import {precinct,approach} from './sakura-recipes.mjs';

// Existing 044 plan is authoritative. Resample by arc length, never move entrances.
export function fromGarden(w,v,plan,{hero=48,blocked, ...style}={}){
  if(w.index!==0||!plan.routes?.length||typeof blocked!=='function')throw Error('need Sakura plan and exclusion test');
  const sites=[];
  for(const [i,{points}] of plan.routes.entries()){
    const lengths=points.slice(1).map((p,j)=>Math.hypot(p.x-points[j].x,p.y-points[j].y));
    const total=lengths.reduce((a,b)=>a+b,0);
    const raw=approach([{x:0,y:0},{x:total,y:0}],hero);
    for(const site of raw){
      let d=site.x,j=0;
      while(j<lengths.length-1&&d>lengths[j])d-=lengths[j++];
      if(!lengths[j])continue;
      const p=points[j],q=points[j+1],dx=(q.x-p.x)/lengths[j],dy=(q.y-p.y)/lengths[j];
      sites.push({...site,id:site.id+i*1000,x:p.x+dx*d-dy*site.y,y:p.y+dy*d+dx*site.y,
        angle:Math.atan2(-dx,dy)});
    }
  }
  return precinct({...style,hero,sites,height:(x,y)=>v.height(x,y),allow:(x,y,r,kind)=>
    clearWestGardenPigment(w,v,{x,y},r)&&!blocked(x,y,r,kind)});
}
