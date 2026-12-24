/* LAST CITY local motion library. No network calls or external assets. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LCMotionLibrary=api})(globalThis,function(){
'use strict';
const read=(buffer)=>{const b=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer),d=new DataView(b.buffer,b.byteOffset,b.byteLength);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==b.byteLength)throw Error('Нужен корректный GLB 2.0');let off=12,json,bin;while(off<b.length){const n=d.getUint32(off,true),t=d.getUint32(off+4,true);if(off+8+n>b.length)throw Error('Повреждён GLB');const x=b.slice(off+8,off+8+n);if(t===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(x));if(t===0x004e4942)bin=x;off+=8+n}if(!json||!bin||json.buffers?.length!==1||json.buffers[0].uri)throw Error('Только самодостаточный GLB');return {j:json,b:bin}};
function write(g){let j=new TextEncoder().encode(JSON.stringify(g.j)),jp=(j.length+3)&~3,bp=(g.b.length+3)&~3,out=new Uint8Array(12+8+jp+8+bp),d=new DataView(out.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,out.length,true);d.setUint32(12,jp,true);d.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jp);out.set(j,20);d.setUint32(20+jp,bp,true);d.setUint32(24+jp,0x004e4942,true);out.set(g.b,28+jp);return out}
const clone=x=>JSON.parse(JSON.stringify(x)),norm=q=>{const l=Math.hypot(...q);if(l<1e-8)throw Error('Invalid quaternion');return q.map(v=>v/l)};
function quatMul(a,b){return norm([a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]])}
function eulerQuat(deg){if(deg.length!==3||deg.some(x=>!Number.isFinite(x)||Math.abs(x)>180))throw Error('Угол должен быть в пределах ±180°');const q=deg.map((v,i)=>{const a=v*Math.PI/360,r=[0,0,0,Math.cos(a)];r[i]=Math.sin(a);return r});return quatMul(quatMul(q[0],q[1]),q[2])}
function slerp(a,b,t){let dot=a.reduce((s,v,i)=>s+v*b[i],0);if(dot<0){b=b.map(v=>-v);dot=-dot}dot=Math.min(1,dot);if(dot>.9995)return norm(a.map((v,i)=>v+t*(b[i]-v)));const th=Math.acos(dot),den=Math.sin(th);return norm(a.map((v,i)=>(v*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/den))}
function accessor(g,i,n){const a=g.j.accessors[i];if(!a||a.componentType!==5126||a.sparse||a.normalized||a.type!==(n===1?'SCALAR':'VEC4'))throw Error('Этот канал не поддерживается: нужен FLOAT, LINEAR, без sparse');const v=g.j.bufferViews[a.bufferView],d=new DataView(g.b.buffer,g.b.byteOffset,g.b.byteLength);if(!v||v.buffer!==0)throw Error('Invalid bufferView');const off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||4*n;return Array.from({length:a.count},(_,k)=>Array.from({length:n},(_,l)=>d.getFloat32(off+k*stride+4*l,true)))}
function add(g,rows,n){if(!rows.length)throw Error('No frames');const off=(g.b.length+3)&~3,b=new Uint8Array(off+rows.length*n*4),d=new DataView(b.buffer);b.set(g.b);rows.forEach((r,i)=>r.forEach((v,k)=>{if(!Number.isFinite(v))throw Error('Invalid keyframe');d.setFloat32(off+(i*n+k)*4,v,true)}));g.b=b;const vi=g.j.bufferViews.length;g.j.bufferViews.push({buffer:0,byteOffset:off,byteLength:rows.length*n*4});const i=g.j.accessors.length,a={bufferView:vi,componentType:5126,count:rows.length,type:n===1?'SCALAR':'VEC4'};if(n===1){a.min=[rows[0][0]];a.max=[rows.at(-1)[0]]}g.j.accessors.push(a);g.j.buffers[0].byteLength=b.length;return i}
function list(buffer){const {j}=read(buffer);return {clips:(j.animations||[]).map((a,i)=>({i,name:a.name||('Clip '+i),channels:a.channels.length,duration:Math.max(...a.samplers.map(s=>j.accessors[s.input]?.max?.[0]??0))})),joints:[...new Set((j.skins||[]).flatMap(s=>s.joints))].map(i=>({i,name:j.nodes[i]?.name||('Joint '+i)}))}}
function pruneBasic(g){
 if(g.j.extensionsUsed?.length||g.j.extensionsRequired?.length)return g; // preserve unknown extension references.
 const refs=[];for(const m of g.j.meshes||[])for(const p of m.primitives||[]){for(const k of Object.keys(p.attributes||{}))refs.push([p.attributes,k]);if(p.indices!==undefined)refs.push([p,'indices']);for(const t of p.targets||[])for(const k of Object.keys(t))refs.push([t,k])}
 for(const x of g.j.skins||[])if(x.inverseBindMatrices!==undefined)refs.push([x,'inverseBindMatrices']);
 for(const a of g.j.animations||[])for(const s of a.samplers||[])refs.push([s,'input'],[s,'output']);
 const ids=[...new Set(refs.map(([o,k])=>o[k]))].sort((a,b)=>a-b),map=new Map(ids.map((x,i)=>[x,i]));for(const [o,k] of refs)o[k]=map.get(o[k]);g.j.accessors=ids.map(i=>g.j.accessors[i]);
 const vr=[];for(const a of g.j.accessors){if(a.bufferView!==undefined)vr.push([a,'bufferView']);if(a.sparse){vr.push([a.sparse.indices,'bufferView'],[a.sparse.values,'bufferView'])}}for(const x of g.j.images||[])if(x.bufferView!==undefined)vr.push([x,'bufferView']);
 const vi=[...new Set(vr.map(([o,k])=>o[k]))].sort((a,b)=>a-b),vm=new Map(vi.map((x,i)=>[x,i]));for(const [o,k] of vr)o[k]=vm.get(o[k]);let length=0;const chunks=vi.map(i=>{const v={...g.j.bufferViews[i]},orig=v.byteOffset||0;length=(length+3)&~3;v.byteOffset=length;length+=v.byteLength;return [v,g.b.slice(orig,orig+v.byteLength)]});const bytes=new Uint8Array(length);for(const [v,b] of chunks)bytes.set(b,v.byteOffset);g.b=bytes;g.j.bufferViews=chunks.map(x=>x[0]);g.j.buffers[0].byteLength=bytes.length;return g
}
function exportClip(buffer,index){const g=read(buffer),a=g.j.animations?.[index];if(!a)throw Error('Выберите движение');g.j.animations=[a];return write(pruneBasic(g))}
function editRotation(buffer,index,node,sec,deltaDeg,radius=.08){
 const g=read(buffer),a=g.j.animations?.[index];if(!a||!g.j.nodes[node])throw Error('Выберите клип и сустав');if(!Number.isFinite(sec)||sec<0||!Number.isFinite(radius)||radius<=0||radius>1)throw Error('Неверное время/радиус правки');
 const c=a.channels.find(c=>c.target.node===node&&c.target.path==='rotation');if(!c)throw Error('У сустава нет существующего канала вращения, исходник не изменён');const s=a.samplers[c.sampler];if(s.interpolation&&s.interpolation!=='LINEAR')throw Error('Нужна LINEAR-интерполяция');
 const times=accessor(g,s.input,1).map(v=>v[0]),values=accessor(g,s.output,4).map(norm);if(times.length<2||times.length!==values.length||sec<times[0]||sec>times.at(-1))throw Error('Время вне канала');
 function at(t){let i=times.findIndex(x=>x>=t);if(i<=0)return i===0?values[0]:values.at(-1);return slerp(values[i-1],values[i],(t-times[i-1])/(times[i]-times[i-1]))}
 const q=eulerQuat(deltaDeg),ts=[...new Set([...times,Math.max(times[0],sec-radius),sec,Math.min(times.at(-1),sec+radius)].map(v=>Math.round(v*1e7)/1e7))].sort((a,b)=>a-b);
 const rr=ts.map(t=>{const u=Math.max(0,1-Math.abs(t-sec)/radius),w=u*u*(3-2*u);return quatMul(at(t),slerp([0,0,0,1],q,w))});
 for(let k=1;k<rr.length;k++)if(rr[k].reduce((v,x,i)=>v+x*rr[k-1][i],0)<0)rr[k]=rr[k].map(x=>-x)
 // Clone the sampler: another channel may share it.
 a.samplers.push({input:add(g,ts.map(t=>[t]),1),output:add(g,rr,4),interpolation:'LINEAR'});c.sampler=a.samplers.length-1;
 return write(g)
}
// Preserve all original clips and curves. Only time coordinates of the experimental copy change.
function retimeClip(buffer,index,speed,name){
 const g=read(buffer),source=g.j.animations?.[index];
 if(!source||!Number.isFinite(speed)||speed<.25||speed>4||typeof name!=='string'||!name.trim()||g.j.animations.some(a=>a.name===name))throw Error('Неверная скорость или имя эксперимента');
 const a=clone(source);a.name=name;a.extras={...(a.extras||{}),lcExperiment:{source:source.name,speed,kind:'retime-only'}};
 for(const s of a.samplers){const times=accessor(g,s.input,1);if(s.interpolation==='CUBICSPLINE')throw Error('CUBICSPLINE: изменение временных производных требует отдельного анализа');s.input=add(g,times.map(t=>[t[0]/speed]),1);}
 g.j.animations.push(a);return write(g)
}
const profiles={canid:{name:'Псовые · волк / собака / лиса',description:'Лопатка переносит плечо; локоть направлен назад относительно плеча, запястье и пальцы сгибаются по фазам отрыва и контакта. Пятка задней лапы поднята.'},felid:{name:'Кошачьи · рысь / тигр / львёнок',description:'Лопатка активно скользит вдоль грудной клетки; мягкая постановка подушечек, корпус собирается и вытягивается в беге. Не переносить собачьи длины и допустимые углы без подгонки.'},other:{name:'Прочие четвероногие',description:'Профиль вида задаётся отдельно: фактические суставы, положения опорных пальцев и размеры звеньев. Не предполагать одинаковые пропорции.'}};
const phases={walk:{duty:.64,offset:[0,.5,.75,.25]},trot:{duty:.49,offset:[0,.5,.5,0]},run:{duty:.42,offset:[0,.13,.51,.64]}};
function phaseGrid(name,n=48){let g=phases[name];if(!g)throw Error('Unknown gait');return g.offset.map(o=>Array.from({length:n},(_,i)=>(i/n+o)%1<g.duty));}
const category=n=>/^(idle|sleep|wake|sniff|eat|look|curious|sad|fear|laugh|howl|bark|greet)/i.test(n)?'Эмоции и отдых':/walk|trot|run|turn|brake|accelerate|dodge/i.test(n)?'Передвижение':/attack|jump|land|defend|hit|death|victory/i.test(n)?'Бой':'Прочее';
return {read,write,list,exportClip,editRotation,retimeClip,profiles,phases,phaseGrid,category,quatMul,slerp}
});
