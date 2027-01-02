// Opt-in coherent combat package; explicit flags preserve individual A/B tests.
// No QA switches, gameplay stats or unsupported effects are enabled by this profile.
const FLAGS=new Set(['premiumEffectFactory','premiumContactAccent','premiumDuelArrival','premiumOniWave','premiumSakuraBloom','premiumLiveShield','premiumLiveHeal','premiumSakuraBlade']);
export function premiumCombatFlag(search,key){
 const q=search instanceof URLSearchParams?search:new URLSearchParams(search);
 if(q.has(key))return q.get(key)==='1';
 return FLAGS.has(key)&&q.get('premiumCombat')==='1'&&q.get('premiumEffectFactory')!=='0';
}


// NEXT6 is validated only in Sakura. Never infer unknown maps or enable QA flags.
const NEXT6_SAKURA=new Set(['jungleDebrisPool','jungleDebrisContact']);
export function next6SakuraFlag(search,key,worldIndex){
 return worldIndex===0&&NEXT6_SAKURA.has(key)&&(search instanceof URLSearchParams?search:new URLSearchParams(search)).get(key)==='1';
}
