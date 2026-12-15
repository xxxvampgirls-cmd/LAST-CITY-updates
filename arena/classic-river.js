function riverLayout(w){
  const S=w.size;
  const bend=t=>Math.exp(-(((t-.34)/.102)**2));
  const offset=t=>70*(bend(1-t/S)-bend(t/S))+Math.sin(4*Math.PI*t/S)*Math.min(52,S*.026)+Math.sin(10*Math.PI*t/S)*8;
  function stream(t) {const d=offset(t);return {x:t+d,y:t-d};}
  function bank(x,y) {return (x-y-2*offset((x+y)*.5))*Math.SQRT1_2;}
  const bridges=[];
  for (const line of w.paths) {
    for(let k=1;k<line.length;k++) {
      let p=line[k-1],q=line[k],a=bank(p.x,p.y),b=bank(q.x,q.y);
      if(a*b>0)continue;
      const dir=Math.atan2(q.y-p.y,q.x-p.x),c=Math.cos(dir),s=Math.sin(dir);
      for(let j=0;j<12;j++){
        const m={x:(p.x+q.x)*.5,y:(p.y+q.y)*.5};
        if(bank(m.x,m.y)*a>0)p=m;else q=m;
      }
      bridges.push({x:q.x,y:q.y,c,s,dir});
      break;
    }
  }

  function blocked(x,y){
    if(Math.abs(x-y)>370)return false;
    const d=Math.abs(bank(x,y));
    if(d>95)return false;
    for(const p of bridges){
      const dx=x-p.x,dy=y-p.y,l=Math.abs(dx*p.c+dy*p.s),r=Math.abs(dx*p.s-dy*p.c);
      if(l<84&&r<50)return r>32;
    }
    return d<35;
  }
  return {bank,stream,bridges,blocked};
}
let river=null;
function crossesWater(a,b){
 if(!river)return false;
 const A=a.x-a.y,B=b.x-b.y;
 if(A>370&&B>370||A<-370&&B<-370)return false;
 const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/12);
 for(let j=1;j<=n;j++)if(river.blocked(a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n))return true;
 return false
}
