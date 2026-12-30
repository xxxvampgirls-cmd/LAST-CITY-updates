// Read-only check of the STEP/LINEAR rigs in LAST CITY's Ronin library. Metres.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {basename} from 'node:path';
import {createHash} from 'node:crypto';
function mul(a,b){
  const c=new Float64Array(16);
  for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)
    c[j+i]=a[i]*b[j]+a[4+i]*b[j+1]+a[8+i]*b[j+2]+a[12+i]*b[j+3];
  return c;
}
function matrix({translation:t=[0,0,0],rotation:[x,y,z,w]=[0,0,0,1],scale:[a,b,c]=[1,1,1],matrix}){
  assert(!matrix,'matrix nodes require a separate adapter');
  assert(Math.abs(Math.hypot(x,y,z,w)-1)<.001);
  return [(1-2*y*y-2*z*z)*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,
    2*(x*y-z*w)*b,(1-2*x*x-2*z*z)*b,2*(y*z+x*w)*b,0,
    2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*x*x-2*y*y)*c,0,...t,1];
}
function check(file){
  const b=fs.readFileSync(file),end=20+b.readUInt32LE(12);
  assert(b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length);
  const d=JSON.parse(b.toString('utf8',20,end)),skin=d.skins[0];
  assert(d.skins.length===1&&new Set(skin.joints).size===skin.joints.length);
  function get(i){
    const a=d.accessors[i],v=d.bufferViews[a.bufferView];
    const T=({5121:Uint8Array,5123:Uint16Array,5126:Float32Array})[a.componentType];
    const count=a.count*({SCALAR:1,VEC3:3,VEC4:4,MAT4:16})[a.type];
    assert(T&&count&&!v.byteStride&&!a.sparse&&!a.normalized);
    assert((a.byteOffset||0)+count*T.BYTES_PER_ELEMENT<=v.byteLength);
    return new T(b.buffer,b.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),count);
  }
  const ibm=get(skin.inverseBindMatrices),parents=new Map();
  assert.equal(ibm.length,16*skin.joints.length);
  d.nodes.forEach((n,i)=>{for(const child of n.children||[]){assert(!parents.has(child));parents.set(child,i)}});
  const id=name=>{const i=d.nodes.findIndex(n=>n.name===name);assert(i>=0,name);return i};
  const parts=[];let weaponVertices=0,vertices=0;
  for(const n of d.nodes.filter(n=>n.skin===0))for(const p of d.meshes[n.mesh].primitives){
    const a=p.attributes,pos=get(a.POSITION),j=get(a.JOINTS_0),w=get(a.WEIGHTS_0);
    assert(!a.WEIGHTS_1&&pos.length/3*4===w.length&&j.length===w.length&&pos.every(Number.isFinite));
    for(let k=0;k<w.length;k+=4){
      let sum=0;
      for(let l=k;l<k+4;l++){assert(w[l]>=0&&j[l]<skin.joints.length);sum+=w[l]}
      assert(Math.abs(sum-1)<.001,'weights');
    }
    const sword=/Katana/.test(n.name);
    if(sword)weaponVertices+=pos.length/3;
    if(sword||/Scabbard/.test(n.name)){
      const expected=id(sword?'grip':'Saya');
      for(let k=0;k<j.length;k++)if(w[k]>.0001)assert.equal(skin.joints[j[k]],expected,'weapon binding');
    }
    vertices+=pos.length/3;
    parts.push({pos,j,w,sword});
  }
  assert(weaponVertices&&vertices>weaponVertices);
  const clips=[];
  for(const name of ['Walk','Run','Sprint','Attack01']){
    const clip=d.animations.find(a=>a.name===name);assert(clip,name);
    const times=new Set();
    const tracks=clip.channels.map(({target,sampler})=>{
      const s=clip.samplers[sampler],ts=get(s.input),v=get(s.output);
      assert(['STEP','LINEAR'].includes(s.interpolation)&&ts.every((x,i)=>Number.isFinite(x)&&(!i||x>ts[i-1])));
      ts.forEach(t=>times.add(t));
      const size=target.path==='rotation'?4:3;
      assert(v.length===ts.length*size&&v.every(Number.isFinite));
      return {target,ts,v,size,linear:s.interpolation==='LINEAR'};
    });
    const sorted=[...times].sort((a,b)=>a-b);
    let first,previous,gap=0,jump=0,stretch=0,minGrip=Infinity,maxGrip=0,maxBlade=0,minSaya=Infinity,maxSaya=0,worstGripTime=0,relativeDrift=0,firstRelative;
    for(const time of sorted){
      const nodes=d.nodes.map(n=>({...n}));
      for(const {target,ts,v,size,linear} of tracks){
        let i=0;while(i+1<ts.length&&ts[i+1]<=time)i++;
        let val=v.subarray(i*size,i*size+size);
        if(linear&&time>ts[i]&&i+1<ts.length){
          const b=v.subarray((i+1)*size,(i+2)*size),t=(time-ts[i])/(ts[i+1]-ts[i]);
          let left=1-t,right=t;
          if(size===4){
            const dot=val.reduce((sum,x,k)=>sum+x*b[k],0),theta=Math.acos(Math.min(1,Math.abs(dot)));
            if(theta>.00001){left=Math.sin((1-t)*theta)/Math.sin(theta);right=Math.sin(t*theta)/Math.sin(theta)}
            if(dot<0)right=-right;
          }
          val=val.map((x,k)=>x*left+b[k]*right);
        }
        nodes[target.node][target.path]=val;
      }
      const memo=[],visiting=new Set();
      function world(i){
        if(memo[i])return memo[i];
        assert(!visiting.has(i),'cycle');visiting.add(i);
        const m=matrix(nodes[i]);
        return memo[i]=parents.has(i)?mul(world(parents.get(i)),m):m;
      }
      const joint=skin.joints.map((n,i)=>mul(world(n),ibm.subarray(i*16,i*16+16)));
      const location=n=>world(id(n)).slice(12,15);
      const socket=location('Socket.R');
      const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      const grip=Math.min(dist(socket,location('hand1')),dist(socket,location('hand-1')));
      const saya=dist(socket,location('Saya'));
      const sheath=world(id('Saya')),handle=world(id('grip'));
      // Project grip basis and translation into sheath-local axes (unit-scale Ronin joints).
      const relative=[];
      for(const k of [0,4,8])for(const j of [0,4,8,12]){
        let value=0;
        for(let i=0;i<3;i++)value+=sheath[k+i]*(handle[j+i]-(j===12?sheath[j+i]:0));
        relative.push(value);
      }
      firstRelative??=relative;
      relativeDrift=Math.max(relativeDrift,...relative.map((n,i)=>Math.abs(n-firstRelative[i])));
      minSaya=Math.min(minSaya,saya);maxSaya=Math.max(maxSaya,saya);
      if(grip>maxGrip)worstGripTime=time;
      minGrip=Math.min(minGrip,grip);maxGrip=Math.max(maxGrip,grip);
      const frame=new Float32Array(vertices*3);
      let off=0,blade=Infinity;
      for(const {pos,j,w,sword} of parts){
        for(let k=0;k<pos.length;k+=3){
          for(let l=k/3*4;l<k/3*4+4;l++)if(w[l]){
            const m=joint[j[l]];
            for(let h=0;h<3;h++)frame[off+h]+=w[l]*(m[h]*pos[k]+m[h+4]*pos[k+1]+m[h+8]*pos[k+2]+m[h+12]);
          }
          if(sword)blade=Math.min(blade,dist(socket,frame.subarray(off,off+3)));
          off+=3;
        }
      }
      maxBlade=Math.max(maxBlade,blade);
      assert(frame.every(Number.isFinite));
      first??=frame;
      if(previous)for(let i=0;i<frame.length;i+=3){
        const distance=q=>Math.hypot(frame[i]-q[i],frame[i+1]-q[i+1],frame[i+2]-q[i+2]);
        jump=Math.max(jump,distance(previous));
        if(time===sorted.at(-1))gap=Math.max(gap,distance(first));
        stretch=Math.max(stretch,distance(first));
      }
      previous=frame;
    }
    const loop=name!=='Attack01';
    const flags=[];
    if(loop&&(gap>.02||stretch<.01))flags.push('loop');
    const sheathed=loop&&maxSaya<.10&&relativeDrift<.005;
    if(maxBlade>.12||(loop?!sheathed:maxGrip>.26))flags.push('weapon');
    if(jump>1.5||stretch>4)flags.push('deformation');
    clips.push({name,frames:sorted.length,loopGap:loop?gap:null,maxStep:jump,excursion:stretch,minGrip,maxGrip,maxBlade,minSaya,maxSaya,worstGripTime,relativeDrift,sheathed,flags});
  }
  return {file:basename(file),sha256:createHash('sha256').update(b).digest('hex'),vertices,weaponVertices,
    bones:skin.joints.length,clips,status:clips.some(c=>c.flags.length)?'HOLD':'SAMPLED_PASS'};
}
assert(process.argv.length>2,'supply Ronin GLBs');
const results=process.argv.slice(2).map(check);
console.log(JSON.stringify(results));
if(results.some(r=>r.status==='HOLD'))process.exitCode=2;
