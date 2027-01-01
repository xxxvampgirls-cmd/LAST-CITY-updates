const assert=require('node:assert/strict'),crypto=require('node:crypto');
const blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
module.exports=function transform(b){
 assert.equal(blob(b),'9676c4f272f9259b829019ce839099a242a614c7','exact .11.4 engine source drift');
 let s=b.toString('utf8');
 const edits=[
 ["let natureHeroFill=settings.get('natureHeroFill')!=='0';","let ownerCoverContrast=settings.get('ownerCoverContrast')==='1';window.engine2OwnerCoverContrastSwitch=on=>{ownerCoverContrast=Boolean(on)};let natureHeroFill=settings.get('natureHeroFill')!=='0';"],
 ["natureContrast.update(h.id,h,skySample?.moonStrength,previewSakuraMap&&natureHeroFill&&natureNightEnabled&&settings.get('nature2')==='1');","natureContrast.update(h.id,h,skySample?.moonStrength,previewSakuraMap&&natureHeroFill&&natureNightEnabled&&settings.get('nature2')==='1',ownerCoverContrast);"]
 ];
 for(const[a,c]of edits){assert.equal(s.split(a).length,2,'source anchor drift');s=s.replace(a,c)};let reversed=s;for(const[a,c]of edits.reverse())reversed=reversed.replace(c,a);assert.equal(reversed,b.toString('utf8'));return Buffer.from(s);
}
