// One preallocated additive batch. Pairs of blade sockets are sampled after skeletal updates.
export function premiumEffects(B,scene){
 const V=B.Vector3,max=4096,P=new Float32Array(max*3),C=new Float32Array(max*4),U=new Float32Array(max*2)
 const I=new Uint16Array(max/4*6)
 for(let i=0;i<max/4;i++){
   const v=i*4
   I.set([v,v+1,v+2,v,v+2,v+3],i*6)
 }
 const mesh=new B.Mesh('Sakura action batch',scene)
 mesh.setVerticesData('position',P,true);mesh.setVerticesData('color',C,true);mesh.setVerticesData('uv',U,true)
 mesh.setIndices(I);mesh.alwaysSelectAsActiveMesh=true;mesh.isPickable=false
 const mat=new B.ShaderMaterial('Sakura light strokes',scene,{
   vertexSource:`precision highp float;
   attribute vec3 position;attribute vec4 color;attribute vec2 uv;
   uniform mat4 worldViewProjection;varying vec4 c;varying vec2 t;
   void main(){gl_Position=worldViewProjection*vec4(position,1.);c=color;t=uv;}`,
   fragmentSource:`precision highp float;varying vec4 c;varying vec2 t;
   void main(){float f=t.x>2.?abs(t.y):length(t);
   float a=1.-smoothstep(.0,1.,f);vec3 rgb=c.rgb*(.48*a+1.5*pow(a,5.));
   gl_FragColor=vec4(rgb*c.a,1.);}`
 },{attributes:['position','color','uv'],uniforms:['worldViewProjection'],needAlphaBlending:true})
 mat.alphaMode=B.Engine.ALPHA_ONEONE;mat.disableDepthWrite=true;mat.backFaceCulling=false
 mesh.material=mat
 // Keep Babylon vertex buffers at full capacity. Reuse prefix views by quad count.
 const streams=['position','uv','color'].map((key,i)=>({
   buffer:mesh.getVertexBuffer(key),data:[P,U,C][i],stride:[3,2,4][i],views:[]
 }))
 const history=Array.from({length:20},()=>({base:new V(),tip:new V(),time:0}))
 const blue=[.09,.74,1],gold=[1,.45,.09],pink=[1,.19,.43],white=[.92,1,1]
 let count=0,cursor=0,n=0,prior=-Infinity
 function vertex(x,y,z,rgb,a,u,v){
   P[n*3]=x;P[n*3+1]=y;P[n*3+2]=z
   C[n*4]=rgb[0];C[n*4+1]=rgb[1];C[n*4+2]=rgb[2];C[n*4+3]=a
   U[n*2]=u;U[n*2+1]=v;n++
 }
 function band(a,b,c,d,color,alpha){
   vertex(a.x,a.y,a.z,color,alpha,3,-1);vertex(b.x,b.y,b.z,color,alpha,3,1)
   vertex(c.x,c.y,c.z,color,alpha,3,1);vertex(d.x,d.y,d.z,color,alpha,3,-1)
 }
 const a=new V(),b=new V(),c=new V(),d=new V()
 function sprite(x,y,z,w,h,color,opacity,angle=0){
   const s=Math.sin(angle),k=Math.cos(angle)
   for(let i=0;i<4;i++){
     const u=i===0||i===3?-1:1,v=i<2?-1:1
     const dx=u*w*k-v*h*s,dy=u*w*s+v*h*k
     const m=scene.activeCamera.getWorldMatrix().m
     vertex(x+dx*m[0]+dy*m[4],y+dx*m[1]+dy*m[5],z+dx*m[2]+dy*m[6],color,opacity,u,v)
   }
 }
 function ring(o,r,width,color,alpha,tilt,from=0,span=6.2831853){
   const dot=(q,t,l)=>q.copyFromFloats(o.x+l*Math.cos(t),o.y+l*Math.sin(t)*Math.sin(tilt),o.z+l*Math.sin(t)*Math.cos(tilt))
   for(let i=0;i<64;i++){
     const t=from+span*i/64,u=t+span/64
     band(dot(a,t,r-width),dot(b,t,r+width),dot(c,u,r+width),dot(d,u,r-width),color,alpha)
   }
 }
 function sample(base,tip,time){
   if(!Number.isFinite(base.x+base.y+base.z+tip.x+tip.y+tip.z+time))throw Error('invalid blade')
   if(time<prior||time-prior>.12||count&&V.DistanceSquared(history[(cursor+19)%20].tip,tip)>2.25)count=0
   if(time===prior)return
   const h=history[cursor];h.base.copyFrom(base);h.tip.copyFrom(tip);h.time=time
   cursor=(cursor+1)%20;count=Math.min(20,count+1);prior=time
 }
 const ground=new V(),center=new V(),petal=new V()
 function draw(time,hit,age,guard,night,wind=time){
   n=0
   for(let i=1;i<count;i++){
     const x=history[(cursor+20-i)%20],y=history[(cursor+19-i)%20],fade=1-(time-y.time)/.29
     if(fade<=0)break
     band(x.base,x.tip,y.tip,y.base,blue,fade*.42)
     V.LerpToRef(x.base,x.tip,.84,a);V.LerpToRef(y.base,y.tip,.84,b)
     band(a,x.tip,y.tip,b,white,fade*.94)
   }
   if(age>=0&&age<.75){
     const f=age/.75,e=1-f,q=Math.exp(-age*12)
     ground.copyFromFloats(hit.x,.035,hit.z)
     ring(ground,.18+1.9*(1-e*e),.025+.12*f,blue,e,0)
     ring(ground,.13+1.45*(1-e*e),.018,gold,.78*e,0)
     sprite(hit.x,hit.y,hit.z,.58,.58,gold,q*1.9)
     sprite(hit.x,hit.y,hit.z,1.3,.052,white,q*2.4,.28)
     sprite(hit.x,hit.y,hit.z,.042,.75,pink,q*1.4,.28)
     for(let j=0;j<52;j++){
       const t=j*2.39996,s=1.3+(j%7)*.48,distance=s*age*(1-f*.32)
       const y=hit.y+Math.sin(t)*distance-3.5*age*age
       if(y>.01)sprite(hit.x+Math.cos(t)*distance,y,hit.z+Math.sin(j*17)*distance*.48,
          (.05+j%4*.023)*e,.014*e,j%3?gold:blue,e,t)
     }
   }
   if(guard>0){
     center.copyFromFloats(0,1.08,0)
     ring(center,1.09,.052,blue,guard,.97)
     ring(center,1.02,.018,white,guard*.55,.97)
     // Six separate petals on the ward, with a clear centre for the silhouette.
     for(let j=0;j<6;j++){
       const t=time*1.25+j*Math.PI/3+.34
       petal.copyFromFloats(1.08*Math.cos(t),1.08+.891*Math.sin(t),.61*Math.sin(t))
       sprite(petal.x,petal.y,petal.z,.14,.037,white,.94*guard,t)
       sprite(petal.x,petal.y,petal.z,.047,.11,blue,guard,t)
     }
     for(let j=0;j<6;j++)ring(center,1.15,.025,gold,.78*guard,.97,time*1.25+j*Math.PI/3,.68)
   }
   for(let j=0;j<40;j++){
     const t=wind+j*12.45,y=3.3-((wind*.41+j*.78)%3.3)
     const x=Math.sin(j*4.36)*4.8+Math.sin(t)*.29
     sprite(x,y,.24+j%8*.57,.017+.01*Math.cos(t*3),.044,pink,.44+.12*Math.sin(t),t*2)
   }
   for(const [x,z,f] of api.lanterns){
     sprite(x,1.36*f,z-.26*f,.87*f,.93*f,gold,night*.39)
     sprite(x,.021,z,1.55*f,.21*f,gold,night*.23)
   }
   if(night>0)for(let j=0;j<28;j++){
     const t=j*2.4+wind*.25,x=Math.sin(t)*(2.2+j%4*.49),y=.35+(j%6)*.36+.18*Math.sin(j+wind)
     sprite(x,y,2+Math.cos(t)*1.4,.052,.052,j%3?pink:gold,night*(.6+.35*Math.sin(t*3)))
   }
   return flush()
 }
 const sockets=new WeakMap(),origin=new V()
 // Use only already visible simulation packets. No targeting, damage or clock mutation.
 function live(v,rigs,height){
   n=0
   const flags=new Set(),time=v.time
   for(const e of v.combatFx||[]){
     if(e.mode!=='ultimate'||!e.a||!Number.isFinite(e.a.x+e.a.y+e.life+e.max+e.reach+e.windup)||e.life<=0||e.life>1||e.reach<=0||e.max<=e.windup||n+320>max)continue
     const age=(1-e.life)*e.max,warm=age<e.windup
     const t=warm?age/e.windup:(age-e.windup)/(e.max-e.windup)
     const x=e.a.x,z=e.a.y,angle=Number.isFinite(e.angle)?e.angle:0,r=Math.min(225,e.reach)*(warm?.16+.18*t:.34+.66*t*(2-t))
     origin.set(x,height(x,z)+3,z)
     const arc=e.cone?Math.PI*.62:2*Math.PI
     ring(origin,r,1.2+2*t,warm?gold:pink,warm?.36+t*.35:1-t,0,angle-arc/2,arc)
     for(let i=0;i<16;i++){
       const u=angle+arc*((i+.5)/16-.5),d=r*(.68+.3*Math.sin(i*7+time*4))
       sprite(x+d*Math.cos(u),origin.y+6+Math.sin(t*Math.PI)*(9+i%5*3),z+d*Math.sin(u),1.5,5,gold,1-t*.85,u+t)
     }
     flags.add(warm?'windup':'ultimate')
   }
   // Secondary accents follow the real ray endpoints and terrain, never predict a hit.
   for(const e of v.combatFx||[]){
     if(!e.a||!e.b||e.mode||!(e.w>0&&e.life>0&&e.life<=1)||n+24>max)continue
     const {x,y:z}=e.a,dx=e.b.x-x,dz=e.b.y-z
     if(!Number.isFinite(x+z+dx+dz)||dx*dx+dz*dz>900*900)continue
     const y0=height(x,z)+15,y1=height(e.b.x,e.b.y)+15
     for(let j=0;j<6;j++){
       const u=Math.max(0,1-e.life-j*.055),size=(6-j)*.72
       sprite(x+u*dx,y0+(y1-y0)*u+6*Math.sin(Math.PI*u),z+u*dz,size,size,j?blue:white,.85*e.life)
     }
     flags.add('ray')
   }
   for(const h of v.heroes||[]){
     if(h.stealthAlpha<1||h.dead||!Number.isFinite(h.x+h.y+h.angle)||n+320>max)continue
     const x=h.x,z=h.y,y=height(x,z),t=h.cast||0
     origin.set(x,y+3,z)
     if(t>0){
       ring(origin,13+13*(1-t),1.4,blue,t*.8,.18,time*4,4.9)
       flags.add('cast')
     }
     if(h.dash){
       for(let i=1;i<=7;i++)sprite(x-Math.cos(h.angle)*i*4,y+11,z-Math.sin(h.angle)*i*4,4,9,blue,.55-i*.065,h.angle)
       flags.add('dash')
     }
     if(h.hit>0){sprite(x,y+19,z,7,12,pink,.75*h.hit);flags.add('hit')}
     if(h.attack>0){
       const root=rigs.get(h.id)?.root
       if(root&&!sockets.has(root)){
         const nodes=root.getDescendants()
         sockets.set(root,['FX_BladeBase','FX_BladeTip'].map(name=>nodes.find(o=>o.name===name)))
       }
       const pair=root&&sockets.get(root)
       if(pair?.every(node=>node?.absolutePosition)){
         for(const node of pair)node.computeWorldMatrix(true)
         V.LerpToRef(pair[0].absolutePosition,pair[1].absolutePosition,.72,center)
         sprite(center.x,center.y,center.z,3,6,white,h.attack,h.angle)
         const tip=pair[1].absolutePosition
         sprite(tip.x,tip.y,tip.z,5,5,blue,h.attack)
         flags.add('blade')
       }else{
         sprite(x+Math.cos(h.angle)*18,y+16,z+Math.sin(h.angle)*18,3,7,gold,h.attack,h.angle)
         flags.add('strike')
       }
     }
   }
   return {time,triangles:flush(),bytes:api.uploadBytes,flags:[...flags]}
 }
 function flush(){
   if(n>max)throw Error('FX capacity')
   mesh.subMeshes[0].indexCount=n/4*6
   mesh.setEnabled(n>0)
   api.uploadBytes=0
   if(n)for(const stream of streams){
     const view=stream.views[n/4]??=stream.data.subarray(0,n*stream.stride)
     stream.buffer.updateDirectly(view,0)
     api.uploadBytes+=view.byteLength
   }
   return n/2
 }
 const api={lanterns:[],live,draw,sample,mesh,bytes:P.byteLength+C.byteLength+U.byteLength+I.byteLength,reset(){count=0;prior=-Infinity}}
 return api
}
