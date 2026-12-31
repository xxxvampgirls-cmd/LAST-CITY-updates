// Exact pre-mutation R6 inventory witness: only the existing low support sample
// contract and our six procedural terrain/arch meshes. No complete source model
// export, no game mutation, no new material, no guard weakening.
import {terrainFingerprint,contactFingerprint,SOURCE_TERRAIN,SOURCE_CONTACT,R6_SECTORS} from './edge-continuity-r6.mjs';
const terrainKeys=['positions','indices','uvs','normals'],archKeys=['positions','indices','colors','normals'];
export function createLocalContactSourceAudit({scene,terrain,sourceRows,world,readMesh,excludedCount=0}){
 if(world?.index!==0||world.size!==3000||terrain?.n!==128||!Array.isArray(sourceRows)||!sourceRows.length||typeof readMesh!=='function')throw Error('exact audit source scope');
 const rows=sourceRows.map(r=>({key:r.key,kind:r.kind,x:r.x,z:r.z,matrix:Array.from(r.matrix),samples:r.samples.map(q=>({x:q.x,z:q.z,supportY:q.supportY,groundY:q.groundY??null,...(q.beforeY===undefined?{}:{beforeY:q.beforeY})}))}));
 const t={S:terrain.S??world.size,n:terrain.n,step:terrain.step,samples:Array.from(terrain.samples)};
 if(terrainFingerprint(t)!==terrainFingerprint(terrain)||contactFingerprint(rows)!==contactFingerprint(sourceRows))throw Error('sanitized audit fixture identity changed');
 const get=(name,keys,n=1)=>{const ms=scene.meshes.filter(m=>m.name===name);if(ms.length!==n)throw Error('unexpected procedural source owner '+name);const out=ms.map(m=>({name:m.name,...readMesh(m,keys),material:m.material?.name??null,matrix:Array.from(m.getWorldMatrix().m),pickable:m.isPickable,collision:m.checkCollisions}));return n===1?out[0]:out;};
 const shelf=get('valley shelf',terrainKeys),tiles=Object.fromEntries(R6_SECTORS.map(x=>[x.name,get(x.name,terrainKeys)])),shoulders=get('night hunt mountain shoulder',terrainKeys,2),arch=get('night hunt connected stone lairs',archKeys);
 const points=rows.reduce((n,r)=>n+r.samples.length,0),kinds={};for(const r of rows){const k=r.kind+'/'+r.key;kinds[k]??={rows:0,points:0};kinds[k].rows++;kinds[k].points+=r.samples.length;}
 const scopes=R6_SECTORS.map(s=>{let contacts=0,unknownGround=0;const rowKeys=new Set();for(const r of rows)for(const q of r.samples){const d=s.east?q.x-world.size:-q.x;if(d<0||d>150||q.z<s.z0||q.z>s.z1)continue;contacts++;rowKeys.add(r.key+'/'+r.x+'/'+r.z);if(!Number.isFinite(q.beforeY??q.groundY))unknownGround++;}return {name:s.name,contacts,unknownGround,rows:rowKeys.size};});
 return {schema:'local-contact-source-audit-v1',scope:'actual pre-mutation low support witness and existing procedural mesh streams only',terrain:t,world:{index:world.index,size:world.size,nightLairs:world.nightLairs.map(a=>({home:{...(a.home??a)}}))},sourceRows:rows,shelf,tiles,shoulders,arch,report:{expectedTerrain:SOURCE_TERRAIN,actualTerrain:terrainFingerprint(t),expectedContact:SOURCE_CONTACT,actualContact:contactFingerprint(rows),rowCount:rows.length,points,excludedCount,kinds,scopes}};
}
