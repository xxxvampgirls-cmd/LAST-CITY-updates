// Pure visual sampling. Do not change the legacy camp's attack, XP, or timers.
export const isEnergyGolem=z=>z?.kind==='camp'&&z.name==='Энергоголем';
export function energyGolemClip(z,time,spawn){
 if(z.devMonsterClip)return z.devMonsterClip;
 if(z.hp<=0)return 'Death';
 if(z.flash>time)return 'HitReaction';
 if(z.swing>time-.09)return 'Attack';
 if(z.warning?.until>time)return 'Warning';
 if(spawn)return 'Respawn';
 if(z.monsterAction==='Walk'||z.monsterAction==='Run')return z.monsterAction;
 return 'Idle';
}
export const ENERGY_GOLEM_HEIGHT=68;
export const ENERGY_GOLEM_STRIDE=31;
export function energyGolemPhase(action,z,time,changed,spawn){
 const age=Math.max(0,time-changed);
 if(z.devMonsterClip)return Math.min(1,age/({Idle:2.6,Walk:1.1,Run:.77,Warning:.67,Attack:.42,HitReaction:.22,Respawn:1.1,Death:1.76}[action.replace(/^jungle-/,'')]||1));
 if(action==='Attack')return Math.max(0,Math.min(1,(time-z.swing+.34)/.42));
 if(action==='Respawn')return spawn?.phase??Math.min(1,age/1.1);
 if(action==='HitReaction')return Math.min(1,age/.22);
 if(action==='Warning')return Math.min(1,age/.68);
 return age/2.6%1;
}
