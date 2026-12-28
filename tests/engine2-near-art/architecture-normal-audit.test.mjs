import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditNormals} from './architecture-normal-audit.mjs';
const p=[0,0,0,1,0,0,0,0,1],idx=[0,1,2],up=[0,1,0,0,1,0,0,1,0],down=up.map(x=>-x);
test('known reference winding, inverted normals, zero/repeated faces and missing stream',()=>{
 assert.equal(auditNormals({positions:p,indices:idx,normals:up},-1).opposed,0);
 // cross product points downward for this reference floor.
 assert.equal(auditNormals({positions:p,indices:idx,normals:up},1).opposed,1);
 assert.equal(auditNormals({positions:p,indices:idx,normals:down},-1).opposed,1);
 assert.equal(auditNormals({positions:p,indices:[0,0,2],normals:up},-1).degenerate,1);
 assert.equal(auditNormals({positions:p,indices:idx,normals:[]},-1).missing,true);
});
