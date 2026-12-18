// Visual decisions only. No damage, cooldown, movement or path changes.
const sq=(ax,ay,bx,by)=>(ax-bx)**2+(ay-by)**2;
export const createCastContext=id=>({id,intent:'idle',rest:0,restAt:null,threat:Infinity,hpRatio:1,
  low:false,blocked:false,win:false,killedRecently:false,hitStrength:0,companion:null,
  nearFox:false,startedAt:null});
export function updateCastContext(c,h,enemy,fox,t,win,vx=h.speedX||0,vy=h.speedY||0){
  const ready=flag=>Number.isFinite(flag)&&flag>t;
  const speed=h.walk>t?Math.hypot(vx,vy):0, move=h.walk>t&&(speed>2||(!vx&&!vy));
  c.hpRatio=Math.max(0,Math.min(1,(h.hp||0)/(h.max||1)));
  c.low=c.hpRatio<(c.low?.30:.24);
  c.threat=enemy&&enemy.hp!==0?Math.sqrt(sq(h.x,h.y,enemy.x,enemy.y)):Infinity;
  c.blocked=ready(h.shield);
  c.win=!!win;
  c.hitStrength=ready(h.recoilUntil)?h.personalityImpact||.3:0;
  c.killedRecently=ready(h.lastHeroKoAt+2.6);
  c.nearFox=!!fox?.visible&&sq(h.x,h.y,fox.x,fox.y)<=39**2&&!['startled','crouch','run','whimper'].includes(fox.pose);
  c.companion=c.nearFox?fox.pose||'idle':null;
  const quiet=!move&&!c.blocked&&!ready(h.strikeEnd)&&!ready(h.castUntil)&&!ready(h.recoilUntil)
    &&!ready(h.dashMotion?.end)&&!ready(h.spawnEnd)&&c.threat>Math.max(150,(h.spec?.range||100)+16);
  if(c.restAt==null)c.restAt=t;
  if(!quiet)c.restAt=t;
  c.rest=Math.max(0,t-c.restAt);
  const facing=(vx*Math.cos(h.angle||0)+vy*Math.sin(h.angle||0))/Math.max(1,speed);
  const petWindow=c.rest>3&&((c.rest+c.id*.85)%8.8)<1.7;
  const intent=h.hp<=0?'death':ready(h.spawnEnd)?'spawn':ready(h.dashMotion?.end)?'dash':
    ready(h.castUntil)?'cast':ready(h.strikeEnd)?'strike':c.hitStrength?'recover':
    win?'victory':move?(c.low?'hurt':facing<-.48?'retreat':speed>105?'run':'walk'):
    c.blocked||c.threat<Math.max(100,(h.spec?.range||100)+6)?'guard':Number.isFinite(c.threat)?'alert':
    c.nearFox&&petWindow?'pet':'idle';
  if(intent!==c.intent||c.startedAt==null){c.intent=intent;c.startedAt=t;}
  return c;
}
