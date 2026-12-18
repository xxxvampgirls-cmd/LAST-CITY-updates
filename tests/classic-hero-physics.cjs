const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const {test}=require('node:test');
const {strict:assert}=require('node:assert');
const html=readFileSync(require('node:path').join(__dirname,'../arena/index.html'),'utf8');
const separation=html.match(/^for\(let i=0;i<heroes.length;i\+\+\)\{let a=heroes\[i\].*?\}separateWave\(dt\)/m)?.[0].replace(/separateWave\(dt\)$/, '');
const section=(from,to)=>html.slice(html.indexOf(from),html.indexOf(to,html.indexOf(from)));
function world(){
 const env=vm.createContext({});
 vm.runInContext(`
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const alive=h=>h.hp>0;
 const crossesWater=()=>false;
 let time=1,S=800,modernSerial=1,idx=0;
 const river={blocked:(x,y)=>x>350&&x<450&&(y<360||y>440)};
 const rocks=[],towers=[],bases=[],bush=[],camps=[],bosses=[];
 let heroes=[];
 let player=null;
 const paths=[200,400,600];
 const along=(lane,f)=>({x:100+600*f,y:lane});
 const pathlen=()=>0;
 `+section('function obstacleRadius','function inCover')+`
 function relax(dt){if(typeof separateHeroes==='function')separateHeroes(dt);else {
 ${separation??''}
 }}
 function build(){
  heroes=[];
  for(let team=0;team<2;team++)for(let i=0;i<5;i++){
   const h={x:0,y:0,kind:'hero',team,i,lane:[0,1,2,2,1][i],hp:100,angle:0};
   const preferred=along(paths[h.lane],team?.92:.08);
   Object.assign(h,typeof heroSpawnAt==='function'?heroSpawnAt(h,preferred):nearestFree(preferred));
   heroes.push(h);
  }
  return heroes;
 }
 `,env);
 return s=>vm.runInContext(s,env);
}
test('all ten slots spawn on separate legal ground and respawn into a free slot',()=>{
 const w=world();
 const result=w(`build(); heroes.every((h,i)=>free(h.x,h.y)&&heroes.slice(i+1).every(q=>D(h,q)>=28))`);
 assert.equal(result,true);
 assert.equal(w(`let h=heroes[0],q=heroes[3];Object.assign(q,spawnPoint(h)); const p=spawnPoint(h);D(p,q)>=28&&free(p.x,p.y)`),true);
});
test('each hero respects the other body and can walk around it',()=>{
 const w=world();
 for(let id=0;id<10;id++){
  const r=w(`(()=>{build(); let a=heroes[${id}],b=heroes[(${id}+1)%10];heroes=[a,b];Object.assign(a,{x:120,y:400,angle:0});Object.assign(b,{x:165,y:400});
  let min=Infinity;for(let i=0;i<50;i++){move(a,{x:210,y:400},3);min=Math.min(min,D(a,b));}
  return [a.x,min];})()`);
  assert.ok(r[0]>205,`slot ${id} did not pass`);
  assert.ok(r[1]>=24,`slot ${id} crossed the other body`);
 }
});
test('a dash stops at contact and cannot turn sideways or walk through a riverbank',()=>{
 const w=world();
 const r=w(`build();let a=heroes[0],b=heroes[1];heroes=[a,b];
 Object.assign(a,{x:120,y:400,angle:0,dashMotion:{end:2}});Object.assign(b,{x:165,y:400});
 move(a,{x:300,y:400},95);[a.x,a.y,D(a,b),a.dashMotion]`);
 assert.ok(r[0]<143&&r[0]>120);assert.equal(r[1],400);
 assert.ok(r[2]>=24);assert.equal(r[3],null);
 assert.equal(w(`heroes=[a];Object.assign(a,{x:345,y:330,dashMotion:{end:2}});move(a,{x:500,y:330},150);!river.blocked(a.x,a.y)&&a.y===330`),true);
});

test('separation uses body width and does not push a hero into a wall or third body',()=>{
 const w=world();
 const result=w(`build();let [a,b,c]=[heroes[2],heroes[7],heroes[1]];heroes=[a,b,c];
 rocks.push({x:90,y:400,r:12});modernSerial++;
 Object.assign(a,{x:127,y:400});Object.assign(b,{x:152,y:400});Object.assign(c,{x:199,y:400});
 for(let i=0;i<30;i++)relax(1/60);
 [D(a,b),D(b,c),a.x]`);
 assert.ok(result[0]>=33.97,'broad heroes still overlap');
 assert.ok(result[1]>=30,'separation pushed into a third hero');
 assert.ok(result[2]>=125,'separation pushed into a rock');
});

test('path planning does not send a wide hero through a gap its body cannot use',()=>{
 const w=world();
 const r=w(`build();const a=heroes[2],b={x:300,y:400};
 Object.assign(a,{x:150,y:400});
 rocks.push({x:224,y:429,r:10});modernSerial++;
 const heavyDirect=direct(a,b);
 const route=findRoute(a,b);
 [heavyDirect,route.length,route.at(-1)?.x]`);
 assert.equal(r[0],false);
 assert.ok(r[1]>1);
 assert.equal(r[2],300);
});

test('the largest hero can reach the existing healing ring around a base',()=>{
 const w=world();
 const r=w(`build();const h=heroes[2],b={x:500,y:400,kind:'base',hp:100};
 heroes=[h];bases.push(b);modernSerial++;Object.assign(h,{x:655,y:400});
 for(let i=0;i<25;i++)navigate(h,{x:610,y:400},4);
 D(h,b)`);
 assert.ok(r>=106&&r<115);
});
