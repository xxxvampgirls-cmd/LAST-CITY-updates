import assert from 'node:assert/strict';import {createNatureLocalContrast} from './nature-local-contrast.mjs';
class C{constructor(r=0,g=0,b=0){this.set(r,g,b)}set(r,g,b){Object.assign(this,{r,g,b});return this}clone(){return new C(this.r,this.g,this.b)}copyFrom(c){return this.set(c.r,c.g,c.b)}}
const a={emissiveColor:new C(.01,0,0),alpha:1},shared={emissiveColor:new C(),alpha:1},masked={emissiveColor:new C(),emissiveTexture:{},alpha:1},m=x=>({material:x,getTotalVertices:()=>10});
const heroes=new Map([[1,{a:{meshes:[m(a),m(shared),m(masked)]}}],[2,{a:{meshes:[m(shared)]}}]]);
const k=createNatureLocalContrast();k.prepare(heroes);assert.equal(k.info()[0].materials,1);assert.equal(k.info()[1].materials,0);
k.update(1,{stealthAlpha:1},1,true);assert.equal(a.emissiveColor.b,.018);assert.equal(shared.emissiveColor.b,0);assert.equal(masked.emissiveColor.b,0);
k.update(1,{stealthAlpha:.25},1,true);assert.deepEqual(a.emissiveColor,new C(.01,0,0));
k.update(1,{stealthAlpha:1},1,true);k.update(1,{dead:true},1,true);assert.deepEqual(a.emissiveColor,new C(.01,0,0));
k.update(1,{stealthAlpha:1},1,true);k.update(1,{stealthAlpha:1},0,true);assert.deepEqual(a.emissiveColor,new C(.01,0,0));
k.update(1,{stealthAlpha:1},1,true);k.update(1,null,1,true);assert.deepEqual(a.emissiveColor,new C(.01,0,0));
k.update(1,{stealthAlpha:1},1,true);k.reset();assert.deepEqual(a.emissiveColor,new C(.01,0,0));console.log('PASS local contrast: shared/stealth/death/day/invisible/reset');
