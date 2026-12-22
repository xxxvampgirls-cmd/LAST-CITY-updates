/* Classic Sakura visual-only time of day. Pure, deterministic match-time sampling. */
export const CYCLE_SECONDS=480;
const DAY={
 sky:[.24,.38,.38],hemiColor:[219/255,238/255,1],ground:[.39,.43,.46],
 hemiIntensity:.74,sunColor:[1,.924,.792],sunDirection:[.45,-.9,.35],sunIntensity:.82,
 waterTint:[1,1,1],waterGlow:[.012,.045,.051],lamp:0,firefly:0,mist:0,audioNight:0
};
const DAWN={
 sky:[.38,.35,.40],hemiColor:[.86,.91,1],ground:[.43,.43,.48],
 hemiIntensity:.78,sunColor:[1,.78,.56],sunDirection:[.92,-.32,.22],sunIntensity:.92,
 waterTint:[1,.89,.83],waterGlow:[.045,.047,.05],lamp:.38,firefly:.1,mist:.72,audioNight:.3
};
const SUNSET={
 sky:[.38,.24,.31],hemiColor:[.79,.84,.98],ground:[.36,.40,.48],
 hemiIntensity:.76,sunColor:[1,.63,.40],sunDirection:[-.93,-.34,.21],sunIntensity:.95,
 waterTint:[1,.82,.70],waterGlow:[.040,.031,.038],lamp:.65,firefly:.35,mist:.04,audioNight:.50
};
const NIGHT={
 sky:[.12,.19,.30],hemiColor:[.69,.81,1],ground:[.29,.36,.52],
 hemiIntensity:.68,sunColor:[.57,.76,1],sunDirection:[-.48,-.74,-.40],sunIntensity:.54,
 waterTint:[.61,.80,1],waterGlow:[.013,.030,.080],lamp:1,firefly:1,mist:0,audioNight:1
};
const keys=[[0,DAWN],[70,DAY],[220,DAY],[300,SUNSET],[370,NIGHT],[430,NIGHT],[480,DAWN]];
const mix=(a,b,t)=>a+(b-a)*t;
function atKey(p,phase){return {...Object.fromEntries(Object.entries(p).map(([k,v])=>[k,Array.isArray(v)?v.slice():v])),phase};}
export function dayNightAt(seconds=0,mode='dynamic'){
 if(mode==='day')return atKey(DAY,'day');
 if(mode==='night')return atKey(NIGHT,'night');
 const t=((Number.isFinite(seconds)?seconds:0)%CYCLE_SECONDS+CYCLE_SECONDS)%CYCLE_SECONDS;
 const phase=t<60||t>=460?'dawn':t<260?'day':t<340?'sunset':'night';
 let i=0;while(i<keys.length-2&&t>=keys[i+1][0])i++;
 const [a,A]=keys[i],[b,B]=keys[i+1],q=(t-a)/(b-a),f=q*q*(3-2*q),result={};
 for(const k of Object.keys(DAY)){const x=A[k],y=B[k];result[k]=Array.isArray(x)?x.map((n,j)=>mix(n,y[j],f)):mix(x,y,f);}
 result.phase=phase;return result;
}
