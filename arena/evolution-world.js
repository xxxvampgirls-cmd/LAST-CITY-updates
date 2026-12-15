window.EVO_WORLD = (() => {
  'use strict';
  const BRIDGES = [-32,0,32];
  const nearLane=x=>BRIDGES.some(a=>Math.abs(x-a)<4.65);
  const palette={reed:'#b4ba79',moss:'#74956c',pine:'#336a56',pinemid:'#558560',wood:'#523637',beam:'#825344',plaster:'#ebc98d',paper:'#ffcf76',stone:'#657c7c',path:'#afa089',slate:'#2c4856',jade:'#376c70',brick:'#9e4649'};
  function build({B,s,box,mat,statics,block,rnd}) {
    const V=B.Vector3,P=palette, shadow=[], footprints=[], petalFields=[];
    const fog=new B.Color3(.63,.73,.79);
    s.clearColor=new B.Color4(.60,.71,.76,1);
    s.fogMode=B.Scene.FOGMODE_NONE;s.fogColor=fog;s.fogStart=92;s.fogEnd=220;
    function color(hex,shade=1){let n=parseInt(hex.slice(1),16);return [(n>>16)*shade/255,((n>>8)&255)*shade/255,(n&255)*shade/255,1]}
    let chunks=new Map;
    function chunk(x,z){const k=Math.floor((x+100)/17)+','+Math.floor((z+100)/17);if(!chunks.has(k))chunks.set(k,{p:[],i:[],c:[]}); return chunks.get(k)}
    function face(q,pts,hex,shade=1){
      let base=q.p.length/3;let cl=color(hex,shade);
      for(let p of pts){q.p.push(...p);q.c.push(...cl)}
      for(let j=1;j+1<pts.length;j++)q.i.push(base,base+j,base+j+1)
    }
    function cub(x,y,z,w,h,d,col,a=0){
      let q=chunk(x,z),v=[],cs=Math.cos(a),si=Math.sin(a);
      for(let [ix,iy,iz] of [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]){
        let xx=ix*w/2,zz=iz*d/2;v.push([x+xx*cs+zz*si,y+iy*h/2,z+zz*cs-xx*si])}
      for(let [f,colr] of [[[0,1,5,4],.83],[[1,2,6,5],.89],[[2,3,7,6],.81],[[3,0,4,7],.91],[[4,5,6,7],1],[[3,2,1,0],.67]])
        face(q,f.map(i=>v[i]),col,colr)
    }
    function cones(x,y,z,r1,r2,h,hex,n=7,phase=0,shift=.15){
      let q=chunk(x,z),a=[],b=[];
      for(let i=0;i<n;i++){let t=phase+i*Math.PI*2/n;
        a.push([x+r1*Math.cos(t),y,z+r1*Math.sin(t)]);
        b.push([x+shift+r2*Math.cos(t),y+h,z+r2*Math.sin(t)])}
      face(q,b,hex,1);
      for(let i=0;i<n;i++){let j=(i+1)%n;face(q,[a[i],a[j],b[j],b[i]],hex,.81+i/n*.17)}
    }
    function bar(a,b,r,col,n=5){
      const u=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const v=V.Cross(u,Math.abs(u.y)>.8?V.Right():V.Up()).normalize().scale(r),w=V.Cross(u,v).normalize().scale(r);
      let q=chunk(a[0],a[2]), ring=[];
      for(let i=0;i<n;i++){let t=i*Math.PI*2/n,p=v.scale(Math.cos(t)).add(w.scale(Math.sin(t)));ring.push(p.asArray())}
      for(let i=0;i<n;i++){let j=(i+1)%n;face(q,[a,b,b,a].map((p,k)=>p.map((v,l)=>v+ring[k===0||k===1?i:j][l])),col,.83+i/n*.17)}
    }
    function stop(x,z,w,d){footprints.push({x,z,w:w/2,d:d/2})}
    function roof(x,y,z,w,d,col,hip=.75,rise=2.15){
      const q=chunk(x,z), seg=10, rows=5;
      for(let side of [-1,1])for(let row=0;row<rows;row++)for(let i=0;i<seg;i++){
        const v=(j,k)=>{
          const t=j/rows, u=k/seg*2-1;
          const lift=1.0*Math.pow(Math.abs(u),8)*Math.pow(t,2)+.30*Math.pow(t,6);
          return [x+u*(w/2-hip*(1-t)),y+rise*Math.pow(1-t,1.65)+lift,z+side*d/2*t];
        };
        const a=v(row,i),b=v(row,i+1),c=v(row+1,i+1),d0=v(row+1,i);
        face(q,side===1?[a,b,c,d0]:[b,a,d0,c],col,.91+(.04*Math.sin(i*4.7))+(.05*(row%2)));
        if(row===rows-1&&i%2===0)bar(d0,v(row+1,i+2),.072,'#324048',4);
      }
      for(let side of [-1,1])for(let k=0;k<rows;k++){
        let pts=[0,1,2,3].map((_,i)=>{let t=(k+(i>1?1:0))/rows,v=(i===1||i===2?1:-1);return [x+side*(w/2-hip+hip*t),y+rise*Math.pow(1-t,1.65)+1.0*t*t+.30*Math.pow(t,6),z+v*d/2*t]});
        face(q,pts,col,.87);
      }
      bar([x-w/2+hip-.3,y+rise+.09,z],[x+w/2-hip+.3,y+rise+.09,z],.15,'#b28e58',5);
      for(let side of [-1,1]){let xx=x+side*(w/2-hip);bar([xx,y+rise+.08,z],[xx+side*.53,y+rise+.53,z],.10,'#e5b969',5)}
    }
    function lamp(x,y,z,scale=1){
      const r=.23*scale;
      cones(x,y-.27*scale,z,r*.62,r,.12*scale,'#e18e56',8,0,0);
      cones(x,y-.15*scale,z,r,r,.33*scale,'#f9b96b',8,0,0);
      cones(x,y+.18*scale,z,r,r*.68,.14*scale,'#ffd387',8,0,0);
      cub(x,y+.33*scale,z,.36*scale,.09,.36*scale,P.wood);
      cub(x,y-.3*scale,z,.35*scale,.08,.35*scale,P.wood);
    }
    function standingLantern(x,z,h=2.8){
      cub(x,.12,z,.65,.24,.65,P.stone);cub(x,h/2,z,.17,h,.17,P.wood);cub(x,h,z,.17,.12,.75,P.wood);
      lamp(x,h-.3,z+.41,.85);
    }
    function house(x,z,w,d,h,kind,p){
      stop(x,z,w+.25,d+.20);shadow.push([x+.7,z+.4,w*1.3,d*1.3,.28]);
      cub(x,.13,z,w+.6,.26,d+.6,'#70867d');
      cub(x,h/2+.23,z,w,h,d,kind===1?'#b87866':P.plaster);
      for(let side of [-1,1]){
        for(let end of [-1,1])cub(x+side*(w/2-.05),h/2+.23,z+end*(d/2-.04),.21,h+.19,.23,P.wood);
        cub(x+side*w/2,h+.08,z,.14,.32,d+.12,P.beam);
        for(let gap of [-1,0,1])cub(x+side*(w/2+.01),h/2+.22,z+gap*d*.25,.16,h,.16,P.beam);
      }
      for(let end of [-1,1]){
        let zz=z+end*(d/2+.06);
        cub(x,h*.73,zz,w+.12,.14,.15,P.wood);cub(x,.55,zz,w+.12,.24,.15,P.wood);
        for(let side of [-1,1]){
          let cx=x+side*w*.27;
          cub(cx,h*.53,zz+.14*end,w*.23,.90,.10,P.beam);cub(cx,h*.53,zz+.20*end,w*.205,.73,.09,P.paper);
          for(let j=-2;j<=2;j++)cub(cx+j*w*.033,h*.53,zz+.25*end,.04,.76,.05,P.wood);
          cub(cx,h*.53,zz+.26*end,w*.21,.04,.045,P.wood);
        }
        cub(x,h*.38,zz,w*.21,h*.57,.20,'#4c4442');
        for(let side of [-1,1])cub(x+side*w*.107,h*.38,zz+.11*end,.11,h*.59,.11,P.wood);
      }
      roof(x,h+.1,z,w+2,d+2,p,.92,kind===0?1.42:1.94);
      if(kind===2){
        cub(x,h+2.07,z,w*.50,1.5,d*.57,'#d9b582');
        roof(x,h+2.61,z,w*.65,d*.73,P.jade,.65,1.35);
      }
      for(let side of [-1,1])lamp(x+side*w*.19,h*.62,z-d/2-.38,.75);
      for(let i=0;i<3;i++)cub(x,.09+i*.10,z-d/2-i*.34,w*.3+.7,.08+i*.10,.55,'#a9a394');
    }
    function gate(x,z,w,h,team){
      const col=team?'#a84f4b':'#3b797f';
      for(let side of [-1,1]){
        cub(x+side*w*.40,h*.44,z,.45,h*.88,.46,col);
        cub(x+side*w*.40,.32,z,.73,.64,.73,P.stone);
      }
      cub(x,h*.76,z,w,.23,.42,col);cub(x,h*.91,z,w*1.1,.32,.52,col);
      roof(x,h*.98,z,w*1.21,1.72,team?P.brick:P.slate,.38,.49);
      cub(x,h*.83,z-.30,1,.53,.16,'#dcc387');
      lamp(x-w*.26,h*.66,z-.12,.66);lamp(x+w*.26,h*.66,z-.12,.66);
    }
    function pagoda(x,z,team){
      stop(x,z,7,6);shadow.push([x+1.2,z+1.6,12,12,.36]);
      cub(x,.28,z,8,.56,7,'#71847d');
      for(let j=0;j<4;j++){
        let w=6-j*.99,d=5.6-j*.91,y=.5+j*2.19;
        cub(x,y+1.01,z,w,2.02,d,'#d6a979');
        for(let a of [-1,1])for(let b of [-1,1])
          cub(x+a*w*.48,y+1.03,z+b*d*.48,.27,2.02,.27,team?P.brick:P.jade);
        for(let a of [-1,1]){cub(x,y+.99,z+a*d*.51,w*.43,1.10,.13,P.wood);cub(x,y+.99,z+a*d*.52,w*.29,.75,.12,'#e1ab61')}
        roof(x,y+1.72,z,w+2.44,d+2.32,team?P.brick:P.jade,.88,1.24);
      }
      cones(x,10.30,z,.32,.10,1.58,'#d4aa60',8,0,0);
      for(let j=0;j<4;j++)cones(x,10.44+j*.25,z,.35-j*.055,.35-j*.055,.05,'#c98950',8,0,0);
    }
    function blossom(x,z,r,pink){
      let h=2.4+r*.66, t= (rnd()-.5)*1.6;
      bar([x,0,z],[x+t*.50,h*.49,z],r*.15,'#5e4c46',7);
      bar([x+t*.50,h*.49,z],[x+t,h,z-.2],r*.10,'#72594b',7);
      let colors=pink?['#b65f84','#cd7a99','#df93ad','#edb1bd']:['#346856','#4f8261','#5f9871','#86ac75'];
      for(let a=0;a<5;a++){
        let an=a*2.4+r, rr=r*(.57+rnd()*.26),xx=x+Math.cos(an)*rr,zz=z+Math.sin(an)*rr,y=h-.3+rnd()*r*.57;
        bar([x+t*.50,h*.45,z],[xx,y,zz],r*.064,'#705249',5);
        let size=r*(.4+rnd()*.21);
        cones(xx,y-size*.25,zz,size*.83,size,size*.30,colors[0],6,a);
        cones(xx,y+size*.05,zz,size,size*.70,size*.51,colors[1+a%3],6,a);
        cones(xx,y+size*.56,zz,size*.70,size*.31,size*.31,colors[2+a%2],6,a);
      }
      shadow.push([x+.25,z+.35,2.43*r,2.29*r,.23]);
      stop(x,z,.59,.59);
    }
    function pine(x,z,r){
      const h=r*(3.5+rnd()*1.2);
      cones(x,0,z,r*.15,r*.093,h*.90,'#785d51',6);
      for(let j=0;j<4;j++){
        let w=r*(1.07-j*.18),y=h*(.30+j*.13);
        cones(x,y,z,w,w*.82,.24*r,j%2?P.pinemid:P.pine,7,j*.16,0);
        cones(x,y+.24*r,z,w*.82,w*.16,h*.28,j%2?P.pine:P.pinemid,7,j*.16,0);
      }
      shadow.push([x+.2,z+.4,2.25*r,2.00*r,.20]);stop(x,z,.52,.52);
    }
    function mountain(x,z,r,h){
      const q=chunk(x,z), steps=9, base=[];
      for(let j=0;j<steps;j++){let a=j*Math.PI*2/steps;let v=r*(.83+rnd()*.23);base.push([x+Math.cos(a)*v,0,z+Math.sin(a)*v])}
      const heights=[0,.28,.50,.67,.83,1], scales=[1,.82,.61,.41,.27,0], colors=['#647f7d','#668589','#7b969b','#9caeb3','#d6e0df'];
      const rings=heights.map((y,k)=>base.map((pt,j)=>[x+(pt[0]-x)*scales[k]+y*4,y*h+(k>0&&k<5?Math.sin(j*14.4+k)*h*.049:0),z+(pt[2]-z)*scales[k]+y*1.4]));
      for(let k=0;k<5;k++)for(let j=0;j<steps;j++){
        let n=(j+1)%steps,a=rings[k][j],b=rings[k][n],c=rings[k+1][n],d=rings[k+1][j];
        face(q,[a,c,b],colors[k],.78+.16*Math.sin(j*.64+1)+.11);face(q,[a,d,c],colors[k],.82+.17*Math.sin(j*.64+1)+.11);
      }
    }
    function bridge(x){
      shadow.push([x,0,10,15,.24]);
      for(let i=-11;i<=11;i++){
        let z=i*.535,y=.11+Math.max(0,1-(z/6.4)**2)*.36;
        cub(x,y,z,8.75,.19,.52,i%4===0?'#a07d5d':'#b39268');
        if(i%4===0)for(let side of [-1,1]){
          cub(x+side*4.21,y+.53,z,.24,1.20,.27,P.brick);cub(x+side*4.21,y+1.14,z,.37,.15,.36,'#694846');
        }
        if(i<11)for(let side of [-1,1]){
          let zz=z+.535,yy=.11+Math.max(0,1-(zz/6.4)**2)*.36;
          for(let off of [.45,.86])bar([x+side*4.21,y+off,z],[x+side*4.21,yy+off,zz],.08,P.wood,4);
        }
      }
      for(let end of [-1,1])for(let side of [-1,1])standingLantern(x+side*4.5,end*6.6,2.45);
    }
    function plant(x,z,scale=1,col=P.reed){
      const q=chunk(x,z);
      for(let j=0;j<4;j++){
        let xx=x+(rnd()-.5)*.38*scale, zz=z+(rnd()-.5)*.4*scale,hh=scale*(.2+rnd()*.47),sx=(rnd()-.5)*.5*scale;
        face(q,[[xx-.041*scale,0,zz],[xx+.041*scale,0,zz],[xx+sx,hh,zz+.12*scale]],col,.78+j*.09);
      }
    }
    function rock(x,z,r,col=P.stone){
      let w=r*(.66+rnd()*.21),h=r*(.54+rnd()*.62);
      cones(x,0,z,r*.73,r,h*.29,col,6,r*.3,0);
      cones(x,h*.29,z,r,w,h*.64,col,6,r*.3,r*.16);
      shadow.push([x+.1,z+.2,r*2.2,r*1.9,.16]);
    }
    function paving(ctx){
      const px=x=>(x+90)*2048/180,pz=z=>(90-z)*2048/180;
      const rect=(x,z,w,d)=>ctx.fillRect(px(x-w*.5),pz(z+d*.5),w*2048/180,d*2048/180);
      let seed=13441;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
      let soil=ctx.createLinearGradient(0,0,2048,2048);
      soil.addColorStop(0,'#6f8c72');soil.addColorStop(.49,'#8a9a6f');soil.addColorStop(1,'#617e65');ctx.fillStyle=soil;ctx.fillRect(0,0,2048,2048);
      for(let i=0;i<1550;i++){
        let x=random()*2048,z=random()*2048,r=8+random()*70;
        let g=ctx.createRadialGradient(x,z,0,x,z,r);
        g.addColorStop(0,i%2?'rgba(35,76,59,.13)':'rgba(189,177,107,.22)');g.addColorStop(1,'rgba(100,121,84,0)');
        ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2);
      }
      ctx.fillStyle='#8b9078';rect(0,0,180,9.35);
      ctx.fillStyle='#7a846f';rect(0,0,180,7.65);
      ctx.fillStyle='#9f967c';
      for(let lane of BRIDGES){rect(lane,0,lane===0?8.25:5.5,178)}
      for(let z of [-65,-33,33,65])rect(0,z,78,5);
      ctx.fillStyle='#b3a387';for(let z of [-72,72])rect(0,z,16,17);
      let onRoad=(x,z)=>nearLane(x)||[33,65].some(a=>Math.abs(Math.abs(z)-a)<2.5);
      for(let i=0;i<18000;i++){
        let x=random()*180-90,z=random()*180-90,r=random();
        if(Math.abs(z)<4.5)continue;
        if(onRoad(x,z)){
          ctx.fillStyle=['#b0a58b','#8f8b76','#a89b80','#b7ae99','#988e78'][i%5];
          rect(x,z,.11+r*.58,.11+r*.67);
        }else{
          ctx.fillStyle=['rgba(43,75,60,.21)','rgba(162,164,111,.38)','rgba(132,154,100,.44)','rgba(80,111,78,.39)'][i%4];
          rect(x,z,.08+r*.31,.10+r*.30);
        }
      }
      for(let [x,z,w,d,a] of shadow){
        ctx.save();ctx.translate(px(x),pz(z));ctx.scale(w*2048/360,d*2048/360);
        let g=ctx.createRadialGradient(0,0,.08,0,0,1);g.addColorStop(0,'rgba(32,46,43,'+a+')');g.addColorStop(1,'rgba(32,46,43,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
    }
    // Keep the original placements, RNG stream, shadows and collision footprints.
    // Redirect only geometry into per-model fallback batches for orthographic LOD.
    const assets=EVO_ASSETS(B,s);
    function variant(x,z,n=3){return 1+Math.abs(Math.round(13*x+37*z))%n}
    function detail(draw,describe){
      return (...args)=>{
        const [path,...pose]=describe(...args);
        assets.record(path,pose,batch=>{
          const previous=chunks;
          chunks=batch;
          try{draw(...args)}finally{chunks=previous}
        });
      };
    }
    standingLantern=detail(standingLantern,(x,z,h)=>['Props/Lantern',x,z,0,h]);
    house=detail(house,(x,z,w,d,h,kind)=>[
      'Buildings/'+['House','Forge','Barracks'][kind]+(x<0?1:3),x,z,w+1,h+1.9,d+1,z<0?Math.PI:0]);
    pagoda=detail(pagoda,(x,z)=>['Buildings/Temple3',x,z,9,11,8,z<0?Math.PI:0]);
    gate=detail(gate,(x,z,w,h)=>['Walls/Gate',x,z,w*1.32,h+1,2]);
    bridge=detail(bridge,x=>['Paths/WoodBridge',x,0,9.1,.95,12.4]);
    blossom=detail(blossom,(x,z,r,pink)=>[
      'Trees/'+(pink?'Sakura':'Maple')+variant(x,z),x,z,2.55*r,3.3+r,2.55*r,x]);
    pine=detail(pine,(x,z,r)=>['Trees/'+(variant(x,z,5)===1?'Bamboo2':'Pine'+variant(x,z)),x,z,2.2*r,4.3*r,2.2*r,z]);
    // Use closed, terrain-matched mountain geometry at every zoom.
    rock=detail(rock,(x,z,r)=>['Stone/'+(r>1?'Crag2':'Scree2'),x,z,2*r,r,1.7*r,x]);
    plant=detail(plant,(x,z,k)=>['Flora/'+(variant(x,z,9)===1?'Flower1':'Grass1'),x,z,0,.52*k,0,x]);
    for(let team of [0,1]){
      let sign=team?1:-1, tint=team?P.brick:P.jade;
      for(let side of [-1,1]){
        const x=side*1;
        house(x*12,sign*45,6.1,5.8,3.1,0,tint);house(x*23,sign*51,7.1,7.1,3.55,2,P.slate);
        house(x*11.5,sign*57.5,6.5,5.7,2.94,1,team?P.slate:P.brick);
        house(x*22.4,sign*71.25,7.7,6.2,3.45,0,tint);
        if((side===1)!==!!team)pagoda(side*14.8,sign*77,team);
        else house(side*11.7,sign*78.3,6.7,6.3,3.1,2,P.slate);
        for(let z of [17.5,36,62,74,83])standingLantern(side*4.9,sign*z,2.85);
        blossom(side*6.3,sign*69.7,1.30,true);
        blossom(side*8.1,sign*63.3,1.24,true);
        blossom(side*15.8,sign*52.3,1.37,true);
        petalFields.push([side*6.7,sign*68]);
        for(let z of [19,26,43,61,84]){
          let bx=side*(35.9+rnd()*5.5);
          blossom(bx,sign*z,1.4+rnd()*.53,true);
        }
        for(let i=0;i<5;i++){
          let xx=side*(8.5+i*1.8),zz=sign*23.8;
          cub(xx,.17,zz,1.74,.35,.65,'#807f72');cub(xx,.47,zz,.24,.48,.72,'#5d7773');
        }
        for(let i=0;i<3;i++)block(side*(12+i*2.15),sign*30.8,'stone',1.25);
      }
      gate(0,sign*64,8.3,4.9,team);
      for(let side of [-1,1])for(let x of [7,10.7,18.1,30.2])blossom(x*side,sign*(36.5+(Math.abs(x*3.9)%6)),1.22+rnd()*.49,true);
    }
    for(let x of BRIDGES)bridge(x);
    for(const [cx,cz] of [[-17,-15],[17,15]]){
      for(let j=0;j<12;j++){const a=j*Math.PI/6;rock(cx+Math.cos(a)*5.6,cz+Math.sin(a)*5.6,.65,'#a69b73');}
      for(let j=0;j<7;j++){const a=j*2.399;const x=cx+Math.cos(a)*8,z=cz+Math.sin(a)*8;if(!nearLane(x)&&Math.abs(z)>5)pine(x,z,1.3);}
      standingLantern(cx-4,cz-4,3.4);standingLantern(cx+4,cz+4,3.4);
    }
    for(const sign of [-1,1])for(const side of [-1,1])for(let j=0;j<5;j++)block(side*(46+j*2.4),sign*39,'wood',2.1);
    for(let side of [-1,1]){
      for(let k=0;k<4;k++)mountain(side*(77+rnd()*13),-75+k*47,14+rnd()*7,10+rnd()*17);
      for(let i=0;i<80;i++){
        let x=side*(42+rnd()*44),z=rnd()*167-83.5;
        if(Math.abs(z)<7)continue;
        if(i%9===0)blossom(x,z,1.35+rnd()*.6,i%2===0);
        else if(i%5===0){rock(x,z,1.1+rnd(),i%2?'#788e89':'#aab8a2');if(Math.abs(x)<56)block(x-side*2.5,z,'stone',1.37)}
        else pine(x,z,.84+rnd()*.61);
      }
      for(let i=0;i<12;i++){
        let x=side*(8.5+rnd()*20),z=(rnd()>.5?1:-1)*(9+rnd()*16);
        if(!nearLane(x))blossom(x,z,1.1+rnd()*.54,i%3!==1);
      }
      for(let i=0;i<220;i++){
        let x=(rnd()-.5)*176,z=side*(4.35+rnd()*3.4);
        if(nearLane(x))continue;
        if(i%5===0)rock(x,z,.22+rnd()*.51);
        else plant(x,z,.61+rnd()*.57,i%4===0?'#9ba36f':P.reed);
      }
    }
    for(let i=0;i<450;i++){
      let x=rnd()*174-87,z=rnd()*174-87;
      if(nearLane(x)||Math.abs(z)<7||[33,65].some(a=>Math.abs(Math.abs(z)-a)<3.5))continue;
      if(Math.abs(x)<38&&Math.abs(z)>34)continue;
      plant(x,z,.49+rnd()*.85,i%3===0?'#a7ae77':P.moss);
    }
    const gm=new B.StandardMaterial('Evolution painted ground',s),tx=new B.DynamicTexture('Earth, pebbles and baked shadows',2048,s,true);
    const gctx=tx.getContext();paving(gctx);tx.update();gm.diffuseTexture=tx;gm.specularColor=B.Color3.Black();
    for(let side of [-1,1]){
      cub(side*89.8,-1.55,0,.46,3.1,180,'#52675e');
      cub(0,-1.55,side*89.8,180,3.1,.46,'#68796b');
      cub(side*90.45,-3.00,0,.9,.28,181.3,'#85947d');
      cub(0,-3.00,side*90.45,180, .28,.90,'#83907c');
    }
    const earth=B.MeshBuilder.CreateGround('Earth and cobbles',{width:180,height:180},s);earth.material=gm;earth.isPickable=false;earth.freezeWorldMatrix();
    let flat=new B.StandardMaterial('Evolution • terrain colors',s);flat.diffuseColor=new B.Color3(.91,.91,.91);flat.specularColor=B.Color3.Black();flat.backFaceCulling=false;flat.freeze();
    function bake(name,geometry,freeze=true){
      return [...geometry].map(([key,{p,i,c}])=>{
        const m=new B.Mesh(name+' '+key,s),v=new B.VertexData;v.positions=p;v.indices=i;v.colors=c;
        const n=[];B.VertexData.ComputeNormals(p,i,n);v.normals=n;v.applyToMesh(m);
        m.material=flat;m.isPickable=false;if(freeze)m.freezeWorldMatrix();return m;
      });
    }
    bake('District',chunks);
    function fortVisual(x,z,team,core){
      const main=chunks;chunks=new Map;
      try{
        const crest=team?'#ad5a4e':'#5a9791',tile=team?'#754346':'#3e6675';
        const ax=core?3.9:2.5,az=core?3.25:2.25,H=core?4.3:4.05;
        for(let q=0;q<3;q++){
          cub(x,.105+q*.185,z,ax+1.15-q*.22,.21,az+1.15-q*.22,['#53605b','#72817c','#778881'][q]);
        }
        cub(x,H/2+.44,z,ax,H,az,core?'#d8ba8e':'#938c7d');
        for(let side of [-1,1]){
          for(let k of [-1,1])cub(x+k*ax*.49,H/2+.58,z+side*az*.49,.31,H+.20,.32,crest);
          cub(x,H-.56,z+side*az*.51,ax+.34,.16,.18,crest);
          cub(x,H*.56,z+side*az*.51,ax*.34,.66,.26,P.wood);
          cub(x,H*.56+.01,z+side*az*.56,ax*.27,.53,.11,'#e7b470');
          for(let k=-2;k<=2;k++)cub(x+k*ax*.046,H*.56,z+side*az*.60,.045,.54,.044,P.wood);
          for(let k of [-1,1])lamp(x+k*ax*.42,H-.34,z+side*az*.69,.77);
        }
        roof(x,H+.12,z,ax+2.13,az+2.05,tile,.66,1.27);
        if(core){
          cub(x,H+1.40,z,ax*.52,1.2,az*.57,P.plaster);
          roof(x,H+1.96,z,ax*.73,az*.94,tile,.53,1.17);
          cones(x,H+3.07,z,.34,.13,.49,'#d9ac6b',8,0,0);
        }else{
          cub(x,H+1.29,z,.85,.39,.93,crest);
          cub(x,H+1.51,z,.76,.18,.88,'#313f47');
        }
        return bake(core?'Clan keep':'Defense tower',chunks);
      }finally{chunks=main}
    }
    const riverMat=new B.ShaderMaterial('River currents',s,{vertexSource:`
      precision highp float; attribute vec3 position; attribute vec2 uv;
      uniform mat4 worldViewProjection; varying vec2 p;
      void main(){p=uv;gl_Position=worldViewProjection*vec4(position,1.0);}
    `,fragmentSource:`
      precision mediump float; varying vec2 p; uniform float t;
      void main(){
        float u=p.x*44.0,v=p.y;
        float a=sin((u+t*.46)*4.8+v*32.+sin(v*48.+u*.9)*1.4);
        float b=sin(u*7.9-t*.85+v*44.);
        float rim=pow(abs(2.*v-1.),13.);
        float gleam=smoothstep(.77,1.,(a+b)*.5);
        vec3 deep=vec3(.18,.38,.45),lit=vec3(.26,.53,.58),foam=vec3(.54,.71,.68);
        vec3 col=mix(deep,lit,.42+(.19*a+.13*b)+v*.16);
        col=mix(col,foam,gleam*.31+rim*(.22+.13*a));
        gl_FragColor=vec4(col,1.0);
      }
    `},{attributes:['position','uv'],uniforms:['worldViewProjection','t']});
    const river=B.MeshBuilder.CreateGround('Moonwater River',{width:180,height:7.6},s);
    river.position.y=.035;river.material=riverMat;river.isPickable=false;river.freezeWorldMatrix();riverMat.setFloat('t',0);
    // A single mesh animates windborne petals entirely in the vertex shader.
    const pm=new B.ShaderMaterial('Cherry blossom drift',s,{vertexSource:`
      precision highp float; attribute vec3 position; attribute vec2 uv;
      uniform mat4 worldViewProjection; uniform float t; varying vec2 v;
      void main(){
        v=uv; float seed=position.y, fade=fract(t*.16+seed);
        float a=t*1.4+seed*22.0;
        vec3 p=vec3(position.x+fade*3.9+sin(a)*.35,4.5-fade*4.43,position.z+sin(a*.42)*.95+fade*1.9);
        p.x+=(uv.x-.5)*.12*cos(a)-(uv.y-.5)*.10*sin(a);
        p.z+=(uv.x-.5)*.12*sin(a)+(uv.y-.5)*.10*cos(a);
        p.y+=(uv.y-.5)*.12*sin(a*.76);
        gl_Position=worldViewProjection*vec4(p,1.0);
      }
    `,fragmentSource:`
      precision mediump float; varying vec2 v;
      void main(){
        if(length((v-.5)*vec2(1.,1.21))>.47) discard;
        gl_FragColor=vec4(1.,.70+v.y*.12,.77+v.y*.13,1.);
      }
    `},{attributes:['position','uv'],uniforms:['worldViewProjection','t']});
    pm.backFaceCulling=false;
    const drift=new B.Mesh('Windborne cherry petals',s),vd=new B.VertexData;
    vd.positions=[];vd.indices=[];vd.uvs=[];
    for(let [x,z] of petalFields)for(let j=0;j<15;j++){
      let i=vd.positions.length/3,xx=x+(rnd()-.5)*4,zz=z+(rnd()-.5)*5,off=rnd();
      for(let k=0;k<4;k++)vd.positions.push(xx,off,zz);
      vd.indices.push(i,i+1,i+2,i,i+2,i+3);vd.uvs.push(0,0,1,0,1,1,0,1)
    }
    vd.applyToMesh(drift);drift.material=pm;drift.isPickable=false;drift.alwaysSelectAsActiveMesh=true;drift.freezeWorldMatrix();
    assets.install(bake,river);
    pm.setFloat('t',0);
    return {
      fortVisual,actor:assets.actor,stats:assets.stats,
      blocked(x,z){return footprints.some(f=>Math.abs(x-f.x)<f.w+.44&&Math.abs(z-f.z)<f.d+.44)},
      tick(dt,elapsed,player){assets.tick(player);riverMat.setFloat('t',elapsed%720);pm.setFloat('t',elapsed%720)}
    };
  }
  return {build};
})();
