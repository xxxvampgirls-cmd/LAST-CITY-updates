// Classic 3000 arena. Each authored ridge has a tactical counterpart on the
// other bank. Pick the nearest legal footprint to each control point.
function citadelPlan({size:S,paths,cross,camps,bases,towers,bosses,river}) {
 const rocks=[],bush=[],mirror=p=>({...p,x:S-p.x,y:S-p.y});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function clearance(p,lines){
  let d=Infinity;
  for(const line of lines)for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],x=b.x-a.x,y=b.y-a.y;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
   d=Math.min(d,Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y));
  }
  return d;
 }
 const sites=[...camps,...bases,...towers,...bosses];
 function valid(p,cover){
  const edge=cover?p.r:p.r*1.55;
  return Math.min(p.x,p.y,S-p.x,S-p.y)>edge+28 &&
   clearance(p,paths)>edge+69 && clearance(p,cross)>edge+(cover?6:27) &&
   (!river||Math.abs(river.bank(p.x,p.y))>edge+52) &&
   sites.every(o=>dist(o,p)>edge+({camp:73,tower:52,base:160}[o.kind]||128)) &&
   rocks.every(o=>dist(o,p)>o.r+p.r+(cover?8:52)) &&
   bush.every(o=>dist(o,p)>o.r+p.r+10);
 }
 function pair(x,y,r,zone,cover=false){
  for(let k=0;k<56;k++){
   const a=k*2.399963,d=Math.sqrt(k)*(cover?12:18);
   const p={x:x+d*Math.cos(a),y:y+d*Math.sin(a),r,zone};
   const q=mirror(p);
   if(dist(p,q)<r*2+60||!valid(p,cover)||!valid(q,cover))continue;
   (cover?bush:rocks).push(p,q);return;
  }
 }
 // Groups curve around camps, leaving their entrances on opposite sides.
 const ridges={
  blossom:[[510,2370],[605,2260],[755,2140],[892,2090],[1070,2260],[1190,2320],[1320,2400]],
  bamboo:[[510,1810],[560,1670],[620,1510],[755,1430],[830,1310],[970,1220],[500,1080],[620,1010]],
  ruins:[[592,735],[700,603],[902,537],[1035,593],[1090,743],[1230,816],[1320,940]],
  canyon:[[1540,527],[1670,619],[1770,740],[1820,890],[1890,1030],[2030,837],[2160,673]],
  shrine:[[705,1150],[814,1010],[1000,1030],[1110,1130],[1030,1370],[1090,1630],[1200,1780]]
 };
 for(const [zone,line] of Object.entries(ridges))
  line.forEach(([x,y],i)=>pair(x*S/3000,y*S/3000,[38,32,42,36][i%4],zone));
 // Lane shoulders and bridge exits are ambush sites, not roadblocks.
 for(const line of paths.slice(0,2))for(let j=1;j<line.length;j++){
  const a=line[j-1],b=line[j],length=dist(a,b);
  if(length<300)continue;
  for(let k=0;k<length/570;k++){
   const t=(k+.5)/Math.ceil(length/570),sign=(k+j)%2?1:-1;
   pair(a.x+(b.x-a.x)*t+sign*(b.y-a.y)*130/length,a.y+(b.y-a.y)*t-sign*(b.x-a.x)*130/length,49,'cover',true);
  }
 }
 for(const o of [...camps.filter(c=>c.owner===0),bosses[0]]){
  for(const sign of [-1,1])pair(o.x+sign*145,o.y-sign*82,45,'cover',true);
 }
 return {rocks,bush};
}
