// Owner-requested alternative to dark blue; existing lacquer wear, crest and
// emission masks remain exact, not a replacement model or new face geometry.
export const bytesHash=bytes=>{let h=2166136261;for(const x of bytes)h=Math.imul(h^x,16777619)>>>0;return h.toString(16).padStart(8,'0')};
export function isBlueLacquer(x,y,r,g,b){
 return ((y<64&&(x<64||x>=128))||(y>=64&&y<128&&x<64))&&b-r>30&&g-r>22&&r>40
}
export function ceramicPalette(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==256*256*4||bytesHash(bytes)!=='c4e6794d')throw Error('exact original minion atlas required');
 const out=new Uint8Array(bytes);let changed=0;
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  const i=4*(x+256*y),r=bytes[i],g=bytes[i+1],b=bytes[i+2];
  if(!isBlueLacquer(x,y,r,g,b))continue;
  // Pale warm celadon porcelain. Keep every channel's original variation
  // rather than flattening texture. No emissive body or extra texture.
  out[i]=r+97;out[i+1]=g+48;out[i+2]=b+2;changed++
 }
 if(changed!==15094)throw Error('original blue lacquer mask drift: '+changed);
 return out
}
