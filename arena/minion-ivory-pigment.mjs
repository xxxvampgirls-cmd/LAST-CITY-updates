// Original owner-approved atlas. Only blue lacquer pixels in team-zero
// paint islands change; enemy crimson, steel, sakura badge, all eye pixels,
// scratches, alpha and UVs are preserved. One startup in-place pass.
const SIZE=256,bytes=SIZE*SIZE*4;
const hash=a=>{let h=2166136261;for(const x of a)h=Math.imul(h^x,16777619)>>>0;return h};
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
export function applyIvoryMinionLacquer(albedo,eyes){
 if(!(albedo instanceof Uint8Array)||!(eyes instanceof Uint8Array)||albedo.length!==bytes||eyes.length!==bytes||hash(albedo)!==ALBEDO||hash(eyes)!==EYES)return {ok:false,changed:0,reason:'exact authored 256px atlas differs'};
 let changed=0;
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  // Authored paint islands: first column lacquer both rows and blue
  // team paint in badge/corner top row. Never alter the center steel or
  // emissive energy tiles, and protect actual emission mask.
  const paint=x<64||y<64&&x>=128;if(!paint)continue;
  const i=(y*256+x)*4,r=albedo[i],g=albedo[i+1],b=albedo[i+2];
  if(eyes[i]||eyes[i+1]||eyes[i+2]||!albedo[i+3]||b<=r*1.18||b<=g*1.025||b<60)continue;
  const l=.2126*r+.7152*g+.0722*b;
  // Warm parchment gold: increase local tonal separation rather than
  // just tinting blue. Preserve the dark scratches, all eye pixels and
  // rival crimson; this is lit albedo only, not emissive.
  albedo[i]=clamp(193+1.4*(l-135));albedo[i+1]=clamp(177+1.4*(l-135));albedo[i+2]=clamp(145+1.25*(l-135));
  changed++;
 }
 return {ok:true,changed,reason:null,palette:'warm parchment gold lacquer / unchanged red rival and cyan eyes'};
}
const ALBEDO=0xc4e6794d,EYES=0x1688c475;
