// LAST CITY v60 original articulated armor kit. One skinned mesh per hero.
export function makeRoninPrototype(B,scene,spec,material){
 const id=spec.side*5+spec.i,heavy=spec.role==='Танк',mage=spec.role==='Маг',gun=spec.role==='Стрелок',female=[0,4,7].includes(id);
 const palettes=[['#e1d8ce','#a94152','#ed95b4'],['#27333e','#d9d4c7','#b53750'],['#314b4a','#c9a86c','#b6d5c1'],['#283449','#a2b3d1','#888de8'],['#47304e','#e6bb75','#fbba61'],['#35242c','#9f3e40','#ff7668'],['#3e322e','#b78555','#eab77c'],['#40304d','#ad84c6','#d5b0fc'],['#303741','#b39858','#efcf79'],['#4a3049','#b95276','#ff9ec0']];
 const [armor,trim,accent]=palettes[id]||palettes[0],dark='#202832',cloth=id===1?'#a32e43':id===0?'#eee0d5':armor,metal='#b7c9d1',skin='#caa995',hair=id===1||id===0?'#e4e7e5':female?'#a88b9b':'#30323a';
 const skeleton=new B.Skeleton('rig-'+id,'rig-'+id,scene),bones=[],joints=[],parent=[];
 function bone(name,p,xyz){const prev=p<0?[0,0,0]:joints[p],m=B.Matrix.Translation(xyz[0]-prev[0],xyz[1]-prev[1],xyz[2]-prev[2]);let b=new B.Bone(name,skeleton,p<0?null:bones[p],m);bones.push(b);joints.push(xyz);parent.push(p);return bones.length-1}
 const root=bone('root',-1,[0,0,0]),pelvis=bone('pelvis',root,[0,25,0]),chest=bone('spine',pelvis,[0,38,0]),head=bone('head',chest,[0,50,0]),cape=bone('coat',chest,[-6,42,0]),legs=[],arms=[];
 for(let s of [-1,1]){let hip=bone('hip'+s,pelvis,[0,25,s*5.3]),knee=bone('knee'+s,hip,[0,13,s*5.3]),ankle=bone('ankle'+s,knee,[0,3,s*5.3]);legs.push([hip,knee,ankle]);let sh=bone('shoulder'+s,chest,[0,42,s*(heavy?12:10)]),el=bone('elbow'+s,sh,[1,31,s*(heavy?14:12)]),hand=bone('hand'+s,el,[3,23,s*(heavy?14:12)]);arms.push([sh,el,hand])}
 const P=[],N=[],C=[],I=[],W=[],indices=[],UV=[],colors=new Map();
 function col(hex){if(!colors.has(hex)){let c=B.Color3.FromHexString(hex);colors.set(hex,[c.r,c.g,c.b])}return colors.get(hex)}
 let normalFn=null;function tri(a,b,c,hex,k,shade=1){let u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;n=n.map(x=>x/l);let rgb=col(hex);for(let p of [a,b,c]){indices.push(P.length/3);P.push(...p);N.push(...(normalFn?normalFn(p):n));let pigment=id===1?1+.035*Math.sin(p[1]*2.3+p[2]*1.7)+.045*Math.sin(p[0]*.7+p[1]*.42):1;C.push(...rgb.map(x=>Math.min(1,x*shade*pigment)),1);I.push(k,0,0,0);W.push(1,0,0,0);UV.push(p[0]/18+p[2]/37,p[1]/20)}}
 function quad(a,b,c,d,hex,k,shade=1){tri(a,b,c,hex,k,shade);tri(a,c,d,hex,k,shade)}
 // Elliptical profile; seams, insets and edge trim are geometry rather than spheres.
 function shell(cx,cz,rings,hex,k,n=12){const ring=([y,rx,rz],a)=>[cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz];for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad(ring(rings[j],a),ring(rings[j+1],a),ring(rings[j+1],b),ring(rings[j],b),hex,k,1-(i%3)*.035)}}
 function ell(x,y,z,rx,ry,rz,hex,k,n=12){let old=normalFn;normalFn=p=>{let a=[(p[0]-x)/(rx*rx),(p[1]-y)/(ry*ry),(p[2]-z)/(rz*rz)],l=Math.hypot(...a)||1;return a.map(v=>v/l)};let rings=[];for(let i=0;i<=8;i++){let a=-Math.PI/2+Math.PI*i/8,r=Math.max(.001,Math.cos(a));rings.push([y+Math.sin(a)*ry,rx*r,rz*r])}shell(x,z,rings,hex,k,n);normalFn=old}
 function box(x,y,z,rx,ry,rz,hex,k){let a=[x-rx,y-ry,z-rz],b=[x+rx,y-ry,z-rz],c=[x+rx,y+ry,z-rz],d=[x-rx,y+ry,z-rz],e=[x-rx,y-ry,z+rz],f=[x+rx,y-ry,z+rz],g=[x+rx,y+ry,z+rz],h=[x-rx,y+ry,z+rz];for(let face of [[a,d,c,b],[e,f,g,h],[a,e,h,d],[b,c,g,f],[d,h,g,c],[a,b,f,e]])quad(...face,hex,k)}
 function rod(a,b,r1,r2,hex,k,n=8){let d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d)||1;d=d.map(x=>x/l);let q=Math.abs(d[1])>.9?[1,0,0]:[d[2],0,-d[0]],ql=Math.hypot(...q)||1;q=q.map(x=>x/ql);let w=[d[1]*q[2]-d[2]*q[1],d[2]*q[0]-d[0]*q[2],d[0]*q[1]-d[1]*q[0]],v=(p,r,i)=>p.map((x,j)=>x+r*(Math.cos(i*2*Math.PI/n)*q[j]+Math.sin(i*2*Math.PI/n)*w[j]));for(let i=0;i<n;i++)quad(v(a,r1,i),v(a,r1,i+1),v(b,r2,i+1),v(b,r2,i),hex,k)}
 // Original Ronin art prototype: layered hakama, curved haori, visible face, katana.
 const styles=[
 ['#39334d','#e6b2bd','#f9d9d8','#ad715e','#fff0dc','#e2d7e4','#e6b39a','#30283c','#e7d8e8',.93],
 ['#252c45','#a52d39','#d35d4b','#d6a55e','#ebd5b3','#d2e3e8','#e0b097','#242435','#25232e',1],
 ['#384751','#4e817d','#86b1a4','#cda86b','#e2d8b7','#d0d9d7','#b88c72','#27343d','#4b4b4e',1.18],
 ['#262d43','#465577','#8499d4','#c7ad83','#d5dfeb','#bdd7e5','#d3a38a','#202638','#34334d',.89],
 ['#442e48','#a76542','#e0a455','#e9bd66','#fae5be','#e5d5cb','#e8af99','#392a3d','#ddac79',.91],
 ['#392833','#963c37','#df6450','#d0a063','#d6b7a1','#aebbc7','#b87c6d','#26212b','#372c3d',1.12],
 ['#343039','#67503b','#c88c55','#d9b779','#e1c8a6','#c9cbd0','#c9987d','#28232b','#44373a',.92],
 ['#3d294c','#815ab1','#b796ed','#d2b1ea','#e8cfe7','#c2c4db','#d7a9aa','#29233b','#b7a4d7',1.21],
 ['#33353d','#65706b','#d2a761','#dfb45c','#d8d0b6','#a8c2ca','#bd9679','#232b33','#3d4142',.96],
 ['#36263e','#72364e','#e1789e','#c58cb6','#edd7df','#b6d6d9','#dca6a0','#2a2337','#d7b2d6',.94]];
 const [indigo,red,redLight,gold,cream,steel,face,black,hairTone,bodyWidth]=styles[id]||styles[1];
 // tapered trousers and curved boots, not rectangular legs
 for(let side of [-1,1]){let j=side===1?1:0,[hi,kn,an]=legs[j],z=side*5.3;
 shell(0,z,[[12,3.5,4],[17,5.6,5.3],[23,5.5,5.7],[26,4.5,4.8]],indigo,hi,16);
 shell(.3,z,[[3,2.8,3.0],[6,4.1,3.7],[11,4.8,4.8],[14,4.6,4.5]],indigo,kn,16);
 for(let f of [-1,1])rod([4.1,14,z+f*2.4],[4.6,23,z+f*2.7],.35,.28,'#51546d',hi,5);
 shell(0,z,[[2.6,3.3,3.3],[4,3.6,3.4],[7,3.3,3.2]],cream,an,12);
 ell(2.6,2.0,z,5.6,2,3.4,black,an,14);rod([2,3.2,z-2.7],[5,3.4,z+2.7],.48,.48,red,an,6);
 }
 shell(0,0,[[22,5.6,7.6],[27,7.2,8.5],[30,6.3,7.3]],indigo,pelvis,16);
 shell(0,0,[[29,6.2,7.3],[34,7.1,8.5],[41,7.4,10],[45,4.8,6.4],[47,3.7,4]],red,chest,18);
 // crossed kimono lapels and armor strips
 for(let side of [-1,1]){quad([4.9,46,side*3.2],[6.8,43,side*7],[8.0,31,-side*3.1],[8.1,31,-side*.5],cream,chest);
 for(let k=0;k<4;k++)rod([6.9,34+k*1.65,side*3],[6.9,34+k*1.65,side*7],.48,.48,k%2?redLight:gold,chest,6)}
 shell(0,0,[[26,7.6,9],[29.5,7.5,9],[30.4,6.8,8]],'#3b2933',pelvis,16);
 rod([7.8,27.5,-7.7],[7.8,27.5,7.7],.72,.72,gold,pelvis,8);ell(8,28,0,1.8,2.1,3.1,gold,pelvis,12);
 // curved coat panels with painted edge decoration, each follows pelvis or torso
 function coat(side,back=false){let rows=[],n=7;for(let j=0;j<=5;j++){let f=j/5,y=29-17*f;let row=[];for(let i=0;i<=n;i++){let u=i/n,a=(back?Math.PI*.52:Math.PI*.05)+u*Math.PI*.47;row.push([(7.1+3.4*f)*Math.cos(a)-f*f*2.6,y+Math.sin(u*Math.PI)*f*2,side*(8.4+4.4*f)*Math.sin(a)])}rows.push(row)}
 for(let j=0;j<5;j++)for(let i=0;i<n;i++)quad(rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i],j===4?cream:(i%4===0?redLight:red),pelvis);
 for(let i=0;i<n;i++)rod(rows[5][i],rows[5][i+1],.24,.24,gold,pelvis,5);
 }
 for(let side of [-1,1]){coat(side);coat(side,true)}
 for(let side of [-1,1]){let [sh,el,ha]=arms[side===1?1:0],zs=side*10,ze=side*12;
 shell(0,zs,[[31,3.2,3.8],[35,4.8,5.8],[41,5.7,6.1],[45,3.4,3.7]],red,sh,16);
 shell(0,zs,[[34,4.9,5.8],[36,5.1,5.9],[37,5.1,5.7]],cream,sh,16);
 rod([1,31,ze],[3,23,ze],3.2,2.4,indigo,el,14);
 for(let j=0;j<4;j++)rod([3.8,25+j*1.2,ze-2.1],[3.8,25+j*1.2,ze+2.1],.36,.36,cream,el,6);
 ell(3,23,ze,2.55,3.0,2.45,face,ha,14);
 if(side===1&&gun){shell(10,ze,[[20,4,3],[23,9,3.4],[26,8,3],[28,3,2]],steel,ha,14);rod([5,24,ze],[35,24,ze],2.4,1.55,black,ha,12);rod([24,24,ze],[38,24,ze],1.6,1.15,gold,ha,12);rod([12,26.8,ze],[30,26.8,ze],.65,.65,accent,ha,8);ell(12,29,ze,3.2,1.1,1.8,cream,ha,10)}
 if(side===1&&mage){rod([3,1,ze],[3,59,ze],1.15,1.4,black,ha,12);for(let j=0;j<6;j++){let a=j*Math.PI/3;rod([3+Math.cos(a)*1.8,53,ze+Math.sin(a)*1.8],[3+Math.cos(a)*5,62,ze+Math.sin(a)*5],.85,.13,gold,ha,6)}ell(3,60,ze,3.7,5.7,3.7,accent,ha,14)}
 if(side===1&&heavy){rod([2,23,ze],[27,23,ze],1.65,1.65,black,ha,12);ell(28,23,ze,6.5,5,5,steel,ha,14);for(let j=0;j<5;j++){let a=j*Math.PI*2/5;rod([26,23+Math.cos(a)*4,ze+Math.sin(a)*4],[29,23+Math.cos(a)*6.5,ze+Math.sin(a)*6.5],1.3,.12,gold,ha,6)}}
 if(side===-1&&heavy){ell(5,31,ze-3,3.8,11,8.5,red,el,18);ell(8,31,ze-3,1.0,9.5,7.2,gold,el,16);ell(9,31,ze-3,1.1,7.9,5.6,indigo,el,16);ell(10,31,ze-3,1.2,2.7,2.7,accent,el,14)}
 if(side===1&&!gun&&!mage&&!heavy){rod([-4,23,ze],[7,23,ze],1.35,1.35,black,ha,10);for(let j=0;j<6;j++)rod([-3+j*1.6,24,ze-1.0],[-2+j*1.6,22,ze+1.0],.24,.24,cream,ha,5);
 ell(7,23,ze,1.1,2.8,3.8,gold,ha,14);
 let e=45;quad([8,22,ze-.8],[e-4,24,ze-.5],[e,26,ze],[8,24,ze+.8],steel,ha);quad([8,22,ze-.8],[8,24,ze+.8],[e,26,ze],[e-4,24,ze+.5],steel,ha);rod([9,24,ze+.75],[e,26,ze],.29,.03,'#f9fbf2',ha,5)}
 }
 rod([0,45,0],[0,49,0],3.1,3.0,face,chest,12);
 ell(.3,52.9,0,5.7,7.2,5.25,face,head,20);
 for(let side of [-1,1]){ell(0,52.2,side*5.15,1.7,2.4,1.2,face,head,12);ell(4.95,54,side*2.05,.65,.62,1.20,'#f9ede0',head,12);ell(5.43,54,side*2.05,.23,.52,.47,'#29364d',head,10);rod([4.95,55.0,side*1.0],[4.8,55.1,side*3.1],.24,.15,black,head,6)}
 ell(5.4,52.3,0,.94,1.25,.7,face,head,12);rod([4.85,50.1,-1.1],[4.85,50.1,1.1],.15,.15,'#914b46',head,6);
 ell(-1.1,57.7,0,6.3,4.2,5.8,hairTone,head,20);
 for(let i=-4;i<=4;i++){let z=i*1.25;rod([-1.8,60,z],[4.5,54.5+Math.abs(i)*.6,z*1.13],1.55,.04,hairTone,head,8)}
 if(id===1||female){ell(-5.1,60.4,0,3.7,3.6,3.2,hairTone,head,16);rod([-6,61,0],[-12,female?44:54,0],2.8,.18,hairTone,head,12)}
 shell(0,0,[[55.4,5.9,5.4],[56.5,6,5.4]],cream,head,18);
 if([5,6,8].includes(id)){shell(.3,0,[[48,5.5,5],[52,6.2,5.6],[54,5.8,5.6]],black,head,18);for(let j of [-1,1])rod([5.5,54,j*.6],[5.6,53.6,j*4],.35,.35,accent,head,8)}
 if(id===5||id===9){for(let j of [-1,1])rod([-1,57,j*4],[-2,66,j*7],2.3,.06,gold,head,10)}
 if(id===3||id===8){for(let j of [-1,1])ell(-1,54,j*5.6,3,2.5,1.4,steel,head,12);rod([4.8,54,-4.8],[4.8,54,4.8],.45,.45,accent,head,8)}
 if(id===4||id===7){for(let j of [-1,1])rod([-1,57,j*4],[1,64,j*7],1.7,.06,cream,head,10)}
 // wind-bent asymmetric haori sleeve behind the shoulder
 for(let side of [-1,1]){let rows=[];for(let j=0;j<=7;j++){let f=j/7;rows.push(Array.from({length:7},(_,i)=>{let u=i/6;return [-4.7-6.5*f-Math.sin(u*Math.PI)*2.1,43-28*f+Math.sin(u*Math.PI)*f*3,side*(3+u*(8+6*f))]}))}for(let j=0;j<7;j++)for(let i=0;i<6;i++)quad(rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i],j===6?cream:i===0?redLight:red,cape)}
 rod([-4,46,0],[-12,43,2],1.5,1.0,red,cape,8);rod([-12,43,2],[-17,36,3],1.0,.05,red,cape,8);
 if(id===1){
 // Sculpted jaw, cheek planes and recessed eyes, layered black hair.
 for(let side of [-1,1]){
 ell(3.1,51.5,side*2.3,2.8,3.1,2.5,face,head,18);
 rod([5.1,54.6,side*.9],[4.8,55.0,side*3.4],.31,.12,black,head,8);
 rod([5.3,53.6,side*1.0],[4.9,53.5,side*3.0],.16,.07,'#87584f',head,6);
 for(let i=0;i<9;i++){let a=i/8;rod([-2,59.8,side*(.5+a*4.8)],[-5.7,55.5,side*(1+a*4.6)],.55,.12,i%2?'#393643':'#24232d',head,8)}
 // Folded textile, embroidered wave motifs on curved lower coat.
 for(let j=0;j<4;j++){let y=16+j*2.6;for(let i=0;i<5;i++){let a=.35+i*.24;let pts=Array.from({length:9},(_,k)=>{let t=k/8*Math.PI;return [(9.1-(y-16)*.13)*Math.cos(a+.17*Math.cos(t))-(29-y)*.10,y+1.1*Math.sin(t),side*(10.8-(y-16)*.13)*Math.sin(a+.17*Math.cos(t))]});for(let k=0;k<8;k++)rod(pts[k],pts[k+1],.11,.11,cream,pelvis,5)}}
 for(let i=0;i<5;i++){let z=side*(3.2+i*.85);rod([5.1,15,z],[5.5,23,z],.18,.10,'#53566c',legs[side===1?1:0][0],6)}
 }
 // layered scabbard, cord wrapping and belt ornaments
 rod([-3,28,-9],[-32,18,-12],1.7,1.2,black,pelvis,16);
 for(let i=0;i<5;i++)rod([-4-i*.8,27.7-i*.28,-9],[-4-i*.8,27.7-i*.28,-10.8],.26,.26,gold,pelvis,6);
 ell(-31,18,-12,1.7,1.4,1.4,gold,pelvis,12);
 for(let i=0;i<7;i++){let a=i*Math.PI/3.5;rod([7.8,28,0],[8.2,28+2*Math.cos(a),2*Math.sin(a)],.18,.18,cream,pelvis,6)}
}
 const mesh=new B.Mesh('hero-rig-'+id,scene),data=new B.VertexData();data.positions=new Float32Array(P);data.normals=new Float32Array(N);data.colors=new Float32Array(C);data.uvs=new Float32Array(UV);data.indices=P.length/3>65535?new Uint32Array(indices):new Uint16Array(indices);data.matricesIndices=new Float32Array(I);data.matricesWeights=new Float32Array(W);data.applyToMesh(mesh,false);mesh.skeleton=skeleton;mesh.numBoneInfluencers=4;mesh.computeBonesUsingShaders=true;mesh.material=material;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.setEnabled(false);skeleton.prepare();
 const zero=new B.Vector3(0,0,0),rot=bones.map(()=>zero.clone());let prevTime=null,blend=1;function pose(i,x,y,z){let p=rot[i];p.set(p.x+(x-p.x)*blend,p.y+(y-p.y)*blend,p.z+(z-p.z)*blend);bones[i].setRotation(p,B.Space.LOCAL)}
 return {mesh,skeleton,triangles:indices.length/3,update(h,t){blend=prevTime===null?1:1-Math.exp(-Math.max(0,Math.min(.12,t-prevTime))*22);prevTime=t;mesh.setEnabled(true);mesh.position.set(h.x,Math.abs(Math.sin(h.gait||0))*(h.walk?1.1:0),h.y);mesh.rotation.y=-(h.angle||0);let k=heavy?1.08:1;mesh.scaling.set(k*bodyWidth,k,k*bodyWidth);let walk=h.walk?Math.sin(h.gait||0):0,attack=h.attack||0,dash=h.dash?1:0,cast=h.cast||0,hit=h.hit||0;pose(pelvis,0,0,-dash*.12);pose(chest,0,walk*.045+attack*.12,-dash*.19+attack*.09-hit*.18);pose(head,0,0,.03*Math.sin(t*2+id));pose(cape,walk*.08,walk*.16,-.12-walk*.1-dash*.24);
 for(let i=0;i<2;i++){let s=i?1:-1,g=walk*s,[hi,kn,an]=legs[i],[sh,el,ha]=arms[i];pose(hi,0,0,g*.43-dash*.2);pose(kn,0,0,-Math.max(0,-g)*.65);pose(an,0,0,Math.max(0,-g)*.21);pose(sh,s*.06,i?attack*.8:0,-g*.32+(i?attack*1.05:0)+cast*.9);pose(el,0,0,.16+(i?attack*.44:0));pose(ha,0,0,i?attack*.32:0)}
 },hide(){mesh.setEnabled(false);prevTime=null},dispose(){mesh.dispose();skeleton.dispose()}};
}
