// Attach to the original rigid Head node. Local +Z is up and -Y faces forward.
const poses={
 idle:[0,1,.95,1], walk:[.04,.90,1,1.05], attack:[.34,.59,1.13,1.55],
 hurt:[-.39,.33,.77,.82], low:[-.21,.68,.86,.70], dead:[0,.055,1,.14],
 victory:[-.1,.86,1.16,1.42]
}
export function expression(state,time){
 const action=state.hp<=0?'dead':state.damaged?'hurt':state.victory?'victory':
   state.attacking?'attack':state.hp<=.25*state.max?'low':state.moving?'walk':'idle'
 const [angle,openness,width,gain]=poses[action]
 const blink=action==='idle'||action==='walk'?Math.min(1,.08+Math.abs(time%3.71-1.82)*13):1
 return {action,angle,open:openness*blink,width,gain:gain*(1+.05*Math.sin(time*4))}
}
export function bindFace(nodes){
 const pairs=[-1,1].map(sign=>{
   const eye=nodes.get('LED'+sign),brow=nodes.get('Brow'+sign)
   if(!eye||!brow)throw Error('missing retro attachment')
   return {eye,brow,sign,rest:brow.position.z}
 })
 let tilt=0,open=1,width=1,gain=1
 return (state,time,dt)=>{
   const target=expression(state,time),k=1-Math.exp(-Math.max(0,dt)*31)
   tilt+=(target.angle-tilt)*k;open+=(target.open-open)*k
   width+=(target.width-width)*k;gain+=(target.gain-gain)*k
   for(const {eye,brow,sign,rest} of pairs){
     eye.scaling.z=open;eye.scaling.x=width
     if(eye.material)eye.material.emissiveIntensity=gain
     const a=-sign*tilt*.5
     brow.rotationQuaternion.set(0,Math.sin(a),0,Math.cos(a))
     brow.position.z =rest+.00046*(open-1)
   }
   return target.action
 }
}
