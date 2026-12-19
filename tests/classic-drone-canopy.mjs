import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chooseDroneFocus,chooseDroneCanopy} from '../arena/classic-drone-canopy.mjs';
const z={kind:'camp',species:'hunterdrone',hp:130,x:100,y:100};
const near={x:45,y:110,hp:345},far={x:460,y:120,hp:345};
test('only a living nearby Hunter Drone or explicitly inspected live Drone is a focus',()=>{
 assert.equal(chooseDroneFocus([z],near,false,null),z);
 assert.equal(chooseDroneFocus([z],far,false,null),null);
 assert.equal(chooseDroneFocus([z],near,true,null),null);
 assert.equal(chooseDroneFocus([z],far,true,z),z);
 assert.equal(chooseDroneFocus([{...z,hp:0}],near,false,null),null);
 assert.equal(chooseDroneFocus([{...z,species:'scarab'}],near,false,null),null);
});
const view={ca:1,sa:0,sin:.67,cos:.74};
const crown={x:100,y:144,r:29,renderHeight:75,renderGround:0};
test('at most one optically overlapping canopy is screened; far, short and rear scenery remains opaque',()=>{
 const side={...crown,x:163},rear={...crown,y:76},small={...crown,renderHeight:18},less={...crown,x:126};
 assert.equal(chooseDroneCanopy([side,rear,small],z,view,0),null);
 assert.equal(chooseDroneCanopy([side,rear,small,less,crown],z,view,0),crown);
 assert.equal(chooseDroneCanopy([crown],z,{...view,ca:-1},0),null);
});
