// Exact rendered shop proof. DOM read-only geometry, actual tab taps and browser scroll.
// Does not buy anything, mutate player state or replace any original art.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=s=>String(s??'').trim().replace(/\s+/g,' ').replace(/\s*◇$/,'').trim();
const tap=async(p,sel)=>p.locator(sel).tap({timeout:10000});
const shot=async(p,out,name)=>{const b=await p.screenshot({path:path.join(out,name)});return {name,sha256:sha(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};};
const viewRows=p=>p.evaluate(()=>({open:!$('shop').hidden,counter:shopCounterTab,ids:Array.from($('shop').querySelectorAll('[data-buy]'),b=>+b.dataset.buy),gold:player.gold,coins:profile.coins,inventory:inventory.map(x=>ITEMS.indexOf(x)),lv:player.lv,lang:document.documentElement.lang}));
const inspectCard=(p,id,selectors)=>p.evaluate(({id,selectors})=>{
 const panel=document.querySelector('#shop'),card=panel.querySelector('[data-buy="'+id+'"]'),tolerance=1.5;if(!card)throw Error('actual card missing '+id);
 const rect=r=>[r.left,r.top,r.right,r.bottom].map(x=>+x.toFixed(3));
 const bounds=e=>rect(e.getBoundingClientRect());
 const inside=(r,b)=>r[0]>=b[0]-tolerance&&r[1]>=b[1]-tolerance&&r[2]<=b[2]+tolerance&&r[3]<=b[3]+tolerance;
 const paint=e=>{const a=getComputedStyle(e);return a.display!=='none'&&a.visibility==='visible'&&+a.opacity>0};
 const clips=(e,r)=>{let a=e;while(a&&a!==document.documentElement){const s=getComputedStyle(a),b=a.getBoundingClientRect(),x0=b.left+a.clientLeft,y0=b.top+a.clientTop,edge=[x0,y0,x0+a.clientWidth,y0+a.clientHeight];if(!paint(a))return false;if(/hidden|clip|auto|scroll/.test(s.overflowX)&&(r[0]<edge[0]-tolerance||r[2]>edge[2]+tolerance))return false;if(/hidden|clip|auto|scroll/.test(s.overflowY)&&(r[1]<edge[1]-tolerance||r[3]>edge[3]+tolerance))return false;a=a.parentElement;}return inside(r,[0,0,innerWidth,innerHeight]);};
 const text=e=>{if(!e)return null;const nodes=[],tree=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);while(tree.nextNode())if(tree.currentNode.textContent.trim())nodes.push(tree.currentNode);const lines=[];for(const n of nodes){const r=document.createRange();r.selectNodeContents(n);for(const box of r.getClientRects()){const v=rect(box);if(box.width<.1||box.height<.1)continue;const top=document.elementFromPoint((v[0]+v[2])/2,(v[1]+v[3])/2);lines.push({rect:v,unclipped:clips(n.parentElement,v)&&inside(v,bounds(card)),unoccluded:!!top&&card.contains(top)});}}const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:e.textContent,box:bounds(e),lines,visible:paint(e)&&b.width>0&&b.height>0,overflow:{x:s.overflowX,y:s.overflowY,text:s.textOverflow},scroll:[e.scrollWidth,e.scrollHeight],client:[e.clientWidth,e.clientHeight]};};
 const fields={};for(const [k,sel] of Object.entries(selectors.text))fields[k]=text(card.querySelector(sel));
 const svg=card.querySelector(selectors.icon);let icon=null;
 if(svg){const b=bounds(svg),top=document.elementFromPoint((b[0]+b[2])/2,(b[1]+b[3])/2),bb=svg.getBBox?.();const primitives=Array.from(svg.querySelectorAll('*')).map(x=>[x.tagName.toLowerCase(),Object.fromEntries(Array.from(x.attributes).map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b)))]);icon={key:svg.getAttribute(selectors.iconKey),viewBox:svg.getAttribute('viewBox'),ariaHidden:svg.getAttribute('aria-hidden'),primitives,box:b,glyph:bb?[bb.x,bb.y,bb.width,bb.height]:null,visible:paint(svg)&&b[2]>b[0]&&b[3]>b[1],unclipped:clips(svg,b)&&inside(b,bounds(card)),unoccluded:!!top&&card.contains(top)};}
 const controls=['#stick','[data-skill=hit]'].map(q=>{const el=document.querySelector(q);return el?bounds(el):null});return{ id,card:bounds(card),panel:bounds(panel),viewport:[innerWidth,innerHeight],controls,fields,icon,lang:document.documentElement.lang };
 },{id,selectors});
