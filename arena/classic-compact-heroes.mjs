// Match-only assets. The original GLBs remain the default on desktop and the
// fallback on mobile; lobby previews and Evolution never use this selector.
const compactHeroes=new Set([
 'mayk','magnific_image-to-3d_WD4HkERcXe','voron','iskra','oni','zhbec',
 'nexia','magnific_image-to-3d_lJQ0Xsfgv9','krayn'
]);
export function heroLoadFiles(file,compact){
 const original=file+'.glb';
 return compact&&compactHeroes.has(file)?['classic-hero-mobile/'+original+(file==='iskra'?'?v=tanuki-scout1':'?v=1'),original]:[original];
}
export async function loadClassicHeroAsset(file,compact,load){
 const [first,original]=heroLoadFiles(file,compact);
 if(!original)return load(first);
 try{return await load(first)}catch{return load(original)}
}
