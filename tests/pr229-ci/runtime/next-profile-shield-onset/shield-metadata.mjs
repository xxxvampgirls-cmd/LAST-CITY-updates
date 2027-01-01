// Source-only patch generator. Exact .11.4 index, no live file edits.
import crypto from 'node:crypto';
export const BASE_SHA='22706d3985f7ded72436b8d17f4a1e2716ec672a56639284ab16fa028b6ba8e7';
export function proposeShieldMetadata(source){
 const bytes=Buffer.from(source);
 if(crypto.createHash('sha256').update(bytes).digest('hex')!==BASE_SHA)throw Error('exact published .11.4 index required');
 let s=bytes.toString('utf8');
 const replace=(a,b)=>{if(s.split(a).length!==2)throw Error('inexact producer anchor');s=s.replace(a,b)};
 replace(" fx.push({a:{x:h.x,y:h.y},mode:'ultimate',style:heroStyle(h),angle:h.angle,cone:a.cone,reach:reach,windup:delay,life:length,max:length});",
 " const ultimateFx={a:{x:h.x,y:h.y},mode:'ultimate',style:heroStyle(h),angle:h.angle,cone:a.cone,reach:reach,windup:delay,life:length,max:length};fx.push(ultimateFx);");
 replace("if(a.shield)h.shield=Math.max(h.shield??0,time+p.shield);if(a.team)for(let ally of heroes)",
 "if(a.shield){const previousShieldEnd=h.shield??0;h.shield=Math.max(previousShieldEnd,time+p.shield);if(idx===0&&artParams.get('premiumEffectFactory')==='1'&&Number.isFinite(previousShieldEnd)&&Number.isFinite(h.shield)&&h.shield>previousShieldEnd&&h.shield>time){ultimateFx.visualMeta={selfShield:{kind:'shield-status-start-or-extend',source:'heroUltimate',ownerId:index,team:h.team,born:time,previousEnd:previousShieldEnd,end:h.shield}};}}if(a.team)for(let ally of heroes)");
 // The copy is the only render-facing record; no new event or queue.
 replace("if(combat)combatFx.push({...f,life:f.life/f.max});",`if(combat){const q={...f,life:f.life/f.max},m=f.visualMeta?.selfShield;if(idx===0&&artParams.get('premiumEffectFactory')==='1'&&m?.source==='heroUltimate'&&Number.isInteger(m.ownerId)){const h=heroes.find(h=>h.team*5+h.i===m.ownerId);if(h&&alive(h)&&nearScreen(h)&&!hidden(h)&&duelSameSpace(player,h)&&(h.team===side||visibleTarget(h))&&h.team===m.team&&Number.isFinite(h.shield)&&h.shield===m.end&&h.shield>time)q.selfShieldView={id:m.ownerId,team:h.team,x:h.x,y:h.y,now:time,end:h.shield};}combatFx.push(q);}`);
 return s;
}
