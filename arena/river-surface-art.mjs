// Versioned shallow-water pigment/bed experiment. Never writes positions,
// indices, water width, terrain elevation, collision or route data.
import {channelOutline} from './nature-landscape-composition.mjs';
export const RIVER_VERSION='1.0.0';
export const riverPalette=Object.freeze({
 A:[[0,[178,173,144]],[.10,[154,173,153]],[.20,[111,153,143]],[.34,[86,134,134]],[.50,[74,121,127]],[.66,[86,134,134]],[.80,[111,153,143]],[.90,[154,173,153]],[1,[178,173,144]]],
 B:[[0,[175,171,144]],[.10,[148,172,151]],[.20,[114,154,142]],[.34,[86,134,130]],[.50,[73,119,125]],[.66,[86,134,130]],[.80,[114,154,142]],[.90,[148,172,151]],[1,[175,171,144]]],
 C:[[0,[181,172,139]],[.10,[154,174,152]],[.20,[110,156,143]],[.34,[89,139,137]],[.50,[78,129,137]],[.66,[89,139,137]],[.80,[110,156,143]],[.90,[154,174,152]],[1,[181,172,139]]]
});
const tau=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function paletteAt(p,u){u=clamp(u);for(let i=1;i<p.length;i++)if(u<=p[i][0]){const [a,c]=p[i-1],[b,d]=p[i],t=smooth((u-a)/(b-a));return [c[0]+(d[0]-c[0])*t,c[1]+(d[1]-c[1])*t,c[2]+(d[2]-c[2])*t]}return p.at(-1)[1]}
export function riverPigmentPixels(W,H,profile){
 const p=riverPalette[profile];if(!p||!Number.isInteger(W)||!Number.isInteger(H)||W<2||H<2)throw Error('Unknown water art profile or invalid dimensions');
 const px=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++){
  const v=y/H,shoreWarp=.012*Math.sin(tau*(3*v+.2))+.009*Math.sin(tau*(7*v+.51));
  for(let x=0;x<W;x++){
    const u=x/(W-1),q=u-.5,edge=Math.abs(q)*2,t=profile==='A'?u:clamp(u+shoreWarp*(.3+edge*.7));
    const rgb=paletteAt(p,t);
    // Multi-scale periodic current, with elongated coloured reflections and
    // broken shallow caustics rather than a continuous horizontal dark line.
    const body=profile==='A'?0:(Math.sin(tau*(u*11+v*2+.12*Math.sin(tau*v*3)))*2.9+Math.sin(tau*(u*29-v*5))*1.9+Math.sin(tau*(u*5+v*7)))*(.65+.5*edge);
    const ripple=(.5+.5*Math.sin(tau*(u*16.4+v*5+.16*Math.sin(tau*(v*9+u*2)))))**5;
    const shallow=smooth((edge-.35)/.5);
    const reflect=profile==='C'?8*ripple*(.25+.75*shallow):profile==='B'?4.6*ripple*(.2+.8*shallow):0;
    const i=(y*W+x)*4;px[i]=rgb[0]+body+reflect*.92;px[i+1]=rgb[1]+body+reflect;px[i+2]=rgb[2]+body+reflect*.9;px[i+3]=255;
  }
 }return px
}
const outlines=[[54,9],[51,8],[48,7],[45,6],[41,5],[37,4],[32,3.5],[26,2.8],[19,2],[11,1.2]];
const old=['#526d4940','#6b7b5268','#93956c9a','#adab80a5','#9b9d7bd0','#819487','#65897e','#527b75','#3b6465','#345660'];
const earthy=['#5f785040','#7b865868','#9fa16c9a','#b5af83a5','#a8a585d0','#8f9d83','#819683','#69877e','#5c7772','#536e69'];
const brighter=['#62794e40','#7f8e5968','#a6a66d9a','#bdb48aa5','#b1aa85d0','#98a58a','#8b9d84','#768f82','#65827d','#5b7778'];
export function riverbedPlan(v,profile){if(!riverPalette[profile])throw Error('Unknown profile');const colors=profile==='A'?old:profile==='B'?earthy:brighter;return outlines.map(([r,a],i)=>({color:colors[i],points:channelOutline(v,r,a)}))}
export function paintRiverbed(g,v,profile){for(const {color,points} of riverbedPlan(v,profile)){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=color;g.fill()}}
