import {edgeBandClear} from './nature-edge-band.mjs';
// Existing canvas only: asymmetric contact marks beneath actual selected donor plants.
// A full conservative disk is cleared; feather stays inside the ellipse.
export function paintTreeCompositionContacts(canvas,w,v,plan,atlas){
 const start=performance.now(),g=canvas.getContext('2d'),c=document.createElement('canvas');c.width=c.height=96;const b=c.getContext('2d'),sx=canvas.width/w.size,sy=canvas.height/w.size,tw=(atlas.naturalWidth||atlas.width)/4,th=(atlas.naturalHeight||atlas.height)/2;
 let count=0,bySpecies={};
 for(const group of plan.groups){for(const p of group.points){const rx=Math.min(10,p.r*.85),ry=rx*(p.asset==='flower'?.64:.48),r=Math.max(rx,ry);if(!edgeBandClear(w,v,{x:p.x,y:p.y,r:r+2}))continue;const tile=p.asset==='flower'?2:1;
  b.clearRect(0,0,96,96);b.globalCompositeOperation='source-over';b.drawImage(atlas,tw*(tile%4+.12),th*(Math.floor(tile/4)+.12),tw*.76,th*.76,0,0,96,96);b.globalCompositeOperation='destination-in';const grad=b.createRadialGradient(48,48,7,48,48,48);grad.addColorStop(0,'rgba(0,0,0,1)');grad.addColorStop(.48,'rgba(0,0,0,.8)');grad.addColorStop(1,'rgba(0,0,0,0)');b.fillStyle=grad;b.fillRect(0,0,96,96);b.globalCompositeOperation='source-over';
  g.save();g.scale(sx,sy);g.translate(p.x,p.y);g.rotate(p.angle||0);g.globalAlpha=p.asset==='flower'?.41:.34;g.drawImage(c,-rx,-ry,rx*2,ry*2);g.restore();count++;bySpecies[group.species]=(bySpecies[group.species]||0)+1;
 }}
 return {count,bySpecies,extraTextures:0,extraDraws:0,temporaryBytes:96*96*4,ms:performance.now()-start};
}
