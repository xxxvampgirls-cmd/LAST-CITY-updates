import {strikeVariation,contactPhase as alignContact} from './classic-combat-visual.mjs?v=1';
import {samplePersonality,soleStyle} from './classic-personality.mjs?v=1';
import {footPath,strideMotion} from './classic-feet.mjs?v=personality-1';
// LAST CITY v60 original articulated armor kit. One skinned mesh per hero.
export function makeHeroRig(B,scene,spec,material){
 const id=spec.side*5+spec.i,heavy=spec.role==='Танк',mage=spec.role==='Маг',gun=spec.role==='Стрелок',female=[0,4,7].includes(id);
 const palettes=[['#e1d8ce','#a94152','#ed95b4'],['#27333e','#d9d4c7','#b53750'],['#314b4a','#c9a86c','#b6d5c1'],['#283449','#a2b3d1','#888de8'],['#47304e','#e6bb75','#fbba61'],['#35242c','#9f3e40','#ff7668'],['#3e322e','#b78555','#eab77c'],['#40304d','#ad84c6','#d5b0fc'],['#303741','#b39858','#efcf79'],['#4a3049','#b95276','#ff9ec0']];
 const [armor,trim,accent]=palettes[id]||palettes[0],dark='#202832',cloth=id===1?'#a32e43':id===0?'#eee0d5':armor,metal='#b7c9d1',skin='#caa995',hair=id===1||id===0?'#e4e7e5':female?'#a88b9b':'#30323a';
 const skeleton=new B.Skeleton('rig-'+id,'rig-'+id,scene),bones=[],joints=[],parent=[];
 function bone(name,p,xyz){const prev=p<0?[0,0,0]:joints[p],m=B.Matrix.Translation(xyz[0]-prev[0],xyz[1]-prev[1],xyz[2]-prev[2]);let b=new B.Bone(name,skeleton,p<0?null:bones[p],m);bones.push(b);joints.push(xyz);parent.push(p);return bones.length-1}
 const root=bone('root',-1,[0,0,0]),pelvis=bone('pelvis',root,[0,25,0]),chest=bone('spine',pelvis,[0,38,0]),head=bone('head',chest,[0,50,0]),cape=bone('coat',chest,[-6,42,0]),legs=[],arms=[];
 for(let s of [-1,1]){let hip=bone('hip'+s,pelvis,[0,25,s*5.3]),knee=bone('knee'+s,hip,[0,13,s*5.3]),ankle=bone('ankle'+s,knee,[0,3,s*5.3]);legs.push([hip,knee,ankle]);let sh=bone('shoulder'+s,chest,[0,42,s*(heavy?12:10)]),el=bone('elbow'+s,sh,[1,31,s*(heavy?14:12)]),hand=bone('hand'+s,el,[3,23,s*(heavy?14:12)]);arms.push([sh,el,hand])}
 const P=[],N=[],C=[],I=[],W=[],indices=[],UV=[],colors=new Map();
 function col(hex){if(!colors.has(hex)){let c=B.Color3.FromHexString(hex);colors.set(hex,[c.r,c.g,c.b])}return colors.get(hex)}
 let normalFn=null;function tri(a,b,c,hex,k,shade=1){let u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;n=n.map(x=>x/l);let rgb=col(hex);for(let p of [a,b,c]){indices.push(P.length/3);P.push(...p);N.push(...(normalFn?normalFn(p):n));C.push(...rgb.map(x=>Math.min(1,x*shade)),1);I.push(k,0,0,0);W.push(1,0,0,0);UV.push(p[0]/18+p[2]/37,p[1]/20)}}
 function quad(a,b,c,d,hex,k,shade=1){tri(a,b,c,hex,k,shade);tri(a,c,d,hex,k,shade)}
 // Elliptical profile; seams, insets and edge trim are geometry rather than spheres.
 function shell(cx,cz,rings,hex,k,n=12){const ring=([y,rx,rz],a)=>[cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz];for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad(ring(rings[j],a),ring(rings[j+1],a),ring(rings[j+1],b),ring(rings[j],b),hex,k,1-(i%3)*.035)}}
 function ell(x,y,z,rx,ry,rz,hex,k,n=12){let old=normalFn;normalFn=p=>{let a=[(p[0]-x)/(rx*rx),(p[1]-y)/(ry*ry),(p[2]-z)/(rz*rz)],l=Math.hypot(...a)||1;return a.map(v=>v/l)};let rings=[];for(let i=0;i<=8;i++){let a=-Math.PI/2+Math.PI*i/8,r=Math.max(.001,Math.cos(a));rings.push([y+Math.sin(a)*ry,rx*r,rz*r])}shell(x,z,rings,hex,k,n);normalFn=old}
 function box(x,y,z,rx,ry,rz,hex,k){let a=[x-rx,y-ry,z-rz],b=[x+rx,y-ry,z-rz],c=[x+rx,y+ry,z-rz],d=[x-rx,y+ry,z-rz],e=[x-rx,y-ry,z+rz],f=[x+rx,y-ry,z+rz],g=[x+rx,y+ry,z+rz],h=[x-rx,y+ry,z+rz];for(let face of [[a,d,c,b],[e,f,g,h],[a,e,h,d],[b,c,g,f],[d,h,g,c],[a,b,f,e]])quad(...face,hex,k)}
 function rod(a,b,r1,r2,hex,k,n=8){let d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d)||1;d=d.map(x=>x/l);let q=Math.abs(d[1])>.9?[1,0,0]:[d[2],0,-d[0]],ql=Math.hypot(...q)||1;q=q.map(x=>x/ql);let w=[d[1]*q[2]-d[2]*q[1],d[2]*q[0]-d[0]*q[2],d[0]*q[1]-d[1]*q[0]],v=(p,r,i)=>p.map((x,j)=>x+r*(Math.cos(i*2*Math.PI/n)*q[j]+Math.sin(i*2*Math.PI/n)*w[j]));for(let i=0;i<n;i++)quad(v(a,r1,i),v(a,r1,i+1),v(b,r2,i+1),v(b,r2,i),hex,k)}
 let width=heavy?11.4:female?7.5:9.3;
 shell(0,0,[[22,4.7,6.4],[25,7,8],[30,6,7]],dark,pelvis);
 shell(0,0,[[29,5.8,6.5],[34,7.3,width*.84],[40,8,width],[44,5.8,width*.72],[46,3.8,4.1]],armor,chest);
 shell(0,0,[[26,7.3,8.7],[28,7.5,8.8],[29,7.2,8.4]],trim,pelvis);
 box(7.2,36,0,1.1,5.3,width*.56,armor,chest);box(8.3,39,0,.75,1.25,4.1,trim,chest);box(8.9,36.8,0,.65,2.4,1.25,accent,chest);
 for(let s of [-1,1]){for(let i=0;i<3;i++)box(7.4,31+i*2.6,s*3.5,.7,.65,2.2,trim,chest);
 let [hi,kn,an]=legs[s===1?1:0],z=s*5.3;
 shell(0,z,[[12,3.4,3.5],[16,4.7,4.4],[23,4.5,4],[26,3.6,3.6]],dark,hi);
 shell(.7,z,[[13,2.5,3.3],[17,4.5,4.7],[22,4.6,4.6]],armor,hi);box(4.7,17.5,z,.9,3.2,2.7,trim,hi);
 ell(0,13,z,3.8,3.5,3.6,trim,kn,10);shell(0,z,[[3,3,2.9],[6,3.6,3.5],[11,4,3.7],[14,3.4,3.4]],armor,kn);box(3.5,8,z,.65,3,1.1,accent,kn);box(2.3,2.2,z,5.7,2.2,3.7,dark,an);box(5.2,3,z,2.3,1.1,3.2,trim,an);
 for(let t=0;t<3;t++){let y=27-t*3,zz=s*(8+t*.8);quad([4,y,zz],[-5,y,zz],[-6,y-4,zz+s*2],[4,y-4,zz+s*2],t%2?trim:armor,pelvis)}
 let [sh,el,ha]=arms[s===1?1:0],zs=s*(heavy?12:10),ze=s*(heavy?14:12);
 rod([0,42,zs],[1,31,ze],4,3.1,dark,sh);
 for(let t=0;t<3;t++){let y=45-t*2.6,zz=zs+s*t*1.3;quad([-6,y,zz-s*3],[5,y,zz-s*3],[7,y-4,zz+s*5],[-7,y-4,zz+s*5],t===0?trim:armor,sh);rod([-6,y,zz-s*3],[5,y,zz-s*3],.6,.6,trim,sh,5)}
 ell(1,31,ze,3.2,3.3,3.2,dark,el,10);rod([1,31,ze],[3,23,ze],3.7,2.7,armor,el);rod([4,30,ze],[5,24,ze],1.1,.9,trim,el,6);ell(3,23,ze,2.6,3,2.5,dark,ha,10);
 if(s===1){if(gun){box(13,24,ze,11,2.8,3.3,metal,ha);box(22,24,ze,8,1.2,1.5,accent,ha);box(7,27,ze,4,1,2,armor,ha)}else if(mage){rod([3,3,ze],[3,53,ze],1.4,1.5,trim,ha,8);ell(3,55,ze,4,6,4,accent,ha,10);rod([3,54,ze],[3,64,ze],3,.1,metal,ha)}else{rod([-3,23,ze],[8,23,ze],1.5,1.5,dark,ha);box(7,23,ze,1.4,1.4,5,trim,ha);let end=heavy?37:48;rod([8,23,ze],[end-4,24,ze],2.1,1.4,metal,ha,4);rod([end-4,24,ze],[end,25,ze],1.4,.05,metal,ha,4);rod([10,24.5,ze],[end-2,25.2,ze],.55,.05,accent,ha,4)}}
 }
 rod([0,44,0],[0,50,0],3.1,3.1,dark,chest);ell(0,52,0,5.7,7.2,5.4,[5,6,8].includes(id)?armor:skin,head,14);
 if(id===1||[5,6,8].includes(id)){shell(.6,0,[[47,4.9,4.8],[50,6,5.3],[53,5.4,5]],dark,head,12);box(5.65,53,0,.6,.72,3.8,accent,head)}
 else{for(let s of [-1,1]){ell(4.7,53,s*2.1,.67,.55,1.2,'#f2e3d9',head,8);ell(5.25,53,s*2.1,.22,.46,.45,id===0?'#9b4f60':'#668998',head,8);rod([4.8,54,s*1.1],[4.5,54.15,s*3.2],.23,.18,hair,head,5)}ell(5.25,51.7,0,.85,1.35,.72,skin,head,8);rod([5.2,49.8,-1],[5.2,49.8,1],.14,.14,'#9a6e70',head,5)}
 ell(-.8,56,0,6.2,4.6,5.9,[5,6,8].includes(id)?trim:hair,head,14);
 for(let j=-3;j<=3;j++){let z=j*1.5;rod([-1,57,z],[-7-(Math.abs(j)%2)*2,49-(female?3:0),z*1.25],2.2,.1,hair,head,5)}
 if([5,6,8].includes(id))for(let s of [-1,1])rod([0,57,s*4],[0,65,s*7],2.2,.05,trim,head,6);
 if(id===1||female||mage||id===6){for(let s of [-1,1]){quad([-5,43,s*4],[-7,42,s*10],[-11,23,s*12],[-13,17,s*4],cloth,cape);quad([-7.2,42,s*10],[-7.2,42,s*9],[-12,23,s*11],[-12,23,s*12],trim,cape);quad([-13,17,s*4],[-11,23,s*12],[-13,20,s*12],[-15,15,s*4],accent,cape)}}
 // Distinct layered insignia, armor flanges, cloth and weapon profiles.
 for(let s of [-1,1]){let [hi,kn,an]=legs[s===1?1:0], [sh,el,ha]=arms[s===1?1:0],zs=s*(heavy?12:10),ze=s*(heavy?14:12);
 for(let j=0;j<3;j++){let y=43-j*2.4,z=zs+s*j*1.5;rod([-5,y,z],[5,y,z],.44,.44,trim,sh,6);rod([4,y,z],[6,y-3,z+s*3],.48,.36,accent,sh,5)}
 for(let j=0;j<3;j++)box(3.8,6+j*2.1,s*5.3,.55,.42,2.7,trim,kn);
 if(heavy){shell(1,zs,[[35,4,5],[40,7,7],[44,6,6],[47,2,3]],armor,sh,10);box(7,40,zs,.8,3.2,2,accent,sh)}
 if(id===1){for(let j=0;j<4;j++){let y=28-j*2.1;quad([-5,y,s*8],[4,y,s*8],[4,y-3,s*11],[-5,y-3,s*11],j%2?cloth:trim,pelvis)}}
 if(s===1&&!mage&&!gun){let end=heavy?37:48;quad([9,24,ze-1.6],[end-5,24,ze-1],[end,25,ze],[10,25,ze],metal,ha);rod([10,24,ze-1.4],[end-3,25,ze-.3],.28,.08,'#f1f6ef',ha,4)}
 if(id===3||id===8){box(-5,37,zs*.45,3,7,2,armor,chest);box(-8.1,38,zs*.45,.4,5,.6,accent,chest)}
 }
 for(let s of [-1,1]){rod([6,43,s*2],[7,39,s*5],.6,.6,trim,chest,6);rod([7,39,s*5],[7.5,33,s*3],.6,.6,trim,chest,6)}
 if(id===1||female){for(let j=-3;j<=3;j++){let z=j*1.4;rod([2.3,58,z],[4.7,52+(Math.abs(j)%3),z*1.25],1.5,.06,hair,head,6)}}
 if(id===1){shell(0,0,[[44,3.8,4.3],[46,5.2,5.5],[48,4.8,5.1]],'#9f3042',head,12);quad([-4,46,-1],[-4,46,2],[-13,32,3],[-16,30,-1],'#bd3e4a',cape);rod([-5,57,0],[-9,49,0],2.4,1.2,hair,head,8);rod([-9,49,0],[-13,42,0],1.2,.08,hair,head,8)}
 if(id===5){for(let s of [-1,1])rod([0,58,s*4],[3,68,s*8],2.3,.05,trim,head,8)}
 if(mage){for(let j=0;j<6;j++){let a=j*Math.PI/3;rod([3+Math.cos(a)*5,55,arms[1]&& (heavy?14:12)+Math.sin(a)*5],[3+Math.cos(a)*6,61,(heavy?14:12)+Math.sin(a)*6],.7,.08,trim,arms[1][2],5)}}
 const mesh=new B.Mesh('hero-rig-'+id,scene),data=new B.VertexData();data.positions=new Float32Array(P);data.normals=new Float32Array(N);data.colors=new Float32Array(C);data.uvs=new Float32Array(UV);data.indices=new Uint16Array(indices);data.matricesIndices=new Float32Array(I);data.matricesWeights=new Float32Array(W);data.applyToMesh(mesh,false);mesh.skeleton=skeleton;mesh.numBoneInfluencers=4;mesh.computeBonesUsingShaders=true;mesh.material=material;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.setEnabled(false);skeleton.prepare();
 const rot=bones.map(()=>new B.Vector3());
 const accentPose=new Float32Array(9),personality={mode:'off',phase:0,weight:0,variant:0};
 let prevTime=null,blend=1,travel=0,lastX,lastZ,mix=0,runMix=0,yaw=0,action='Idle',began=0,serial;
 const clamp=n=>Math.min(1,Math.max(0,n)),smooth=n=>{const u=clamp(n);return u*u*(3-2*u)};
 const aliases={idle:'Idle',walk:'Walk_Fwd_Loop',run:'Jog_Fwd_Loop',sprint:'Sprint_Loop',attack:'Attack01',
  attack2:'Attack02',attack3:'Attack03',cast:'Skill',hit:'Hit',death:'Death',respawn:'Respawn',
  turnLeft:'Turn90_L',turnRight:'Turn90_R',block:'Block',roll:'Roll',dodgeLeft:'Dodge_Left',dodgeRight:'Dodge_Right'};
 const clips=['Idle','Walk_Fwd_Loop','Jog_Fwd_Loop','Sprint_Loop','Attack01','Attack02','Attack03','Skill','Hit',
  'Death','Respawn','Turn90_L','Turn90_R','Block','Roll','Dodge_Left','Dodge_Right',
  'Attack04','Attack05','Salute','Listen','TendFox','ResetGuard'];
 const attacks=['Attack01','Attack02','Attack03','Attack04','Attack05'];
 function pose(i,x,y,z){let p=rot[i];p.set(p.x+(x-p.x)*blend,p.y+(y-p.y)*blend,p.z+(z-p.z)*blend);bones[i].setRotation(p,B.Space.LOCAL)}
 return {mesh,skeleton,triangles:indices.length/3,clips,get action(){return action},update(h,t,height=()=>0){
  const first=prevTime===null,dt=first?0:Math.max(0,Math.min(.1,t-prevTime));
  blend=first?1:1-Math.exp(-dt*22);prevTime=t;mesh.setEnabled(true);
  const dx=h.x-(lastX??h.x),dz=h.y-(lastZ??h.y),d=Math.hypot(dx,dz);
  lastX=h.x;lastZ=h.y;
  const pace=Number.isFinite(h.speed)?h.speed:dt?d/dt:0;
  const moving=!!h.walk&&(pace>3||d>.05)&&d<35;
  const seq=strikeVariation(id,h.sequence),intent=h.personality?.intent;
  const candidate=Object.hasOwn(aliases,h.devClip)?aliases[h.devClip]:h.devClip;
  const forced=clips.includes(candidate);
  const next=forced?candidate:h.dead?'Death':h.spawn?'Respawn':h.cast?'Skill':
   (h.strike>0||h.attack>.001)?attacks[seq]:h.hit?'Hit':h.dash?'Roll':
   moving?(pace>125?'Sprint_Loop':pace>65?'Jog_Fwd_Loop':'Walk_Fwd_Loop'):
   h.victory?'Salute':intent==='pet'?'TendFox':intent==='guard'?'ResetGuard':intent==='alert'?'Listen':'Idle';
  const restart=forced?h.devClipSerial:next.startsWith('Attack')?h.sequence:undefined;
  if(first||next!==action||restart!==serial){action=next;began=t;serial=restart}
  const desired=h.angle||0,delta=desired-yaw;
  yaw+=first?delta:Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*18));
  const walkMode=action==='Walk_Fwd_Loop',runMode=action==='Jog_Fwd_Loop'||action==='Sprint_Loop';
  mix+=((walkMode||runMode?1:0)-mix)*blend;
  runMix+=(Number(runMode)-runMix)*blend;
  const stride=32+18*runMix;
  if((walkMode||runMode)&&d<35)travel=(travel+(d||(forced?dt*(runMode?82:33):0))/stride)%1;
  const dir=strideMotion({dx,dz,angle:yaw});
  const since=Math.max(0,t-began),held=forced&&Number.isFinite(h.devClipPhase)?clamp(h.devClipPhase):null;
  const phase=held??(action.startsWith('Attack')&&!forced&&h.period>0&&h.strike>0?
   alignContact(clamp(1-h.strike/h.period),h.visualContact,.55):clamp((action==='Death'?h.deathAge??since:action==='Respawn'?h.spawnAge??since:since)/
    (action==='Death'?1.28:action==='Respawn'?1:action==='Skill'?.50:action==='Hit'?.28:.42)));
  const fall=action==='Death'?smooth((phase-.18)/.78):0;
  const recover=action==='Respawn'?1-smooth(phase):0;
  const hit=action==='Hit'?Math.sin(phase*Math.PI):0;
  const dash=/^Roll$|^Dodge/.test(action)?Math.sin(phase*Math.PI):0;
  const cast=action==='Skill'?Math.sin(phase*Math.PI):0;
  const block=action==='Block'?Math.sin(phase*Math.PI):0;
  const turn=/^Turn90/.test(action)?smooth(phase)*(action.endsWith('_L')?-1:1)*Math.PI/2:0;
  const attacking=action.startsWith('Attack'),rawSwing=attacking?Math.sin(phase*Math.PI):0;
  const v=attacks.indexOf(action);
  const variation=[1,-1,1.35,-.67,.48][v]||1;
  const salute=action==='Salute'?smooth(since/.65)*(1-.25*smooth((since-2.8)/.6)):0;
  const listen=action==='Listen'?Math.sin(since*1.7)*.14:0;
  const tend=action==='TendFox'?smooth(since/.35)*.19:0;
  const ready=action==='ResetGuard'?smooth(since/.28)*.32:0;
  const load=attacking?Math.sin(Math.PI*clamp(phase/.38))*(phase<.38?1:0):0;
  const cut=attacking?Math.sin(Math.PI*clamp((phase-.25)/.66)):0;
  personality.mode=forced||h.dead||h.spawn||h.hit||h.dash||h.victory?'off':
   attacking||action==='Skill'?'attack':walkMode||runMode?'walk':'idle';
  personality.intent=h.personality?.intent;
  personality.phase=personality.mode==='attack'?phase:personality.mode==='walk'?travel:since;
  personality.weight=personality.mode==='walk'?mix:h.personality?.intent==='alert'?.65:1;
  personality.variant=attacking?v:0;
  samplePersonality(id,personality,accentPose);
  const [hipTilt,backPitch,backYaw,headYaw,headTilt,lShoulder,rShoulder,lElbow,rElbow]=accentPose;
  const walk=mix*Math.cos(travel*2*Math.PI);
  const floor=height(h.x,h.y)||0;
  mesh.position.set(h.x+.8*fall,floor+.18+11*fall,h.y);mesh.rotation.set(dash*.27,-yaw+turn,-fall*1.40);
  const k=heavy?1.12:1;mesh.scaling.set(k,k,k);
  pose(pelvis,hipTilt,cut*.18*variation,-dash*.22+hit*.16-fall*.32);
  pose(chest,walk*.06-hipTilt*.4,backYaw+walk*.08+load*-.34+cut*.62*variation-listen,backPitch-tend+salute*.09-dash*.30-load*.16+cut*.21+hit*.32+recover*.47);
  pose(head,headTilt,headYaw+listen-cut*.15*variation,Math.sin(t*2.7+id)*.045+tend*.85+hit*.16-fall*.14);
  pose(cape,walk*.14,walk*.22+cut*.38*variation,-.11-walk*.1-dash*.31-cut*.15);
  for(let i=0;i<2;i++){
   const side=i?1:-1,g=walk*side,[hi,kn,an]=legs[i],[sh,el,ha]=arms[i];
   const [liftScale,opposite]=soleStyle[id]??[1,0];
   const [f,l]=footPath((travel+i*(.5+opposite)+1)%1,stride,runMix,22,.565-.19*runMix);
   const fore=f*mix*dir.fore,across=f*mix*dir.side;
   const pointX=h.x+Math.cos(yaw)*fore+Math.sin(yaw)*across,pointZ=h.y+Math.sin(yaw)*fore-Math.cos(yaw)*across;
   const terrain=Math.max(-3,Math.min(3,(height(pointX,pointZ)||0)-floor));
   const down=(22-l*liftScale*mix-terrain-2.7*mix-7*recover-5*dash);
   const knee=Math.acos(Math.min(1,Math.max(-1,(fore*fore+down*down+across*across-244)/240)));
   const hip=Math.atan2(fore,down)+Math.atan2(10*Math.sin(knee),12+10*Math.cos(knee));
   bones[hi].setRotation(new B.Vector3(-Math.atan2(across,Math.max(10,down)),0,hip+fall*side*.27),B.Space.LOCAL);
   bones[kn].setRotation(new B.Vector3(0,0,-knee-fall*.28),B.Space.LOCAL);
   bones[an].setRotation(new B.Vector3(0,0,knee-hip),B.Space.LOCAL);
   pose(sh,side*(.085+cast*.6+block*.19),i?load*-.76+cut*1.05*variation:cut*-.36*variation,
    -g*.43+(i?rShoulder:lShoulder)+(i?load*-.85+cut*(v===2?1.58:v===3?.75:v===4?1.28:1.05):rawSwing*.22)+cast*.92+tend*(i?.19:.8)+salute*(i?1.26:.32)+ready+block*.69-fall*.48);
   pose(el,0,0,.12+(i?rElbow:lElbow)+(i?load*.66+rawSwing*.32:0)+block*.72+cast*.36+hit*.29);
   pose(ha,0,i?-rawSwing*.32*variation:0,i?cut*.45:0);
  }
  bones[pelvis].position=new B.Vector3(0,25-2.7*mix-7*recover-5*dash,0);
  return action;
 },hide(){mesh.setEnabled(false);prevTime=null;mix=0;runMix=0;lastX=lastZ=undefined},dispose(){mesh.dispose();skeleton.dispose()}};
}