export function validateCard(row,expected){
 const f=row?.fields||{},icon=row?.icon;
 const visible=v=>!!v&&v.visible===true&&v.lines.length>0&&v.lines.every(x=>x.unclipped===true&&x.unoccluded===true);
 const textExact=Object.entries(expected.text).every(([k,v])=>visible(f[k])&&norm(f[k].text)===norm(v));
 const iconExact=!!icon&&icon.visible&&icon.unclipped&&icon.unoccluded&&icon.glyph?.[2]>0&&icon.glyph?.[3]>0&&icon.key===expected.icon.key&&icon.viewBox===expected.icon.viewBox&&icon.ariaHidden==='true'&&same(icon.primitives,expected.icon.primitives);
 return{textExact,iconExact,pass:textExact&&iconExact};
}
export async function proveShopVisual(p,output,manifest){
 if(manifest?.expected?.length!==5||!manifest.selectors?.icon||!manifest.selectors?.text)throw Error('explicit exact five-card manifest required');
 const r={status:'HOLD',candidate:manifest.candidateIndexSHA,rows:[],captures:[],checks:{},errors:[]};
 try{
  await tap(p,'#quickShop');let a=await viewRows(p);r.before=a;if(!a.open||a.lang!==manifest.lang)throw Error('shop not visible or language mismatch');
  if(a.counter)await tap(p,'#shop [data-action=counterTab]');
  for(const [name,ids] of [['basic',[0,1,2]],['counter',[3,4]]]){
   if(name==='counter')await tap(p,'#shop [data-action=counterTab]');
   const state=await viewRows(p);r.checks[name+'Tab']=state.open&&state.counter===(name==='counter')&&same(state.ids,ids);
   r.captures.push(await shot(p,output,'shop-'+name+'-all.png'));
   for(const id of ids){
    const card=p.locator('#shop [data-buy="'+id+'"]');await card.scrollIntoViewIfNeeded({timeout:10000});await p.waitForTimeout(80);
    const row=await inspectCard(p,id,manifest.selectors);row.gates=validateCard(row,manifest.expected.find(x=>x.id===id));r.rows.push(row);
    r.captures.push(await shot(p,output,'shop-'+name+'-item-'+id+'.png'));
   }
  }
  const after=await viewRows(p);r.after=after;r.checks.noShopPurchase=a.coins===after.coins&&after.gold>=a.gold&&same(a.inventory,after.inventory);r.checks.allFiveTitlesStatsAndOriginalIcons=r.rows.length===5&&r.rows.every(x=>x.gates.pass);r.checks.mobilePanel320AndCombatGutter=r.rows.length===5&&r.rows.every(x=>same(x.viewport,[832,384])&&x.panel[2]-x.panel[0]>=319&&x.panel[2]-x.panel[0]<=321&&x.controls.length===2&&x.controls.every(c=>c&&!(x.panel[0]<c[2]&&x.panel[2]>c[0]&&x.panel[1]<c[3]&&x.panel[3]>c[1])));
  await tap(p,'#shop [data-action=closeShop]');r.checks.closedAfterInspection=!(await viewRows(p)).open;
 }catch(e){r.errors.push(String(e.stack||e));try{if((await viewRows(p)).open)await tap(p,'#shop [data-action=closeShop]')}catch{}}
 r.pass=!r.errors.length&&Object.values(r.checks).length===6&&Object.values(r.checks).every(x=>x===true);r.status=r.pass?'RENDERED_SHOP_FIVE_CARDS_PASS_HOLD_ART_REVIEW':'HOLD';fs.writeFileSync(path.join(output,'shop-visual-receipt.json'),JSON.stringify(r,null,2));return r;
}
