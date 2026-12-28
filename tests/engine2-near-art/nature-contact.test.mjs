import assert from 'node:assert/strict';
import {contactProfile} from './nature-contact.mjs';
for(const asset of ['sakura','maple','pine','bamboo','grass','flower','bush','cedar','vermilion','crag','peak','castle','lantern']){
 const [broad,contact]=contactProfile(asset);
 assert.equal(broad.length,5);assert.equal(contact.length,5);
 assert.ok(broad[0]>=0&&broad[0]<=.28&&broad[1]>=0&&broad[1]<=.36);
 assert.ok(broad[2]<=1.45&&broad[3]<=1.15,asset+' broad footprint');
 assert.ok(contact[2]<=1.05&&contact[3]<=.82,asset+' contact footprint');
 assert.match(broad[4],/^#[0-9a-f]{8}$/);
 assert.match(contact[4],/^#[0-9a-f]{8}$/);
 assert.ok(parseInt(broad[4].slice(-2),16)<=70,asset+' broad opacity');
 assert.ok(parseInt(contact[4].slice(-2),16)<=142,asset+' core opacity');
}
assert.ok(contactProfile('grass')[0][2]<contactProfile('crag')[0][2]);
console.log('PASS nature contact profile limits: softer natural shadows, no extra geometry');
