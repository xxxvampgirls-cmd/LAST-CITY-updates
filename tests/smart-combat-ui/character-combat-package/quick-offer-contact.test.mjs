import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
function piece(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j);}
function fixture(){
 const ITEMS=[{name:'Katana',price:120,atk:15,hp:0},{name:'Armor',price:150,atk:0,hp:100}],player={gold:500,max:400,hp:400},inventory=[];
 const c=vm.createContext({ITEMS,player,inventory,extraAtk:0,extraHp:0,over:false,inMatch:true,modernSerial:1,quickOfferEpoch:1,quickOfferShown:{id:0,preferred:0,fallback:false,serial:1},quickOfferPointer:null,allowed:true,quickOfferCacheKey:'',kickoffActive:()=>false,availableStrategyItems:()=>ITEMS,alive:h=>h.hp>0,syncShop:()=>{},economyAudio:null,say:()=>{}});
 vm.runInContext(piece('function strategyPurchaseAllowed(','\n')+'\n'+piece('function purchaseMatchItem(','// Passive recommendation')+'\n'+
  'function quickProgressAllowed(){return allowed} function quickOfferDecision(){return quickOfferShown?{id:quickOfferShown.id,preferred:quickOfferShown.preferred,fallback:quickOfferShown.fallback}:null} function syncQuickProgress(){if(inventory.length===1&&quickOfferShown.id===0){quickOfferShown={id:1,preferred:1,fallback:false,serial:1};quickOfferEpoch++;quickOfferPointer=null}}\n'+piece(html.includes('function quickOfferInside(')?'function quickOfferInside(':'function quickOfferDown(','var quickBranchPanel;'),c);
 const button={getBoundingClientRect:()=>({left:100,right:208,top:50,bottom:120}),setPointerCapture:()=>{}};
 const ev=(id,extra={})=>({pointerId:id,button:0,detail:1,pointerType:'touch',clientX:150,clientY:80,currentTarget:button,stopPropagation(){},preventDefault(){},...extra});
 return {c,player,inventory,ev};
}
test('secondary contact has no click, but matching in-button release purchases immediately once',()=>{
 const {c,player,inventory,ev}=fixture();c.quickOfferDown(ev(7,{isPrimary:false}));c.quickOfferUp(ev(7,{isPrimary:false}));
 assert.equal(player.gold,380);assert.equal(inventory.length,1);c.quickOfferClicked(ev(7,{isPrimary:false}));assert.equal(player.gold,380);
});
test('primary contact after secondary release is not swallowed and generated click never double purchases',()=>{
 const {c,player,inventory,ev}=fixture();c.quickOfferDown(ev(7,{isPrimary:false}));c.quickOfferUp(ev(7,{isPrimary:false}));c.quickOfferDown(ev(8));c.quickOfferUp(ev(8));c.quickOfferClicked(ev(8));assert.equal(player.gold,230);assert.equal(inventory.length,2);
});
test('drag outside, cancelled, stale offer, second competing contact and insufficient gold never purchase',()=>{
 const {c,player,inventory,ev}=fixture();
 c.quickOfferDown(ev(1));c.quickOfferUp(ev(1,{clientX:300}));c.quickOfferClicked(ev(1));
 c.quickOfferDown(ev(11));c.quickOfferMove(ev(11,{clientX:300}));c.quickOfferUp(ev(11));
 c.quickOfferDown(ev(2));c.quickOfferCancel(ev(2));c.quickOfferUp(ev(2));
 c.quickOfferDown(ev(3));c.quickOfferEpoch++;c.quickOfferUp(ev(3));
 c.quickOfferDown(ev(4));c.quickOfferDown(ev(5));c.quickOfferUp(ev(4));c.quickOfferUp(ev(5));
 assert.equal(player.gold,500);assert.equal(inventory.length,0);
 player.gold=100;c.quickOfferDown(ev(6));c.quickOfferUp(ev(6));assert.equal(player.gold,100);assert.equal(inventory.length,0);
});
test('keyboard/assistive click works, physical detail-zero synthetic pointer cannot double purchase',()=>{
 const {c,player,inventory,ev}=fixture();c.quickOfferClicked(ev(-1,{detail:0,pointerType:''}));assert.equal(player.gold,380);assert.equal(inventory.length,1);
 c.quickOfferClicked(ev(8,{detail:0,pointerType:'touch'}));assert.equal(player.gold,380);
});
