// Exact existing plasma camp outer annulus. No tactical ring/rune/anchor edits.
const OUTER_PATTERN=[36.4,39.3,37.0,40.1,36.8,38.2];
const P=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
export function plasmaSocketProfile(actor,enabled){
 const p=actor?.home??actor;if(!enabled||!actor||!p||!((actor.owner===0&&p.x===830&&p.y===712)||(actor.owner===1&&p.x===2170&&p.y===2288))||!(actor.name==='Плазмозверь'||actor.species==='plasmabeast'))return null;
 const radii=[],stone=[],moss=[],inner=[];
 for(let i=0;i<36;i++){
  const a=i*P/36,sector=Math.floor(i/6),mid=i%6;
  // Every outer cue sits at multiples of 60 degrees +/- about 14 degrees.
  // Preserve original radius in all five supporting samples around each cue.
  const outer=mid===3?OUTER_PATTERN[sector]:41;
  const joint=Math.min(outer-1.2,34.7+2.5*(.5+.5*Math.sin(a*3+.45))+1.4*(.5+.5*Math.cos(a*5-1.2)));
  radii.push({outer,joint});
  const weather=.5+.5*Math.sin(a*5+.9)*Math.cos(a*3-.2),m=.5+.5*Math.sin(a*2.7-1.1); // source spatial variation only
  const mix=(x,y,t)=>x+(y-x)*t;
  inner.push([.22+.034*weather,.21+.024*weather,.27+.027*weather]);
  stone.push([mix(.34,.46,weather),mix(.32,.43,weather),mix(.26,.35,weather)]);
  moss.push([mix(.39,.29,m),mix(.39,.43,m),mix(.28,.22,m)]);
 }
 return {radii,stone,moss,inner};
}
export function plasmaSocketFaceColors(data,start,colors){for(let j=0;j<colors.length;j++)for(let k=0;k<3;k++)data.colors[(start+j)*4+k]=clamp(colors[j][k]);}
